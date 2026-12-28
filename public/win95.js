(() => {
  const $ = s => document.querySelector(s), win = $(".window"), pane = $(".pane"), menu = $(".startmenu"), start = $("#start"), task = $("#task"), nav = $("#go");
  const show = v => { win.hidden = !v; task.setAttribute("aria-pressed", v); };
  const toggleMenu = v => { menu.hidden = !v; start.setAttribute("aria-expanded", v); };
  const go = id => { const e = document.getElementById(id); if (!e) return; show(true); const d = e.querySelector("details.games") || e.closest("details.games, details.more"); if (d) d.open = true; e.scrollIntoView(); history.replaceState(null, "", "#" + id); };
  start.onclick = e => { e.stopPropagation(); toggleMenu(menu.hidden); };
  task.onclick = () => show(win.hidden);
  $("#min").onclick = $("#close").onclick = () => show(false);
  $("#max").onclick = () => win.classList.toggle("max");
  nav.onchange = () => go(nav.value);
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (a) { e.preventDefault(); go(a.getAttribute("href").slice(1)); }
    if (!e.target.closest(".startmenu") || a) toggleMenu(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") toggleMenu(false); });
  const marks = [...nav.options].map(o => document.getElementById(o.value)).filter(Boolean);
  const sync = () => {
    const top = pane.getBoundingClientRect().top + 60;
    let cur = marks[0];
    for (const m of marks) if (m.getBoundingClientRect().top <= top) cur = m;
    nav.value = cur.id;
    document.querySelectorAll(".tree a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur.id));
  };
  pane.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  const lanes = $(".lane-scroll"); lanes.scrollLeft = lanes.scrollWidth;
  addEventListener("beforeprint", () => document.querySelectorAll("details.more").forEach(d => { d.open = true; }));
  const clock = () => { $("time").textContent = new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }); };
  clock(); setInterval(clock, 10000);
  if (location.hash) go(location.hash.slice(1));
  sync();
})();
