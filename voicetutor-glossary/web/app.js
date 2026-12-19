"use strict";
const root = document.getElementById("work");
const state = { term: "wer", query: "", group: "", view: "", expanded: false };
const mobile = window.matchMedia("(max-width: 760px)");
const offline = location.protocol === "file:";
const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const norm = value => value.toLocaleLowerCase("ru").replace(/ё/g, "е").trim();
const sorted = items => [...items].sort((a, b) => a.title.localeCompare(b.title, "ru"));
const groupIcons = {speech: "mic", tutoring: "chat", metrics: "pulse", design: "design", data: "data"};
const groupColors = {speech: "#72d3db", tutoring: "#e9abce", metrics: "#b79bff", design: "#efbd75", data: "#88b4ff"};
let db, byId, byGroup, bySource;

function sourceLink(source, full = false) {
  const local = !source.url.startsWith("https://");
  const title = full ? source.author + " · " + source.title : source.title;
  return `<a class="source-link" href="${esc(source.url)}" ${local ? "" : 'target="_blank" rel="noopener noreferrer"'}>${esc(title)} ${icon(local ? "next" : "external")}</a>`;
}
function groupTag(term) {
  return `<span class="category g-${term.group}">${icon(groupIcons[term.group])}${esc(byGroup.get(term.group).title)}</span>`;
}
function relations(id) {
  return db.edges.filter(e => e.to === id || e.from === id).map(edge => ({
    edge, other: byId.get(edge.from === id ? edge.to : edge.from), out: edge.from === id
  }));
}
function matches() {
  const needle = norm(state.query);
  const items = db.terms.filter(t => !state.group || state.group === t.group);
  if (!needle) return sorted(items);
  const keys = t => [t.title, t.short, ...t.aliases].map(norm);
  const exact = items.filter(t => keys(t).includes(needle));
  return sorted(exact.length ? exact : items.filter(t => keys(t).some(key => key.includes(needle))));
}
function termExample(term) {
  if (term.id !== "wer") return `<p>${esc(term.example)}</p>`;
  const pair = /^Эталон «([^»]+)», гипотеза «([^»]+)»/.exec(term.example);
  if (!pair) return `<p>${esc(term.example)}</p>`;
  const ref = pair[1].split(/\s+/), heard = pair[2].split(/\s+/);
  const deleted = ref.findIndex((_, i) => ref.filter((__, j) => i !== j).join(" ") === heard.join(" "));
  if (deleted < 0) return `<p>${esc(term.example)}</p>`;
  const words = (gap = false) => ref.map((word, i) => i !== deleted ? `<span>${esc(word)}</span>` :
    gap ? '<span class="missing" aria-label="пропуск">—</span>' : `<span class="target">${esc(word)}</span>`).join("");
  const percent = new Intl.NumberFormat("ru", {maximumFractionDigits: 1}).format(100 / ref.length);
  return `<div class="alignment" aria-hidden="true"><div class="utterances">
    <div><small>Эталон</small><div class="words">${words()}</div></div>
    <div><small>Распознано</small><div class="words">${words(true)}</div></div>
    </div><div class="wer-value"><span>WER</span><strong>${percent}<small>%</small></strong><span>1 из ${ref.length} слов</span></div></div>
    <span class="sr-only">${esc(term.example)}</span>`;
}
function actionSlot(label, href, glyph, variant) {
  return `<span data-asx-action="${variant}" data-label="${esc(label)}" data-href="${esc(href)}" data-icon-name="${glyph}"><a data-asx-fallback class="action" href="${esc(href)}">${icon(glyph)} ${esc(label)}</a></span>`;
}
function termCard(term) {
  const aliases = [...new Set([term.short, ...term.aliases])].filter(s => s && s !== term.title);
  return `<div class="card-top">${groupTag(term)}
      <a class="json-link" href="api/v1/terms/${term.id}.json" aria-label="Карточка JSON">${icon("braces")} JSON ${icon("external")}</a></div>
    <h2 class="detail-title" id="term-title" tabindex="-1">${esc(term.title)}</h2>
    <div class="aliases">${aliases.map((s, i) => i === 0 && term.short === s ? `<code>${esc(s)}</code>` : `<span>${esc(s)}</span>`).join("")}</div>
    <p class="definition">${esc(term.definition)}</p>
    <div class="example"><h3>${icon("bulb")} Учебный пример</h3>${termExample(term)}</div>
    <section class="term-section"><h3>Связанные понятия</h3><div class="chips">${relations(term.id).map(r =>
      `<a class="chip" href="#term/${r.other.id}">${esc(r.other.title)} ${icon("up")}</a>`).join("")}</div></section>
    <section class="term-section"><h3>Источники определения</h3><div class="sources-inline">${term.sourceIds.map(id => sourceLink(bySource.get(id), true)).join("")}</div></section>
    <div class="card-foot">${actionSlot("Показать на карте", "#map/"+term.id, "map", "primary")}</div>`;
}
function setExpanded(open) {
  state.expanded = open;
  const panel = document.getElementById("term-index");
  if (!panel) return;
  panel.dataset.open = String(open);
  document.getElementById("index-toggle").setAttribute("aria-expanded", String(open));
}
function updateList(selectMatch = false, reveal = false) {
  const results = matches(), list = document.getElementById("entries"), card = document.getElementById("detail");
  if (selectMatch && results.length && !results.some(t => t.id === state.term)) {
    state.term = results[0].id;
    history.replaceState(null, "", "#term/" + state.term);
  }
  document.getElementById("list-count").textContent = results.length + " из " + db.terms.length;
  list.innerHTML = results.map(t => `<a class="index-item g-${t.group}" href="#term/${t.id}" ${t.id === state.term ? 'aria-current="true"' : ""}>
    <span class="dot"></span><span>${esc(t.title)}</span>${t.id === state.term ? icon("next") : ""}</a>`).join("");
  if (!results.length) {
    list.innerHTML = '<p class="no-results">Совпадений нет</p>';
    card.innerHTML = `<div class="empty"><span class="empty-symbol">${icon("search")}</span><h2>Термины не найдены</h2><p>Попробуйте другое слово или выберите все разделы.</p><button class="action" id="clear" type="button">Сбросить поиск и фильтр</button></div>`;
    document.getElementById("clear").onclick = () => {
      state.group = ""; state.query = ""; dictionary(); document.getElementById("query").focus();
    };
  } else {
    card.innerHTML = termCard(byId.get(state.term));
    const selected = list.querySelector('[aria-current="true"]');
    if (reveal && selected && list.clientHeight) {
      const row = selected.getBoundingClientRect(), box = list.getBoundingClientRect();
      if (row.top < box.top || row.bottom > box.bottom) list.scrollTop += row.top - box.top - list.clientHeight * .37;
    }
  }
  document.dispatchEvent(new Event("vt:render"));
}
function dictionary() {
  root.innerHTML = `<div class="board"><aside class="panel index" id="term-index" aria-label="Указатель терминов">
    <div class="index-head"><h2>${icon("book")} Термины</h2><span id="list-count" class="result-count" aria-live="polite"></span></div>
    <div class="tools"><label class="sr-only" for="query">Поиск термина</label><div class="search-box">${icon("search")}
      <input id="query" type="search" placeholder="Найти термин…" autocomplete="off" aria-controls="entries"><kbd aria-hidden="true">/</kbd></div>
      <button id="index-toggle" class="index-toggle" aria-label="Указатель и фильтр разделов" aria-controls="index-body" aria-expanded="false">${icon("filter")}</button></div>
    <div id="index-body"><div class="select-wrap">${icon("grid")}<select id="group" aria-label="Раздел глоссария">
      <option value="">Все разделы</option>${db.groups.map(g => `<option value="${g.id}">${esc(g.title)}</option>`).join("")}</select>${icon("chevron")}</div>
      <div id="entries" class="index-list"></div></div>
    </aside><article id="detail" class="panel detail" aria-label="Карточка термина"></article></div>`;
  const query = document.getElementById("query"), group = document.getElementById("group");
  query.value = state.query; group.value = state.group;
  query.oninput = () => {state.query = query.value; if (mobile.matches) setExpanded(true); updateList(true);};
  query.onfocus = () => {if (mobile.matches) setExpanded(true);};
  group.onchange = () => {state.group = group.value; updateList(true, true);};
  document.getElementById("index-toggle").onclick = () => setExpanded(!state.expanded);
  document.getElementById("entries").onclick = event => {
    if (!mobile.matches || !event.target.closest("a")) return;
    setExpanded(false);
    requestAnimationFrame(() => document.getElementById("detail").focus({preventScroll: true}));
  };
  document.getElementById("detail").tabIndex = -1;
  setExpanded(state.expanded);
  updateList(false, true);
}
function mapPage(id, groupId) {
  const focus = byId.get(id), group = byGroup.get(groupId);
  let content = "";
  if (focus) {
    const neighbors = relations(id);
    const nodes = neighbors.map(r => ({
      title: r.other.title, color: groupColors[r.other.group], href: "#map/" + r.other.id, out: r.out,
      tip: `${byId.get(r.edge.from).title} — ${r.edge.relation} — ${byId.get(r.edge.to).title}`
    }));
    content = `<div class="map-heading"><div>${groupTag(focus)}<h2>${esc(focus.title)}</h2></div>${actionSlot("Открыть определение", "#term/"+focus.id, "book", "secondary")}</div>
      ${graphMarkup({title: focus.title, href: "#term/" + id}, nodes, false)}
      <div class="relations-list"><h3>Связи понятия</h3>${neighbors.map(r => `<a class="relation-row" href="#map/${r.other.id}">
        <span>${esc(byId.get(r.edge.from).title)}</span><span class="relation-name">${icon("next")}${esc(r.edge.relation)}</span><strong>${esc(byId.get(r.edge.to).title)}</strong></a>`).join("")}</div>`;
  } else if (group) {
    content = `<div class="group-info g-${group.id}"><span class="group-icon">${icon(groupIcons[group.id])}</span><h2>${esc(group.title)}</h2><p>${esc(group.description)}</p></div>
      <div class="group-terms">${sorted(db.terms.filter(t => t.group === group.id)).map(t => `<a class="group-term g-${group.id}" href="#map/${t.id}"><span class="dot"></span>${esc(t.title)} ${icon("next")}</a>`).join("")}</div>`;
  } else {
    const nodes = db.groups.map(g => ({title: g.title, color: groupColors[g.id], href: "#map/group/" + g.id, out: true}));
    content = `<div class="map-heading"><div><h2>Разделы исследования</h2><p class="muted">Выберите раздел, затем термин, чтобы увидеть его связи.</p></div></div>
      ${graphMarkup({title: "Глоссарий VoiceTutor"}, nodes, true)}
      <div class="group-grid">${db.groups.map(g => `<a class="group-link g-${g.id}" href="#map/group/${g.id}"><span class="group-icon">${icon(groupIcons[g.id])}</span><strong>${esc(g.title)}</strong><small>${numberLabel(db.terms.filter(t => t.group === g.id).length, ["термин","термина","терминов"])}</small></a>`).join("")}</div>`;
  }
  root.innerHTML = `<section class="panel page-panel"><div class="map-tools">
    <a class="back-link" href="#map">${icon("grid")} Все разделы</a>
    <div class="select-wrap map-picker">${icon("map")}<select id="map-select" aria-label="Центр карты"><option value="">Выбрать термин</option>
      ${sorted(db.terms).map(t => `<option value="${t.id}" ${focus?.id === t.id ? "selected" : ""}>${esc(t.title)}</option>`).join("")}</select>${icon("chevron")}</div>
    <a class="tool-link" href="mindmap.svg">Полная MindMap (SVG) ${icon("external")}</a></div>${content}</section>`;
  document.getElementById("map-select").onchange = e => {location.hash = e.target.value ? "#map/" + e.target.value : "#map";};
}
function sourcesPage() {
  root.innerHTML = `<div class="source-grid">${db.sources.map(s => `<article class="panel source-card">
    <div class="source-meta">${icon(s.url.startsWith("https://") ? "book" : "library")} <span>${esc(s.author)}</span></div>
    <h2>${sourceLink(s)}</h2><p>${esc(s.note)}</p></article>`).join("")}</div>`;
}
function apiPage() {
  const endpoints = [["terms.json","Полная коллекция карточек"],["terms/wer.json","Одна карточка по идентификатору"],["groups.json","Тематические разделы"],["groups/speech.json","Термины одного раздела"],["graph.json","Узлы и направленные связи"],["sources.json","Библиографические записи"],["health.json","Версия и число терминов"]];
  const example = offline ? "http://localhost:8080/api/v1/terms/wer.json" : new URL("api/v1/terms/wer.json", location.href).href;
  root.innerHTML = `<section class="panel page-panel api-panel"><h2>Ресурсы Web API</h2><p class="muted">Ресурсы доступны для чтения в формате JSON. Для запроса заголовков используйте HEAD.</p>
    <div class="endpoints">${endpoints.map(([url, desc]) => `<a class="endpoint" href="api/v1/${url}"><code class="http-verb">GET</code><code class="endpoint-url">/api/v1/${url}</code><span>${desc}</span>${icon("external")}</a>`).join("")}</div>
    <h3>Получить определение WER</h3><pre><code>${esc("curl -s " + example)}</code></pre></section>`;
}
function numberLabel(value, words) {
  const n = value % 100, d = n % 10, i = n >= 11 && n <= 14 ? 2 : d === 1 ? 0 : d >= 2 && d <= 4 ? 1 : 2;
  return value + " " + words[i];
}
const sections = {
  term: ["Глоссарий VoiceTutor", "Речь, учебный диалог и метрики голосового интерфейса."],
  map: ["Карта понятий", "Проследите, как понятия связаны в исследовании VoiceTutor."],
  sources: ["Источники глоссария", "Публикации, стандарты и материалы исследования VoiceTutor."],
  api: ["Программный интерфейс", "Карточки, разделы и связи глоссария в формате JSON."]
};
function render() {
  const [route, id, group] = location.hash.slice(1).split("/");
  const view = Object.hasOwn(sections, route) ? route : "term";
  document.body.dataset.view = view;
  document.getElementById("heading").innerHTML = view === "term" ? 'Глоссарий <span>VoiceTutor</span>' : sections[view][0];
  document.getElementById("intro").textContent = sections[view][1];
  document.querySelectorAll("[data-nav]").forEach(a => {
    if (a.dataset.nav === view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (view === "term") {
    state.term = byId.has(id) ? id : "wer";
    if (!matches().some(t => t.id === state.term)) {state.query = ""; state.group = "";}
    if (state.view === "term" && document.getElementById("entries")) {
      document.getElementById("query").value = state.query;
      document.getElementById("group").value = state.group;
      updateList(false, true);
    } else {state.expanded = false; dictionary();}
  } else if (view === "map") {mapPage(id, id === "group" ? group : "");}
  else if (view === "sources") {sourcesPage();}
  else {apiPage();}
  const activeSection = state.view;
  state.view = view;
  if (activeSection && activeSection !== view) window.scrollTo(0, 0);
  document.dispatchEvent(new Event("vt:render"));
  document.title = view === "term" ? sections.term[0] : sections[view][0] + " · VoiceTutor";
}
async function loadCatalogue() {
  if (offline) return JSON.parse(document.getElementById("offline-data").textContent);
  const [terms, groups, sources, graph] = await Promise.all(["terms","groups","sources","graph"].map(async name => {
    const response = await fetch("api/v1/" + name + ".json");
    if (!response.ok) throw Error(response.status + " " + name);
    return response.json();
  }));
  return {terms, groups, sources, edges: graph.edges};
}
loadCatalogue().then(data => {
  db = data;
  [byId, byGroup, bySource] = [db.terms, db.groups, db.sources].map(items => new Map(items.map(item => [item.id, item])));
  document.getElementById("stats").innerHTML = [
    ["book", db.terms.length, ["термин","термина","терминов"]],
    ["grid", db.groups.length, ["раздел","раздела","разделов"]],
    ["map", db.edges.length, ["связь","связи","связей"]]
  ].map(([glyph, count, words]) => `<li>${icon(glyph)}<span><b>${count}</b> ${numberLabel(count, words).split(" ")[1]}</span></li>`).join("");
  document.querySelector(".skip").onclick = e => {e.preventDefault(); document.getElementById("main").focus();};
  document.addEventListener("keydown", e => {
    const editing = e.target.closest("input,textarea,select,button,[contenteditable=true]");
    if (e.key === "/" && !editing && !e.altKey && !e.ctrlKey && !e.metaKey && state.view === "term") {
      e.preventDefault(); document.getElementById("query").focus();
    }
    if (e.key === "Escape" && state.view === "term" && mobile.matches && state.expanded) {
      e.preventDefault(); setExpanded(false); document.getElementById("index-toggle").focus();
    }
  });
  window.addEventListener("hashchange", render);
  render();
}).catch(() => {root.innerHTML = '<div class="panel page-panel"><h2>Словарь не загрузился</h2><p>Проверьте доступ к <a href="api/v1/terms.json">коллекции терминов</a> и обновите страницу.</p></div>';});
