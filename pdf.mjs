// Печатает dist/index.html в PDF через установленный Chrome.
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { build, ROOT } from "./build.mjs";
build();
const chrome = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", out = path.join(ROOT, "dist", "ilya-zaytsev.pdf"), started = Date.now();
spawnSync(chrome, ["--headless=new", ...(process.env.CI ? ["--no-sandbox"] : []), "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-"))}`, `--print-to-pdf=${out}`, pathToFileURL(path.join(ROOT, "dist", "index.html")).href], { timeout: 60000 });
if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < started) { console.error("PDF не создан"); process.exit(1); }
console.log(out);
