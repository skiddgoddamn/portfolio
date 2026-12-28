// Локальный просмотр с правкой текста. Слушает только этот компьютер.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { render, build, ROOT } from "./build.mjs";
const PORT = Number(process.env.PORT || 4321), ORIGIN = `http://localhost:${PORT}`, FILE = path.join(ROOT, "content.json");
const TYPES = { ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml", ".gif": "image/gif", ".webp": "image/webp", ".pdf": "application/pdf" };
const CLIENT = `(()=>{const b=document.createElement("div");b.textContent="Правка: кликните по тексту. Enter сохраняет, Esc отменяет";b.style.cssText="margin-left:12px;font:13px Tahoma,sans-serif;overflow:hidden;white-space:nowrap;text-overflow:ellipsis";document.querySelector("#task").after(b);
const st=document.createElement("style");st.textContent="[data-k]{cursor:text}[data-k]:hover{outline:1px dashed #000080;outline-offset:4px}[data-k]:focus{outline:2px solid #000080;outline-offset:4px}[data-k]:empty::after{content:'пусто';opacity:.4}";document.head.append(st);
document.querySelectorAll("[data-k]").forEach(e=>{e.contentEditable="plaintext-only";e.spellcheck=true;let old=e.textContent;e.onkeydown=k=>{if(k.key==="Enter"){k.preventDefault();e.blur()}if(k.key==="Escape"){e.textContent=old;e.blur()}};
e.onblur=async()=>{const v=e.textContent.trim();if(v===old)return;try{const r=await fetch("/__save",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:e.dataset.k,value:v})});if(!r.ok)throw 0;old=v;b.textContent="Сохранено"}catch{b.textContent="Не сохранилось. Проверьте, что сервер запущен"}}})})()`;
http.createServer((q, r) => {
  const send = (s, type, body) => { r.writeHead(s, { "content-type": type, "cache-control": "no-store" }); r.end(body); };
  const url = new URL(q.url, ORIGIN).pathname;
  if (url === "/__save" && q.method === "POST") {
    if (q.headers.origin !== ORIGIN || q.headers["content-type"] !== "application/json") return send(403, "text/plain", "forbidden");
    let s = ""; q.on("data", d => { s += d; if (s.length > 20000) q.destroy(); });
    return q.on("end", () => {
      try {
        const { key, value } = JSON.parse(s), c = JSON.parse(fs.readFileSync(FILE, "utf8")), p = key.split("."), last = p.pop();
        const o = p.reduce((a, k) => Object.hasOwn(a, k) ? a[k] : undefined, c);
        if (!o || !Object.hasOwn(o, last) || typeof o[last] !== "string" || typeof value !== "string") return send(400, "text/plain", "bad key");
        o[last] = value; fs.writeFileSync(FILE, JSON.stringify(c, null, 1) + "\n"); build(); send(200, "text/plain", "ok");
      } catch { send(400, "text/plain", "bad request"); }
    });
  }
  if (url === "/") return send(200, "text/html; charset=utf-8", render(true));
  if (url === "/__edit.js") return send(200, "text/javascript; charset=utf-8", CLIENT);
  for (const dir of ["public", "dist"]) {
    const base = path.join(ROOT, dir), f = path.join(base, decodeURIComponent(url));
    if (f.startsWith(base + path.sep) && TYPES[path.extname(f)] && fs.existsSync(f)) return send(200, TYPES[path.extname(f)], fs.readFileSync(f));
  }
  send(404, "text/plain", "not found");
}).listen(PORT, "localhost", () => console.log(ORIGIN));
