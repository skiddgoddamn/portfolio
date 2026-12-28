// content.json -> dist/index.html. Каждый текст помечен data-k, чтобы его можно было править на localhost.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
export const ROOT = path.dirname(fileURLToPath(import.meta.url));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const START = 2022, YEARS = 5;
const col = ym => { const [y, m] = ym.split("-").map(Number); return (y - START) * 12 + m; };

export function render(edit = false) {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, "content.json"), "utf8"));
  const t = (tag, key, cls = "") => {
    const v = key.split(".").reduce((o, k) => o[k], c);
    if (!v && !edit) return "";
    return `<${tag}${cls ? ` class="${cls}"` : ""}${edit ? ` data-k="${key}"` : ""}>${esc(v)}</${tag}>`;
  };
  const links = `<div class="links"><a class="btn" href="${esc(c.contacts.telegram)}">Написать в Telegram<span class="print-only">: ${esc(c.contacts.telegram.replace("https://",""))}</span></a><a href="mailto:${esc(c.contacts.email)}">${esc(c.contacts.email)}</a><a href="${esc(c.contacts.github)}">GitHub</a>`;
  const lane = l => {
    const a = col(l.from), b = col(l.to) + 1, out = (b - a) * 15 < l.label.length * 8.2 + 20, cls = l.kind || "";
    return out
      ? `<div class="lane"><a class="out" style="${a > 18 ? `grid-column:1/${a}` : `grid-column:${b}/-1;justify-content:flex-start`};grid-row:1">${esc(l.label)}</a><i class="${cls}" style="grid-column:${a}/${b};grid-row:1"></i></div>`
      : `<div class="lane"><a class="${cls}" style="grid-column:${a}/${b}">${esc(l.label)}</a></div>`;
  };
  // parts: [{ title, text }] - что где использовано и зачем
  const how = (o, k) => !o.parts?.length ? "" : `<details class="how"><summary>Как устроено внутри (${o.parts.length})</summary><dl>${o.parts.map((_, i) => `<div>${t("dt", `${k}.parts.${i}.title`)}${t("dd", `${k}.parts.${i}.text`)}</div>`).join("")}</dl></details>`;
  const ent = (y, j) => y.entries[j].id || `y${y.year}-${j + 1}`;
  // offers[].examples хранят id проекта, подпись берется из его названия
  const byId = new Map([...c.featured, ...c.years.flatMap(y => y.entries)].filter(e => e.id).map(e => [e.id, e.title]));
  const examples = o => !o.examples?.length ? "" : `<div class="examples no-print"><span>Уже делал:</span>${o.examples.filter(id => byId.has(id)).map(id => `<a href="#${esc(id)}">${esc(byId.get(id))}</a>`).join("")}</div>`;
  const work = (f, k) => `<article class="work"${f.id ? ` id="${esc(f.id)}"` : ""}><img src="shots/${esc(f.shot)}.webp" width="1200" height="750" loading="lazy" alt="Главная страница ${esc(f.title)}"><div><h3><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a></h3>${t("p", `${k}.text`)}<ul>${f.points.map((_, j) => t("li", `${k}.points.${j}`)).join("")}</ul>${t("p", `${k}.stack`, "stack")}</div>${how(f, k)}</article>`;
  const shot = e => !e.shot ? "" : `<figure class="shot no-print"><a href="shots/${esc(e.shot)}.webp" target="_blank"><img src="shots/${esc(e.shot)}.webp" width="1200" height="750" loading="lazy" alt="${esc(e.alt)}"></a>${e.url ? `<figcaption><a href="${esc(e.url)}" target="_blank" rel="noopener">Открыть: ${esc(new URL(e.url).hostname)}</a></figcaption>` : ""}</figure>`;
  // main:true видно сразу, остальное под кнопкой; если main нигде не стоит, видно все
  const year = (y, i) => {
    const all = y.entries.map((e, j) => [e, entry(e, `years.${i}.entries.${j}`, ent(y, j))]), some = y.entries.some(e => e.main);
    const top = all.filter(([e]) => !some || e.main), rest = all.filter(([e]) => some && !e.main), html = l => l.map(x => x[1]).join("");
    return html(top) + (rest.length ? `<details class="more"><summary>Еще проекты за ${esc(y.year)}: ${rest.length}</summary>${html(rest)}</details>` : "");
  };
  const thumbs = `<div class="thumbs no-print">${c.featured.map(f => `<a href="#${esc(f.id)}"><img src="shots/${esc(f.shot)}.webp" width="1200" height="750" alt=""><span>${esc(f.title)}</span></a>`).join("")}</div>`;
  const entry = (e, k, id) => `<div class="entry${e.brief ? " brief" : ""}" id="${id}">${t("div", `${k}.when`, "when")}<div class="job-body${e.shot ? " has-shot" : ""}">${t("h4", `${k}.title`)}${t("p", `${k}.text`)}${t("p", `${k}.stack`, "stack")}${shot(e)}${how(e, k)}</div></div>`;
  const ico = (src, text, href, ext = false) => `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}><img src="icons/${src}" alt="">${text}</a>`;
  const C = c.contacts, SECTIONS = [["about", "Обо мне"], ["offers", "Что умею делать"], ["projects", "Главные проекты"], ["lanes", "Лента"], ...c.years.map(y => [`y${y.year}`, y.year]), ["skills", "Навыки"], ["gamedev", c.games.title], ["contact", "Связаться"]];
  const outside = ico("telegram.svg", "Telegram", C.telegram, true) + ico("github.svg", "GitHub", C.github, true) + ico("mail.png", "Почта", `mailto:${C.email}`) + ico("site.png", "zaytsv.com", C.site, true) + ico("computer.png", "ilya.zaytsv", "https://ilya.zaytsv.com", true);
  const count = c.years.reduce((n, y) => n + y.entries.length, c.games.entries.length);
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(c.name)}: разработчик, опыт и проекты</title><meta name="description" content="${esc(c.role)}">
<meta property="og:title" content="${esc(c.name)}, разработчик"><meta property="og:description" content="${esc(c.role)}"><link rel="icon" href="icons/about.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400..900&family=Pixelify+Sans:wght@400;700&display=swap">
<link rel="stylesheet" href="win95.css" media="screen"><link rel="stylesheet" href="print.css" media="print"></head><body>
<nav class="icons no-print" aria-label="Рабочий стол">${ico("about.png", "Мой опыт", "#about") + ico("photos.png", "Проекты", "#projects") + ico("music.png", "Резюме PDF", "ilya-zaytsev.pdf", true) + outside}</nav>
<div class="window"><div class="title no-print"><img src="icons/about.png" alt=""><span>Мой опыт - Проводник</span><button id="min" aria-label="Свернуть">_</button><button id="max" aria-label="Развернуть">□</button><button id="close" aria-label="Закрыть">×</button></div>
<div class="bar no-print"><label for="go">Адрес</label><select id="go" aria-label="Перейти к разделу">${SECTIONS.map(([id, n]) => `<option value="${id}">C:\\Опыт\\${esc(n)}</option>`).join("")}</select><a href="${esc(C.telegram)}" target="_blank" rel="noopener">Написать</a></div>
<div class="split"><nav class="tree no-print" aria-label="Разделы">${SECTIONS.map(([id, n]) => { const y = c.years.find(v => `y${v.year}` === id); return y ? `<details><summary><img src="icons/about.png" alt="">${esc(n)}<b>${y.entries.length}</b></summary><div>${y.entries.map((e, j) => `<a href="#${ent(y, j)}">${esc(e.title)}</a>`).join("")}</div></details>` : `<a href="#${id}">${esc(n)}</a>`; }).join("")}</nav>
<main class="pane" tabindex="0"><header class="top" id="about"><div class="wrap"><div>${t("h1", "name")}${t("p", "role", "role")}${t("p", "intro", "intro")}${links}<a class="no-print" href="ilya-zaytsev.pdf" target="_blank">Резюме в PDF</a></div></div><dl class="facts no-print">${c.facts.map((_, i) => `<div>${t("dt", `facts.${i}.title`)}${t("dd", `facts.${i}.text`)}</div>`).join("")}</dl>${thumbs}</div></header>
<section id="offers"><div class="wrap"><h2>Что умею делать</h2><div class="offer">${c.offers.map((_, i) => `<div>${t("h3", `offers.${i}.title`)}${t("p", `offers.${i}.text`)}${examples(c.offers[i])}</div>`).join("")}</div></div></section>
<section id="projects"><div class="wrap"><h2>Главные проекты</h2>${c.featured.map((f, i) => work(f, `featured.${i}`)).join("")}</div></section>
<section class="no-print" id="lanes"><div class="wrap"><h2>Что и когда шло параллельно</h2><div class="lane-scroll" tabindex="0" role="region" aria-label="Лента работы и проектов по годам"><div class="lanes" style="--n:${YEARS * 12};--years:${YEARS}"><div class="axis">${Array.from({ length: YEARS }, (_, i) => `<span style="grid-column:span 12">${START + i}</span>`).join("")}</div>${c.lanes.map(lane).join("")}</div></div></div></section>
<section><div class="wrap"><h2>Опыт по годам</h2>${c.years.map((y, i) => `<div class="year" id="y${esc(y.year)}"><h3>${esc(y.year)}</h3><div>${year(y, i)}</div></div>`).join("")}</div></section>
<section id="skills"><div class="wrap"><h2>С чем работаю</h2><dl class="skills">${c.skills.map((_, i) => t("dt", `skills.${i}.title`) + t("dd", `skills.${i}.text`)).join("")}</dl></div></section>
<section class="no-print" id="gamedev"><div class="wrap">${t("h2", "games.title")}<details class="games"><summary>${t("span", "games.text")}</summary>${c.games.featured.map((f, i) => work(f, `games.featured.${i}`)).join("")}${c.games.entries.map((e, j) => entry(e, `games.entries.${j}`, `game-${j + 1}`)).join("")}</details></div></section>
<footer id="contact"><div class="wrap">${t("h2", "closing.title")}${t("p", "closing.text")}${links}</div><div class="order">${t("h3", "order.title")}${t("p", "order.text")}<a href="${esc(C.order)}" target="_blank" rel="noopener">Заказать услугу<span class="print-only">: ${esc(C.order.replace("https://", ""))}</span></a></div></div></footer></main></div>
<div class="status no-print"><span>Записей: ${count}</span><span>${String(c.years.at(-1).year).slice(0, 4)} - ${c.years[0].year}</span></div></div>
<div class="startmenu no-print" hidden><b>zaytsv 95</b><div>${ico("about.png", "Мой опыт", "#about") + ico("photos.png", "Главные проекты", "#projects") + outside}</div></div>
<div class="taskbar no-print"><button id="start" aria-expanded="false"><img src="icons/start-flag.png" alt="">Пуск</button><button id="task" aria-pressed="true"><img src="icons/about.png" alt="">Мой опыт</button><time></time></div>
<script src="win95.js"></script>${edit ? '<script src="/__edit.js"></script>' : ""}</body></html>`;
}
export function build() {
  const d = path.join(ROOT, "dist");
  fs.mkdirSync(d, { recursive: true });
  fs.cpSync(path.join(ROOT, "public"), d, { recursive: true });
  fs.writeFileSync(path.join(d, "index.html"), render());
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { build(); console.log("dist/index.html готов"); }
