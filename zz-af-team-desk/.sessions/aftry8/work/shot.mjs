// node shot.mjs HOST PREVIEW_URL OUT_FOLDER [WIDTH ...]   (default widths 1440 1366)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const [host, url, out, ...rest] = process.argv.slice(2);
const widths = rest.length ? rest.map(Number) : [1440, 1366];
const auth = await import(path.join(process.env.CLAUDE_PLUGIN_ROOT, "scripts/platform/auth.mjs"));
const at = auth.readCookie(host);
if (!at) { console.log("NOT SIGNED IN"); process.exit(2); }
const pw = path.join(os.homedir(), ".cache/ms-playwright");
const bin = process.env.CHROME || ["/opt/ua-browser/chrome-headless-shell"].find((f) => fs.existsSync(f)) || fs.readdirSync(pw).filter((n) => n.startsWith("chromium-")).flatMap((n) => fs.readdirSync(path.join(pw, n)).map((d) => path.join(pw, n, d, "chrome"))).find((f) => fs.existsSync(f));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "shot-"));
const chrome = spawn(bin, ["--headless=new", "--no-sandbox", "--disable-gpu", "--in-process-gpu", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const stop = (code) => { chrome.kill("SIGKILL"); fs.rmSync(profile, { recursive: true, force: true }); process.exit(code); };
setTimeout(() => { console.log("TIMEOUT"); stop(3); }, 150000);
const ws = await new Promise((resolve, reject) => {
  let err = "";
  chrome.stderr.on("data", (chunk) => { err += chunk; const hit = err.match(/ws:\/\/\S+/); if (hit) resolve(new WebSocket(hit[0])); });
  chrome.on("exit", () => reject(new Error("chrome exited: " + err.slice(-300))));
});
await new Promise((resolve) => { ws.onopen = resolve; });
let seq = 0;
const waiting = new Map();
ws.onmessage = (event) => { const msg = JSON.parse(event.data); const done = waiting.get(msg.id); if (done) { waiting.delete(msg.id); done(msg.result ?? { error: msg.error }); } };
const send = (method, params = {}, sessionId) => new Promise((resolve) => { waiting.set(++seq, resolve); ws.send(JSON.stringify({ id: seq, method, params, sessionId })); });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
const page = (method, params) => send(method, params, sessionId);
const cookies = [{ name: "_at", value: at }, ...auth.readExtraCookies(host)].map(({ name, value }) => ({ name, value, domain: new URL(url).hostname, path: "/", httpOnly: true, secure: true, sameSite: "None" }));
await page("Network.setCookies", { cookies });
const read = async (expression) => (await page("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
fs.mkdirSync(out, { recursive: true });
for (const width of widths) {
  await page("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await page("Page.navigate", { url });
  // ponytail: fixed 15 s wait for the page to draw; poll for blocks if pages turn out slower
  await sleep(15000);
  const height = Math.min(Math.max(Number(await read("document.documentElement.scrollHeight")) || 900, 900), 8000);
  await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(1000);
  const { data } = await page("Page.captureScreenshot", { format: "png" });
  const file = path.join(out, `page-${width}.png`);
  fs.writeFileSync(file, Buffer.from(data, "base64"));
  const where = String(await read("location.pathname"));
  const text = String(await read("document.body.innerText")).replace(/\s+/g, " ").slice(0, 300);
  console.log(JSON.stringify({ width, file, height, landedOn: where, text }));
}
stop(0);
