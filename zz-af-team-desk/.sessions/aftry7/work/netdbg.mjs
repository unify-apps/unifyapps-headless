import net from "node:net";
import http from "node:http";
const port = Number(process.argv[2]);
const s = net.connect(port, "127.0.0.1", () => console.log("TCP OK"));
s.on("error", (e) => console.log("TCP ERR", e.message));
s.on("close", () => console.log("TCP closed"));
http.get({ host: "127.0.0.1", port, path: "/json/version" }, (res) => {
  let d = "";
  res.on("data", (c) => (d += c));
  res.on("end", () => console.log("HTTP", res.statusCode, d.slice(0, 200)));
}).on("error", (e) => console.log("HTTP ERR", e.message));
try {
  const w = new WebSocket(`ws://127.0.0.1:${port}/devtools/browser/x`);
  w.onopen = () => { console.log("WS OPEN"); process.exit(0); };
  w.onerror = (e) => console.log("WS ERROR", e?.message || e?.error?.message || String(e));
} catch (e) { console.log("WS THROW", e.message); }
setTimeout(() => { console.log("done waiting"); process.exit(1); }, 8000);
