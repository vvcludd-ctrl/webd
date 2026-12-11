// AzusaAI - server Node.js tanpa dependensi (butuh Node 18+).  Jalankan: node server.js
// Melayani folder public/ dan endpoint POST /api/chat. Bisa dipakai di VPS, Render, Railway, Replit, Docker, dll.
// Jaga file ini tetap privat karena API key ditulis langsung di sini.
const http = require("http"), fs = require("fs"), path = require("path");

const API_KEY = "hms-nAkOFiGLn4kum5BiCTwFIHvApYuz-BPVRk3Hp1bVxi8";
const BASE_URL = "https://100milionseek.top/v1";
const MODEL = "deepseek-v4.1-flash-free";
const PORT = process.env.PORT || 3000;

// System prompt ada di file prompt.txt (teks biasa, isi bebas, dibaca ulang setiap ada chat baru).
const PROMPT_FILE = path.join(__dirname, "prompt.txt");
const DEFAULT_PROMPT = "Kamu adalah AzusaAI, asisten AI yang ramah dan membantu. Jawab dengan Markdown yang rapi.";
function loadPrompt() {
  try { const t = fs.readFileSync(PROMPT_FILE, "utf8").trim(); if (t) return t; } catch {}
  return DEFAULT_PROMPT;
}
if (process.argv[2] === "--prompt") { console.log(loadPrompt()); process.exit(0); }

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const PUB = path.join(__dirname, "public");

function serve(req, res) {
  let p;
  try { p = decodeURIComponent(req.url.split("?")[0]); } catch { res.writeHead(400); return res.end(); }
  if (p.endsWith("/")) p += "index.html";
  const f = path.normalize(path.join(PUB, p));
  if (f !== PUB && !f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) return fs.readFile(path.join(PUB, "index.html"), (e2, d2) => {
      res.writeHead(e2 ? 404 : 200, { "Content-Type": "text/html; charset=utf-8" }); res.end(e2 ? "Not found" : d2);
    });
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : d);
  });
}

async function chat(req, res) {
  let raw = "";
  for await (const c of req) { raw += c; if (raw.length > 8e6) { res.writeHead(413); return res.end(); } }
  let body;
  try { body = JSON.parse(raw); } catch { res.writeHead(400); return res.end("Bad request"); }
  const msgs = (body.messages || []).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string");
  const ac = new AbortController();
  res.on("close", () => ac.abort());
  const payload = { model: MODEL, stream: true, messages: [{ role: "system", content: loadPrompt() }, ...msgs.map((m) => ({ role: m.role, content: m.content }))] };
  let up;
  try {
    // Minta batas keluaran sebesar mungkin; kalau ditolak (400) coba yang lebih kecil, terakhir tanpa batas.
    for (const mt of [131072, 65536, 32768, 16384, 8192, 0]) {
      if (mt) payload.max_tokens = mt; else delete payload.max_tokens;
      up = await fetch(BASE_URL + "/chat/completions", {
        method: "POST", signal: ac.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + API_KEY },
        body: JSON.stringify(payload),
      });
      if (up.status !== 400) break;
    }
  } catch (e) {
    if (!res.writableEnded) { res.writeHead(502); res.end("Upstream error: " + e.message); }
    return;
  }
  res.writeHead(up.status, { "Content-Type": up.headers.get("content-type") || "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  try { for await (const ch of up.body) res.write(ch); } catch {}
  res.end();
}

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (req.method === "POST" && url === "/api/chat") return chat(req, res).catch(() => { try { res.end(); } catch {} });
  if (req.method === "GET" || req.method === "HEAD") return serve(req, res);
  res.writeHead(405); res.end();
}).listen(PORT, "0.0.0.0", () => console.log("AzusaAI jalan di http://localhost:" + PORT));
