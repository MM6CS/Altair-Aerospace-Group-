// Top bar, light and dark mode, and finding projects.
const top = document.querySelector(".top"), menu = top.querySelector(".menu"), mode = top.querySelector(".mode"), root = document.documentElement;
menu.addEventListener("click", () => { const open = top.classList.toggle("open"); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && top.classList.contains("open")) { menu.click(); menu.focus(); } });
if (top.classList.contains("over")) { const solid = () => top.classList.toggle("solid", scrollY > 40); addEventListener("scroll", solid, { passive: true }); solid(); }

const show = () => mode.setAttribute("aria-checked", root.dataset.theme === "dark");
const use = (theme) => { root.dataset.theme = theme; show(); document.dispatchEvent(new Event("themechange")); };
mode.addEventListener("click", () => { const next = root.dataset.theme === "dark" ? "light" : "dark"; try { localStorage.altairTheme = next; } catch {} use(next); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => { let saved; try { saved = localStorage.altairTheme; } catch {} if (!saved) use(e.matches ? "dark" : "light"); });
show();

const search = document.getElementById("search");
if (search) {
  const kinds = [...document.querySelectorAll("[data-kind]")], items = [...document.querySelectorAll("[data-kinds]")], later = document.getElementById("later"), found = document.getElementById("found");
  let kind = new URLSearchParams(location.search).get("show") || "";
  const apply = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    for (const li of items) { const ok = (!kind || li.dataset.kinds.split(" ").includes(kind)) && words.every((w) => li.dataset.words.includes(w)); li.hidden = !ok; n += ok; }
    kinds.forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === kind));
    if (later) later.hidden = !later.querySelector("li:not([hidden])");
    found.textContent = kind || words.length ? (n ? `${n} ${n === 1 ? "project" : "projects"}` : "Nothing matches. Try a shorter word.") : "";
  };
  kinds.forEach((b) => b.addEventListener("click", () => { kind = b.dataset.kind; apply(); }));
  search.addEventListener("input", apply); apply();
}