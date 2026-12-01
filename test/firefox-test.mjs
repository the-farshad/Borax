// Usage: node test/firefox-test.mjs
// Loads the extension into a headless Firefox (throwaway profile) via WebDriver BiDi,
// navigates to local URLs carrying ?utm_source=chatgpt.com, and reports the final URL.
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const EXT_DIR = path.join(ROOT, "extension");
// Profile lives inside the repo (gitignored) because Snap Firefox cannot read /tmp.
const SCRATCH = path.join(ROOT, ".fftest-tmp");
mkdirSync(SCRATCH, { recursive: true });
const HTTP_PORT = 8765;
const BIDI_PORT = 9333;

const server = http
  .createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(`<title>ok</title>${req.url}`);
  })
  .listen(HTTP_PORT, "127.0.0.1");

const profile = mkdtempSync(path.join(SCRATCH, "ffprofile-"));
const ff = spawn("firefox", [
  "--headless", "--no-remote", "--profile", profile,
  `--remote-debugging-port=${BIDI_PORT}`,
], { stdio: ["ignore", "ignore", "pipe"] });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60 && !ws; i++) {
  await sleep(500);
  try {
    const sock = new WebSocket(`ws://127.0.0.1:${BIDI_PORT}/session`);
    await new Promise((ok, fail) => { sock.onopen = ok; sock.onerror = fail; });
    ws = sock;
  } catch {}
}
if (!ws) throw new Error("could not connect to Firefox BiDi");

let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { ok, fail } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.type === "error" ? fail(new Error(`${msg.error}: ${msg.message}`)) : ok(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((ok, fail) => {
    const id = nextId++;
    pending.set(id, { ok, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });

let failures = 0;
try {
  await send("session.new", { capabilities: {} });
  const ext = await send("webExtension.install", { extensionData: { type: "path", path: EXT_DIR } });
  console.log("installed extension:", ext.extension);
  await sleep(1000);

  const { contexts } = await send("browsingContext.getTree", {});
  const context = contexts[0].context;
  const base = `http://127.0.0.1:${HTTP_PORT}`;
  const cases = [
    [`${base}/itm/358109804849?utm_source=chatgpt.com`, `${base}/itm/358109804849`],
    [`${base}/p?x=1&utm_source=chatgpt.com&y=2`, `${base}/p?x=1&y=2`],
    [`${base}/p?utm_source=chatgpt.com#reviews`, `${base}/p#reviews`],
    [`${base}/p?utm_source=newsletter`, `${base}/p?utm_source=newsletter`],
  ];
  for (const [input, expected] of cases) {
    await send("browsingContext.navigate", { context, url: input, wait: "complete" });
    const tree = await send("browsingContext.getTree", { root: context });
    const got = tree.contexts[0].url;
    const pass = got === expected;
    if (!pass) failures++;
    console.log(`${pass ? "PASS" : "FAIL"}  ${input}\n      -> ${got}${pass ? "" : `   (expected ${expected})`}`);
  }
} finally {
  try { await send("session.end"); } catch {}
  ws.close();
  ff.kill();
  server.close();
  await sleep(500);
  rmSync(SCRATCH, { recursive: true, force: true });
}
process.exit(failures ? 1 : 0);
