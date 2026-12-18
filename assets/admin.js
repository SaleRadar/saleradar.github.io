"use strict";
/* SaleRadar owner admin. Edits a curation draft (hidden + featured deal
   ids) kept in this browser until exported as data/curation.json and
   committed to the owner's GitHub repo, where the public site reads it. */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
  c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS = ["all", "women", "men", "kids", "beauty", "sports", "travel"];

let deals = [], category = "all", query = "";
let draft = {hidden: [], featured: []};
try {
  const saved = JSON.parse(localStorage.getItem("saleradar:curation-draft") || "null");
  if (saved && Array.isArray(saved.hidden)) draft = saved;
} catch (e) {}

function saveDraft() {
  try { localStorage.setItem("saleradar:curation-draft", JSON.stringify(draft)); } catch (e) {}
  $("draftNote").textContent =
    `Draft: ${draft.hidden.length} hidden, ${draft.featured.length} featured. ` +
    "Export and upload to data/curation.json in your repo to publish these choices.";
}
function toggle(list, id) {
  const i = draft[list].indexOf(id);
  if (i >= 0) draft[list].splice(i, 1); else draft[list].push(id);
  saveDraft(); render();
}
function render() {
  const counts = {};
  deals.forEach(d => { counts[d.department] = (counts[d.department] || 0) + 1; });
  $("adminStats").innerHTML = [
    [deals.length, "Live deals"],
    [new Set(deals.map(d => d.country)).size, "Countries"],
    [draft.hidden.length, "Hidden by you"],
    [draft.featured.length, "Featured by you"],
  ].map(([n, label]) => `<div class="admin-stat"><div class="stat-num">${n}</div>
    <div class="stat-label">${label}</div></div>`).join("");
  $("adminCats").innerHTML = CATS.map(c =>
    `<button type="button" class="chip${category === c ? " active" : ""}" data-cat="${c}">
      ${c === "all" ? "All" : c[0].toUpperCase() + c.slice(1)}${c !== "all" && counts[c] ? " (" + counts[c] + ")" : ""}
     </button>`).join("");
  const q = query.toLowerCase();
  const list = deals.filter(d =>
    (category === "all" || d.department === category) &&
    (!q || (d.title + " " + (d.title_en || "") + " " + (d.brand || "") + " " + d.source).toLowerCase().includes(q)));
  $("adminEmpty").hidden = list.length > 0;
  $("adminRows").innerHTML = list.map(d => `<tr>
    <td>${d.image ? `<img src="${esc(d.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</td>
    <td><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title_en || d.title)}</a>
      ${d.brand ? ` <span class="deal-brand">${esc(d.brand)}</span>` : ""}
      ${d.discount_pct ? ` <strong style="color:var(--gold)">-${d.discount_pct}%</strong>` : ""}</td>
    <td>${esc(d.department)} / ${esc(d.subcategory)}</td>
    <td>${d.price != null ? esc(d.price + " " + d.currency) : "—"}</td>
    <td>${esc(d.source)} (${esc(d.country)})</td>
    <td><button type="button" class="toggle-btn${draft.hidden.includes(d.id) ? " on" : ""}"
      data-hide="${esc(d.id)}">${draft.hidden.includes(d.id) ? "Hidden" : "Hide"}</button></td>
    <td><button type="button" class="toggle-btn${draft.featured.includes(d.id) ? " on" : ""}"
      data-feature="${esc(d.id)}">${draft.featured.includes(d.id) ? "Featured" : "Feature"}</button></td>
  </tr>`).join("");
}

async function load() {
  const [dealsRes, curRes] = await Promise.allSettled([
    fetch("data/deals.json", {cache: "no-cache"}),
    fetch("data/curation.json", {cache: "no-cache"}),
  ]);
  if (dealsRes.status === "fulfilled" && dealsRes.value.ok) {
    const payload = await dealsRes.value.json();
    deals = payload.deals || [];
    const perSource = (payload.sources || [])
      .map(s => `${s.name}: ${s.count}`).join(" • ");
    $("importInfo").textContent =
      `Last import: ${payload.generated_at || "unknown"} • ${perSource}`;
  } else {
    $("importInfo").textContent = "Could not load data/deals.json.";
  }
  /* Seed the draft from the published curation if no local draft exists. */
  if (!draft.hidden.length && !draft.featured.length &&
      curRes.status === "fulfilled" && curRes.value.ok) {
    const cur = await curRes.value.json().catch(() => null);
    if (cur) draft = {hidden: cur.hidden || [], featured: cur.featured || []};
  }
  saveDraft(); render();
}

$("adminSearch").addEventListener("input", e => { query = e.target.value.trim(); render(); });
$("adminCats").addEventListener("click", e => {
  const btn = e.target.closest("[data-cat]");
  if (btn) { category = btn.dataset.cat; render(); }
});
document.addEventListener("click", e => {
  const hide = e.target.closest("[data-hide]");
  if (hide) return toggle("hidden", hide.dataset.hide);
  const feat = e.target.closest("[data-feature]");
  if (feat) return toggle("featured", feat.dataset.feature);
});
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(draft, null, 2) + "\n"],
    {type: "application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "curation.json";
  a.click();
  URL.revokeObjectURL(a.href);
});
$("importFile").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const cur = JSON.parse(await file.text());
    draft = {hidden: cur.hidden || [], featured: cur.featured || []};
    saveDraft(); render();
  } catch (err) { alert("That file is not valid curation JSON."); }
});
$("resetBtn").addEventListener("click", () => {
  draft = {hidden: [], featured: []}; saveDraft(); render();
});
load();
