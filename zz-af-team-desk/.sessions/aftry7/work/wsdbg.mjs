import net from "node:net";
const port = Number(process.argv[2]);
try {
  const w = new WebSocket(`ws://127.0.0.1:${port}/devtools/browser/x`);
  w.onopen = () => { console.log("WS OPEN"); process.exit(0); };
  w.onerror = (e) => console.log("WS ERROR", e?.message || e?.error?.message || String(e));
} catch (e) { console.log("WS THROW", e.message); }
setTimeout(() => { console.log("done waiting"); process.exit(1); }, 8000);
