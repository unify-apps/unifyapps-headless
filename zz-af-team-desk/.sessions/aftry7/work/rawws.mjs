import net from "node:net";
const port = Number(process.argv[2]);
const s = net.connect(port, "127.0.0.1", () => {
  s.write(`GET /devtools/browser/x HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`);
});
let buf = "";
s.on("data", (d) => { buf += d; console.log("DATA:", JSON.stringify(d.toString().slice(0, 400))); s.destroy(); process.exit(0); });
s.on("error", (e) => { console.log("ERR", e.message); process.exit(1); });
setTimeout(() => { console.log("TIMEOUT, buf=", JSON.stringify(buf.slice(0, 400))); process.exit(1); }, 6000);
