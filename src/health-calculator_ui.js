/*!
 * health-calculator_ui — the Health-Calculator PAGE: binds the markup of
 * health-calculator.html to health-calculator.js (the calculator list with a
 * search, the profile, metric / imperial units, the inputs of each calculator,
 * the result with its scale, tiles, table and Chart.js chart, the meal builder,
 * the food log, custom foods, the weight diary, water reminders, the printable
 * health card with its title in the site's text + font block, CSV and project
 * import / export, undo / redo, journal, interface language).
 *
 *   init({ lang, mount }) -> Promise<App-Kit app>      mount: where the app goes when the page does not hold it yet: texts, intro, help, journal, undo/redo, autosave and shortcuts come from
 *   App-Kit; Export / Import (JSON work, CSV diary) stay this page's own.

 * All numbers are kept metric (cm, kg) in the work; imperial units are a view.
 * Every text that comes from the user (food names, diary notes) is written as
 * textContent, never as HTML.
 *
 * License: MIT.
 */
import { Modal, Toast } from "bootstrap";
import { createApp } from "@openlibsdev/app-kit";
import { saveFile } from "@openlibsdev/image-forge";
import { autoEnhance } from "@openlibsdev/app-kit/shared/color-picker.js";
import { mountTextFont } from "@openlibsdev/app-kit/shared/text-font.js";
import { osProfile, onOsSettings } from "@openlibsdev/app-kit/shared/os-settings.js";   // the person’s profile in OpenLibs OS
import HealthCalc, { APP } from "./health-calculator.js";

const $ = (id) => document.getElementById(id);
const H = HealthCalc;

let work = H.normalizeWork({});
let snapTimer = null, app = null;   // App-Kit: texts, intro, help, journal, undo/redo, autosave, shortcuts
let chart = null, ChartLib = null, block = null, waterTimer = null;
let reader = null;                 // "Read aloud" of the result (App-Kit: shared/read-aloud.js)

function injectOwnCss() {
    if (document.querySelector('link[href$="health-calculator.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("./health-calculator.css", import.meta.url).href;
    document.head.appendChild(link);
}
/* a value in a text can be a number with its unit ({ v, u } -> fmt) */
function t(key, params) {
    const p = {};
    if (params) for (const k in params) p[k] = fmt(params[k]);
    return app ? app.t(key, p) : key;
}
function lang() { return app ? app.lang() : "en"; }

/* ----- element helper: textContent only ----- */
function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}
function icon(name, extra) { return h("i", "bi bi-" + name + (extra ? " " + extra : "")); }

/* ----- units and formatting ----- */
const imperial = () => work.units === "imperial";
function nf(n, d) { return new Intl.NumberFormat(lang(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n); }
function kgText(kg) { return imperial() ? nf(H.UNITS.kgToLb(kg), 1) + " " + t("unit.lb") : nf(kg, 1) + " " + t("unit.kg"); }
function cmText(cm) { return imperial() ? nf(H.UNITS.cmToIn(cm), 1) + " " + t("unit.in") : nf(cm, 1) + " " + t("unit.cm"); }
function dateText(d, short) {
    const o = short ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" };
    try { return d.toLocaleDateString(lang(), o); } catch (_) { return H.isoDate(d); }
}
/* A result value (see health-calculator.js) as text. */
function fmt(v) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    if (v instanceof Date) return dateText(v);
    if (v.key) return t(v.key, v.params);
    if (v.kg != null) return kgText(v.kg);
    if (v.cm != null) return cmText(v.cm);
    if (v.date) return dateText(v.date, v.short);
    if (v.range) return v.range.map(function (x) { return x instanceof Date ? dateText(x, true) : fmt(x); }).join(" – ");
    if (v.n != null) return nf(v.n, v.d == null ? 1 : v.d) + (v.unit ? " " + t(v.unit) : "");
    if (v.text != null) return v.text + (v.unit ? " " + t(v.unit) : "");
    if (v.pair) return fmt(v.pair[0]) + " " + t(v.pair[1]) + (v.cat ? " — " + t(v.cat) : "");
    if (v.macros) return t("card.macroText", { p: v.macros[0], f: v.macros[1], c: v.macros[2] });
    return "";
}
/* Field value <-> metric: unit "len" (cm / in), "wt" (kg / lb). */
function toView(unit, metric) {
    if (metric === "" || metric == null || isNaN(+metric)) return metric == null ? "" : metric;
    if (!imperial()) return +(+metric).toFixed(1);
    if (unit === "len") return +H.UNITS.cmToIn(+metric).toFixed(1);
    if (unit === "wt") return +H.UNITS.kgToLb(+metric).toFixed(1);
    return metric;
}
function toMetric(unit, view) {
    if (view === "" || isNaN(+view)) return view;
    if (!imperial()) return +view;
    if (unit === "len") return H.UNITS.inToCm(+view);
    if (unit === "wt") return H.UNITS.lbToKg(+view);
    return +view;
}
function unitLabel(unit) { return unit === "len" ? t(imperial() ? "unit.in" : "unit.cm") : unit === "wt" ? t(imperial() ? "unit.lb" : "unit.kg") : ""; }

/* ----- journal ----- */
/* the journal window is shared by every module: src/app-kit/app-kit.js (createJournal) (filter, copy, clear, 29 languages) */
function log(type, msg) { if (app) app.log(type, msg); }
function status(kind, msg) {
    const el = $("hcStatus");
    el.className = "alert py-2 px-3 small mt-3 mb-0" + (msg ? " alert-" + kind : " d-none");
    el.textContent = msg || "";
}

/* ----- undo steps (App-Kit keeps the history); a change becomes a step after a short pause ----- */
function changed() { if (app) app.touch(); }
function snapshot() { clearTimeout(snapTimer); snapTimer = null; if (app) app.commit(); }
function scheduleSnapshot() { clearTimeout(snapTimer); snapTimer = setTimeout(snapshot, 450); }
function applyWork(next, record) {
    work = H.normalizeWork(next);
    renderAll();
    if (record) snapshot(); else changed();
}
function commit(record) { renderResult(); if (record) snapshot(); else scheduleSnapshot(); }

/* ----- the calculator list ----- */
function calcName(id) { return t("c." + id); }
function buildCalcList() {
    const list = $("calcList"); list.innerHTML = "";
    const q = $("calcSearch").value.trim().toLowerCase();
    let shown = 0;
    H.GROUPS.forEach(function (g) {
        const ids = Object.keys(H.CALCS).filter(function (id) {
            if (H.CALCS[id].group !== g) return false;
            return !q || (calcName(id) + " " + t("cd." + id) + " " + id).toLowerCase().indexOf(q) >= 0;
        });
        if (!ids.length) return;
        list.appendChild(h("div", "list-group-item small text-uppercase text-secondary fw-semibold bg-body-tertiary py-1", t("g." + g)));
        ids.forEach(function (id) {
            const b = h("button", "list-group-item list-group-item-action d-flex align-items-center gap-2" + (id === work.calc ? " active" : ""));
            b.type = "button"; b.dataset.calc = id;
            if (id === work.calc) b.setAttribute("aria-current", "true");
            b.append(icon(H.CALCS[id].icon), h("span", "", calcName(id)));
            list.appendChild(b); shown++;
        });
    });
    if (!shown) list.appendChild(h("div", "list-group-item text-secondary small", t("search.none")));
}
function selectCalc(id) {
    if (!H.CALCS[id] || id === work.calc) return;
    work.calc = id;
    buildCalcList(); buildInputs(); renderResult(); snapshot();
    log("action", t("logCalc", { name: calcName(id) }));
}

/* ----- the profile ----- */
function writeProfile() {
    const p = work.profile;
    $("sexMale").checked = p.sex === "male"; $("sexFemale").checked = p.sex === "female";
    $("pAge").value = p.age || "";
    $("pHeight").value = p.height ? toView("len", p.height) : "";   // the person's own data: empty until they enter it
    $("pWeight").value = p.weight ? toView("wt", p.weight) : "";
    $("pHeightUnit").textContent = unitLabel("len");
    $("pWeightUnit").textContent = unitLabel("wt");
    $("unitsMetric").checked = !imperial(); $("unitsImperial").checked = imperial();
}
function readProfile() {
    work.profile = {
        sex: $("sexFemale").checked ? "female" : ($("sexMale").checked ? "male" : ""),
        age: +$("pAge").value || 0,
        height: +toMetric("len", $("pHeight").value) || 0,
        weight: +toMetric("wt", $("pWeight").value) || 0
    };
}

/* ----- the inputs of the current calculator ----- */
function calcValues(id) {
    id = id || work.calc;
    return Object.assign(H.inputDefaults(id), work.values[id] || {});
}
function setValue(key, v) {
    const id = work.calc;
    work.values[id] = Object.assign({}, work.values[id] || {}, { [key]: v });
}
function fieldFor(f, values) {
    const col = h("div", f.type === "select" ? "col-12" : "col-6");
    const id = "in_" + f.key;
    const lab = h("label", "form-label small mb-1", t("in." + f.key) + (f.unit ? " (" + unitLabel(f.unit) + ")" : ""));
    lab.htmlFor = id; col.appendChild(lab);
    let el;
    if (f.type === "select") {
        el = h("select", "form-select");
        f.options.forEach(function (o) { const op = h("option", "", t("opt." + f.key + "." + o)); op.value = o; el.appendChild(op); });
        el.value = values[f.key];
    } else {
        el = h("input", "form-control");
        el.type = f.type === "number" ? "number" : f.type;
        if (f.type === "number") {
            el.inputMode = "decimal";
            if (f.min != null) el.min = f.unit ? toView(f.unit, f.min) : f.min;
            if (f.max != null) el.max = f.unit ? toView(f.unit, f.max) : f.max;
            el.step = f.step || (f.unit ? 0.1 : 1);
            if (f.optional) el.placeholder = t("ph.optional");
        }
        el.value = f.unit ? toView(f.unit, values[f.key]) : values[f.key];
    }
    el.id = id; el.dataset.input = f.key; if (f.unit) el.dataset.unit = f.unit;
    col.appendChild(el);
    return col;
}
function foodOptions(sel, value) {
    sel.innerHTML = "";
    const g1 = h("optgroup"); g1.label = t("food.builtin");
    H.FOODS.slice().sort(function (a, b) { return t(a.name).localeCompare(t(b.name), lang()); })
        .forEach(function (f) { const o = h("option", "", t(f.name) + " · " + f.k + " " + t("unit.kcal")); o.value = f.id; g1.appendChild(o); });
    sel.appendChild(g1);
    if (work.custom.length) {
        const g2 = h("optgroup"); g2.label = t("food.custom");
        work.custom.forEach(function (f) { const o = h("option", "", f.name + " · " + f.k + " " + t("unit.kcal")); o.value = f.id; g2.appendChild(o); });
        sel.appendChild(g2);
    }
    if (value && H.findFood(value, work.custom)) sel.value = value;
}
function toolInputs(id, box) {
    const row = h("div", "row g-2 align-items-end");
    const add = function (node, cls) { const c = h("div", cls); c.appendChild(node); row.appendChild(c); return c; };
    const labeled = function (forId, key, node, cls) {
        const c = h("div", cls); const l = h("label", "form-label small mb-1", t(key)); l.htmlFor = forId; c.append(l, node); row.appendChild(c); return node;
    };
    if (id === "meal" || id === "foodlog") {
        if (id === "foodlog") {
            const d = h("input", "form-control"); d.type = "date"; d.id = "logDate"; d.value = work.values.foodlog && work.values.foodlog.date || H.isoDate();
            labeled("logDate", "in.logDate", d, "col-6");
            const m = h("select", "form-select"); m.id = "logMeal";
            H.MEALS.forEach(function (k) { const o = h("option", "", t("meal." + k)); o.value = k; m.appendChild(o); });
            m.value = defaultMeal();
            labeled("logMeal", "in.meal", m, "col-6");
        }
        const s = h("select", "form-select"); s.id = "foodSel"; foodOptions(s, "chicken");
        labeled("foodSel", "in.food", s, "col-12");
        const g = h("input", "form-control"); g.type = "number"; g.id = "foodGrams"; g.min = 1; g.max = 5000; g.value = 100; g.inputMode = "decimal";
        labeled("foodGrams", "in.grams", g, "col-6");
        const b = h("button", "btn btn-primary w-100"); b.type = "button"; b.id = "foodAddBtn"; b.append(icon("plus-lg", "me-1"), t("btn.add"));
        add(b, "col-6");
    } else if (id === "diary") {
        const d = h("input", "form-control"); d.type = "date"; d.id = "diaryDate"; d.value = H.isoDate();
        labeled("diaryDate", "in.diaryDate", d, "col-6");
        const w = h("input", "form-control"); w.type = "number"; w.id = "diaryWeight"; w.step = 0.1; w.inputMode = "decimal"; w.value = work.profile.weight ? toView("wt", work.profile.weight) : "";
        labeled("diaryWeight", t("in.diaryWeight") + " (" + unitLabel("wt") + ")", w, "col-6");
        const wa = h("input", "form-control"); wa.type = "number"; wa.id = "diaryWaist"; wa.step = 0.1; wa.placeholder = t("ph.optional");
        labeled("diaryWaist", t("in.waist") + " (" + unitLabel("len") + ")", wa, "col-6");
        const n = h("input", "form-control"); n.type = "text"; n.id = "diaryNote"; n.maxLength = 200; n.autocomplete = "off";
        labeled("diaryNote", "in.note", n, "col-6");
        const b = h("button", "btn btn-primary w-100"); b.type = "button"; b.id = "diaryAddBtn"; b.append(icon("plus-lg", "me-1"), t("btn.addEntry"));
        add(b, "col-12");
    }
    box.appendChild(row);
}
function defaultMeal() { const hr = new Date().getHours(); return hr < 11 ? "breakfast" : hr < 16 ? "lunch" : hr < 21 ? "dinner" : "snack"; }
function buildInputs() {
    const id = work.calc, def = H.CALCS[id], box = $("inputsBody");
    box.innerHTML = "";
    $("inputsTitle").textContent = calcName(id);
    $("inputsDesc").textContent = t("cd." + id);
    if (def.tool) toolInputs(id, box);
    else if (def.inputs.length) {
        const values = calcValues(id), row = h("div", "row g-2");
        def.inputs.forEach(function (f) {
            if (f.showIf && f.showIf !== work.profile.sex) return;
            row.appendChild(fieldFor(f, values));
        });
        box.appendChild(row);
    }
    if (id === "water") {
        const wrap = h("div", "mt-3 border-top pt-3"), l = h("label", "form-label small mb-1", t("in.waterEvery")), s = h("select", "form-select");
        l.htmlFor = "waterEvery"; s.id = "waterEvery";
        [0, 30, 60, 90, 120].forEach(function (m) { const o = h("option", "", m ? t("opt.every", { n: m }) : t("opt.off")); o.value = m; s.appendChild(o); });
        s.value = work.waterEvery;
        wrap.append(l, s, h("div", "form-text", t("hint.water")));
        box.appendChild(wrap);
    }
    const usesProfile = ["childbmi", "preg", "ovul", "pace", "orm", "bp", "a1c", "sleep", "caffeine", "smoke", "meal"].indexOf(id) < 0;
    // the profile stays as it is (it is used by the other calculators and can be changed here); only a note says so
    $("profileHint").classList.toggle("d-none", usesProfile);
    $("customCard").classList.toggle("d-none", !(id === "meal" || id === "foodlog"));
    if (!box.childNodes.length) box.appendChild(h("div", "text-secondary small", t("hint.profileOnly")));
    renderCustomList();
}

/* ----- the result ----- */
// readable colors: the WCAG contrast of two "#rrggbb" colors, and a color darkened (mixed with black) until it reaches min on white
const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function onWhite(c, min) {
    if (!/^#[0-9a-f]{6}$/i.test(c || "")) return c;
    let k = 1, out = c;
    while (contrast(out, "#ffffff") < min && k > 0.3) { k -= 0.04; out = "#" + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join(""); }
    return out;
}
function hero(r, box) {
    if (!r.hero && !r.badge && !r.sub) return;
    const wrap = h("div", "text-center mb-3");
    if (r.hero) {
        const big = h("div", "hc-hero fw-bold lh-1", fmt(r.hero.value));
        // the light theme takes a darker shade of a pale color (large text: 3:1), the dark theme the color itself
        if (r.hero.color) { big.style.setProperty("--hc-hero-light", onWhite(r.hero.color, 3)); big.style.setProperty("--hc-hero-dark", r.hero.color); }
        big.id = "heroValue";
        wrap.appendChild(big);
        if (r.hero.unit) wrap.appendChild(h("div", "text-secondary mt-1", t(r.hero.unit)));
    }
    if (r.badge) {
        const b = h("span", "badge rounded-pill fs-6 mt-2", t(r.badge.key));
        b.id = "heroBadge"; b.style.background = r.badge.color;
        if (/^#[0-9a-f]{6}$/i.test(r.badge.color || "")) b.style.color = contrast(r.badge.color, "#ffffff") >= 4.5 ? "#fff" : "#000";   // white or black text, whichever reads
        b.dataset.cat = r.badge.key;
        wrap.appendChild(h("div")).appendChild(b);
    }
    if (r.sub) wrap.appendChild(h("div", "small text-secondary mt-2", t(r.sub.key, r.sub.params)));
    box.appendChild(wrap);
}
function scale(r, box) {
    if (!r.scale) return;
    const total = r.scale.segments.reduce(function (s, x) { return s + x[0]; }, 0);
    const bar = h("div", "hc-scale d-flex rounded-pill position-relative mb-1");
    r.scale.segments.forEach(function (sg) { const s = h("div"); s.style.flex = String(sg[0] / total); s.style.background = sg[1]; bar.appendChild(s); });
    const mk = h("div", "hc-marker"); mk.style.insetInlineStart = Math.max(0, Math.min(100, r.scale.pos)) + "%"; bar.appendChild(mk);
    // labels sit at their real values on the bar (the first and last aligned to the ends)
    const ticks = h("div", "hc-ticks position-relative small text-secondary mb-3"), rtl = document.documentElement.dir === "rtl";
    r.scale.ticks.forEach(function (tk) {
        const s = h("span", "position-absolute text-nowrap", tk[1]);
        s.style.insetInlineStart = tk[0] + "%";
        const shift = tk[0] <= 0 ? 0 : tk[0] >= 100 ? 100 : 50;
        s.style.transform = "translateX(" + (rtl ? shift : -shift) + "%)";
        ticks.appendChild(s);
    });
    box.append(bar, ticks);
}
function tiles(items, box) {
    if (!items || !items.length) return;
    const row = h("div", "row g-2 mb-3");
    items.forEach(function (it) {
        const c = h("div", it.wide ? "col-12 col-sm-6" : "col-6 col-sm-4"), card = h("div", "border rounded p-2 h-100 bg-body-tertiary");
        card.append(h("div", "small text-secondary", t(it.label)), h("div", "fw-semibold fs-5", fmt(it.value) + (it.unit ? " " + t(it.unit) : "")));
        c.appendChild(card); row.appendChild(c);
    });
    box.appendChild(row);
}
function list(items, box) {
    if (!items || !items.length) return;
    const ul = h("div", "list-group mb-3");
    items.forEach(function (it) {
        const li = h("div", "list-group-item d-flex align-items-center gap-2");
        const dot = h("span", "hc-dot rounded-circle flex-shrink-0"); dot.style.background = it.color || "";
        const mid = h("div", "flex-grow-1"); mid.append(h("div", "fw-semibold", fmt(it.title)));
        if (it.sub) mid.appendChild(h("div", "small text-secondary", fmt(it.sub)));
        li.append(dot, mid);
        if (it.badge) { const b = h("span", "badge", t(it.badge.key)); b.style.background = it.badge.color; if (/^#[0-9a-f]{6}$/i.test(it.badge.color || "")) b.style.color = contrast(it.badge.color, "#ffffff") >= 4.5 ? "#fff" : "#000"; li.appendChild(b); }
        if (it.value != null) li.appendChild(h("span", "fw-semibold text-nowrap", fmt(it.value) + (it.unit ? " " + t(it.unit) : "")));
        ul.appendChild(li);
    });
    box.appendChild(ul);
}
function table(tb, box) {
    if (!tb) return;
    const tbl = h("table", "table table-sm align-middle mb-3");
    if (tb.head) { const tr = h("tr"); tb.head.forEach(function (k) { tr.appendChild(h("th", "", t(k))); }); tbl.appendChild(h("thead")).appendChild(tr); }
    const body = h("tbody");
    tb.rows.forEach(function (r) { const tr = h("tr"); r.forEach(function (c, i) { tr.appendChild(h("td", i ? "text-end fw-semibold" : "", fmt(c))); }); body.appendChild(tr); });
    tbl.appendChild(body); box.appendChild(tbl);
}
function note(r, box) {
    if (r.alert) {
        const a = h("div", "alert py-2 px-3 small mb-3 " + (r.alert.danger ? "alert-danger" : "alert-warning"));
        a.id = "resultAlert"; a.append(icon("exclamation-triangle", "me-1"), t(r.alert.key, r.alert.params)); box.appendChild(a);
    }
    if (r.note) {
        const n = h("div", "alert alert-light border py-2 px-3 small mb-3");
        n.id = "resultNote"; n.append(icon(r.note.icon || "info-circle", "me-1"), t(r.note.key, r.note.params)); box.appendChild(n);
    }
}
async function loadChart() {
    if (!ChartLib) ChartLib = (await import("chart.js/auto")).default;
    return ChartLib;
}
async function drawChart(spec) {
    const wrap = $("chartWrap");
    if (chart) { chart.destroy(); chart = null; }
    if (!spec) { wrap.classList.add("d-none"); return; }
    wrap.classList.remove("d-none");
    const Chart = await loadChart();
    if (chart) { chart.destroy(); chart = null; }
    const css = getComputedStyle(document.body), fg = css.getPropertyValue("--bs-body-color").trim() || "#333", grid = css.getPropertyValue("--bs-border-color").trim() || "#ddd";
    const labels = spec.labels.map(function (l) { return app && app.texts()[l] ? t(l) : l; });
    const doughnut = spec.type === "doughnut";
    chart = new Chart($("chart"), {
        type: spec.type,
        data: { labels: labels, datasets: [{ label: spec.yTitle ? t(spec.yTitle) : "", data: spec.data,
            backgroundColor: doughnut || spec.type === "bar" ? spec.colors : spec.colors[0] + "33", borderColor: doughnut ? "transparent" : spec.colors[0], fill: spec.type === "line", tension: 0.3, pointRadius: spec.type === "line" ? 3 : 0 }] },
        options: { responsive: true, maintainAspectRatio: false, animation: false,
            plugins: { legend: { display: doughnut, position: "bottom", labels: { color: fg } } },
            scales: doughnut ? {} : { x: { ticks: { color: fg }, grid: { color: grid } }, y: { ticks: { color: fg }, grid: { color: grid }, beginAtZero: spec.type !== "line" } } }
    });
}
function renderResult() {
    if (reader && reader.reading()) reader.stop();      // the result read so far is gone
    const id = work.calc, box = $("result");
    box.innerHTML = "";
    status("", "");
    $("previewTitle").textContent = calcName(id);
    let r;
    if (id === "meal") r = mealResult(box);
    else if (id === "foodlog") r = foodlogResult(box);
    else if (id === "diary") r = diaryResult(box);
    else r = H.compute(id, work.profile, calcValues(id));
    if (r.warn) {
        const w = h("div", "alert alert-secondary py-2 px-3 small mb-0"); w.id = "resultWarn"; w.append(icon("info-circle", "me-1"), t(r.warn));
        box.appendChild(w);
    } else {
        hero(r, box); scale(r, box); note(r, box); tiles(r.tiles, box); list(r.list, box); table(r.table, box);
        if (r.after) box.appendChild(r.after);
    }
    drawChart(r.warn ? null : r.chart);
    $("resultFoot").textContent = r.foot ? t(r.foot) : t("foot.general");
}

/* ----- the meal builder ----- */
function itemRow(name, grams, kcal, onRemove) {
    const li = h("div", "list-group-item d-flex align-items-center gap-2");
    li.append(h("span", "flex-grow-1 text-break", name), h("span", "text-secondary small text-nowrap", grams + " " + t("unit.g")), h("span", "fw-semibold text-nowrap", Math.round(kcal) + " " + t("unit.kcal")));
    const b = h("button", "btn btn-sm btn-outline-danger"); b.type = "button"; b.title = t("btn.remove"); b.setAttribute("aria-label", t("btn.remove")); b.appendChild(icon("x-lg"));
    b.addEventListener("click", onRemove); li.appendChild(b);
    return li;
}
function foodName(f) { return f.custom ? f.name : t(f.name); }
function macroTiles(tot) {
    return [{ label: "tile.protein", value: { n: tot.p, d: 1 }, unit: "unit.g" }, { label: "tile.fat", value: { n: tot.f, d: 1 }, unit: "unit.g" }, { label: "tile.carbs", value: { n: tot.c, d: 1 }, unit: "unit.g" }];
}
function macroChart(tot) {
    return tot.k > 0 ? { type: "doughnut", labels: ["tile.protein", "tile.fat", "tile.carbs"], data: [Math.round(tot.p * 4), Math.round(tot.f * 9), Math.round(tot.c * 4)], colors: [H.COLOR.teal, H.COLOR.warn, H.COLOR.blue] } : null;
}
function mealResult() {
    const tot = H.itemsTotals(work.meal, work.custom);
    const after = h("div", "mb-2");
    if (!work.meal.length) after.appendChild(h("div", "text-secondary small mb-3", t("hint.mealEmpty")));
    else {
        const ul = h("div", "list-group mb-2"); ul.id = "mealList";
        work.meal.forEach(function (it, i) {
            const f = H.findFood(it.food, work.custom); if (!f) return;
            ul.appendChild(itemRow(foodName(f), it.grams, f.k * it.grams / 100, function () { work.meal.splice(i, 1); commit(true); log("action", t("logRemoved", { name: foodName(f) })); }));
        });
        const clr = h("button", "btn btn-sm btn-outline-secondary"); clr.type = "button"; clr.id = "mealClearBtn"; clr.append(icon("trash", "me-1"), t("btn.clearMeal"));
        clr.addEventListener("click", function () { work.meal = []; commit(true); log("action", t("logMealCleared")); });
        after.append(ul, clr);
    }
    return { hero: { value: { n: tot.k, d: 0 }, unit: "unit.kcal", color: H.COLOR.teal }, sub: { key: "sub.mealItems", params: { n: work.meal.length } },
        tiles: macroTiles(tot), chart: macroChart(tot), after: after };
}
function addFood() {
    const id = $("foodSel").value, g = +$("foodGrams").value, f = H.findFood(id, work.custom);
    if (!f || !(g > 0 && g <= 5000)) { status("warning", t("warn.grams")); return; }
    if (work.calc === "meal") work.meal.push({ food: id, grams: Math.round(g) });
    else {
        const d = $("logDate").value || H.isoDate();
        work.foodlog[d] = (work.foodlog[d] || []).concat([{ food: id, grams: Math.round(g), meal: $("logMeal").value }]);
    }
    commit(true);
    log("action", t("logAdded", { name: foodName(f), g: Math.round(g) }));
}

/* ----- the food log ----- */
function dailyTarget() {
    const r = H.compute("cal", work.profile, calcValues("cal"));
    return r.warn ? null : r.hero.value.n;
}
function foodlogResult() {
    const d = ($("logDate") && $("logDate").value) || H.isoDate(), items = work.foodlog[d] || [];
    const tot = H.itemsTotals(items, work.custom), target = dailyTarget();
    const after = h("div");
    if (target) {
        const pct = Math.min(100, tot.k / target * 100), bar = h("div", "progress mb-3"), fill = h("div", "progress-bar" + (tot.k > target ? " bg-danger" : " bg-success"));
        bar.setAttribute("role", "progressbar"); bar.setAttribute("aria-valuenow", String(Math.round(pct))); bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", "100");
        fill.style.width = pct + "%"; bar.appendChild(fill); after.appendChild(bar);
    }
    if (!items.length) after.appendChild(h("div", "text-secondary small mb-3", t("hint.logEmpty")));
    H.MEALS.forEach(function (m) {
        const its = items.map(function (it, i) { return [it, i]; }).filter(function (x) { return (x[0].meal || "snack") === m; });
        if (!its.length) return;
        after.appendChild(h("div", "small fw-semibold text-secondary text-uppercase mt-2 mb-1", t("meal." + m)));
        const ul = h("div", "list-group mb-2");
        its.forEach(function (x) {
            const f = H.findFood(x[0].food, work.custom); if (!f) return;
            ul.appendChild(itemRow(foodName(f), x[0].grams, f.k * x[0].grams / 100, function () {
                work.foodlog[d].splice(x[1], 1); if (!work.foodlog[d].length) delete work.foodlog[d];
                commit(true); log("action", t("logRemoved", { name: foodName(f) }));
            }));
        });
        after.appendChild(ul);
    });
    const labels = [], data = [], base = H.parseDate(d) || new Date();
    for (let i = 6; i >= 0; i--) { const day = H.addDays(base, -i), iso = H.isoDate(day); labels.push(dateText(day, true)); data.push(Math.round(H.itemsTotals(work.foodlog[iso], work.custom).k)); }
    return { hero: { value: { n: tot.k, d: 0 }, unit: target ? t("unit.ofTarget", { n: nf(target, 0) }) : "unit.kcal", color: target && tot.k > target ? H.COLOR.bad : H.COLOR.teal },
        sub: { key: "sub.logDay", params: { d: { date: H.parseDate(d) || new Date() } } }, tiles: macroTiles(tot),
        chart: { type: "bar", labels: labels, data: data, colors: data.map(function () { return H.COLOR.teal; }), yTitle: "unit.kcal" }, after: after,
        foot: target ? "foot.logTarget" : "foot.logNoTarget" };
}

/* ----- the weight diary ----- */
function diaryResult() {
    const st = H.diaryStats(work.diary, work.profile.height), after = h("div");
    if (!st) { after.appendChild(h("div", "text-secondary small", t("hint.diaryEmpty"))); return { sub: { key: "sub.diary" }, after: after }; }
    const ul = h("div", "list-group mb-2"); ul.id = "diaryList";
    H.sortDiary(work.diary).reverse().forEach(function (e) {
        const li = h("div", "list-group-item d-flex align-items-center gap-2 flex-wrap");
        li.append(h("span", "text-secondary small text-nowrap", dateText(H.parseDate(e.date))), h("span", "fw-semibold text-nowrap", kgText(e.weight)));
        if (e.waist) li.appendChild(h("span", "small text-nowrap", t("in.waist") + ": " + cmText(e.waist)));
        li.appendChild(h("span", "small text-secondary flex-grow-1 text-break", e.note || ""));
        const b = h("button", "btn btn-sm btn-outline-danger ms-auto"); b.type = "button"; b.title = t("btn.remove"); b.setAttribute("aria-label", t("btn.remove")); b.appendChild(icon("x-lg"));
        b.addEventListener("click", function () { work.diary = work.diary.filter(function (x) { return x.date !== e.date; }); commit(true); log("action", t("logDiaryRemoved", { d: e.date })); });
        li.appendChild(b); ul.appendChild(li);
    });
    after.appendChild(ul);
    const sign = st.change > 0 ? "+" : st.change < 0 ? "−" : "";
    return { hero: { value: { kg: st.last.weight }, color: H.COLOR.teal }, sub: { key: "sub.diaryLast", params: { d: { date: H.parseDate(st.last.date) } } },
        tiles: [{ label: "tile.change", value: sign + kgText(Math.abs(st.change)) }, { label: "tile.entries", value: { n: st.count, d: 0 } },
            { label: "tile.perWeek", value: st.perWeek == null ? "—" : (st.perWeek > 0 ? "+" : st.perWeek < 0 ? "−" : "") + kgText(Math.abs(st.perWeek)) },
            { label: "tile.min", value: { kg: st.min } }, { label: "tile.max", value: { kg: st.max } }, { label: "tile.bmiNow", value: st.bmi ? { n: st.bmi, d: 1 } : "—" }],
        chart: st.count > 1 ? { type: "line", labels: st.labels.map(function (l) { return dateText(H.parseDate(l), true); }), data: st.weights.map(function (w) { return imperial() ? H.round(H.UNITS.kgToLb(w), 1) : H.round(w, 1); }), colors: [H.COLOR.teal], yTitle: imperial() ? "unit.lb" : "unit.kg" } : null,
        after: after };
}
function addDiary() {
    const d = $("diaryDate").value, w = +toMetric("wt", $("diaryWeight").value), wa = $("diaryWaist").value ? +toMetric("len", $("diaryWaist").value) : null;
    if (!H.parseDate(d) || !(w > 2 && w < 500)) { status("warning", t("warn.diary")); return; }
    work.diary = H.addDiaryEntry(work.diary, { date: d, weight: w, waist: wa, note: $("diaryNote").value });
    $("diaryNote").value = "";
    commit(true);
    log("action", t("logDiaryAdded", { d: d, w: kgText(w) }));
}

/* ----- custom foods ----- */
function renderCustomList() {
    const ul = $("customList"); ul.innerHTML = "";
    if (!work.custom.length) { ul.appendChild(h("div", "list-group-item small text-secondary", t("hint.noCustom"))); return; }
    work.custom.forEach(function (f) {
        const li = h("div", "list-group-item d-flex align-items-center gap-2 small");
        li.append(h("span", "flex-grow-1 text-break", f.name), h("span", "text-secondary text-nowrap", f.k + " " + t("unit.kcal") + " · " + t("macro.short", { p: f.p, f: f.f, c: f.c })));
        const b = h("button", "btn btn-sm btn-outline-danger"); b.type = "button"; b.title = t("btn.remove"); b.setAttribute("aria-label", t("btn.remove")); b.appendChild(icon("x-lg"));
        b.addEventListener("click", function () {
            work.custom = work.custom.filter(function (x) { return x.id !== f.id; });
            work.meal = work.meal.filter(function (x) { return x.food !== f.id; });
            Object.keys(work.foodlog).forEach(function (d) { work.foodlog[d] = work.foodlog[d].filter(function (x) { return x.food !== f.id; }); if (!work.foodlog[d].length) delete work.foodlog[d]; });
            refreshFoods(); commit(true); log("action", t("logCustomRemoved", { name: f.name }));
        });
        li.appendChild(b); ul.appendChild(li);
    });
}
function refreshFoods() { const s = $("foodSel"); if (s) foodOptions(s, s.value); renderCustomList(); }
function addCustom() {
    const f = H.makeCustomFood({ name: $("cfName").value, k: $("cfK").value, p: $("cfP").value, f: $("cfF").value, c: $("cfC").value });
    if (!f) { status("warning", t("warn.custom")); return; }
    work.custom.push(f);
    ["cfName", "cfK", "cfP", "cfF", "cfC"].forEach(function (k) { $(k).value = ""; });
    refreshFoods();
    if ($("foodSel")) $("foodSel").value = f.id;
    commit(true);
    log("action", t("logCustomAdded", { name: f.name }));
}

/* ----- water reminders ----- */
function setWaterTimer() {
    clearInterval(waterTimer); waterTimer = null;
    if (!work.waterEvery) return;
    waterTimer = setInterval(remindWater, work.waterEvery * 60000);
}
function remindWater() {
    $("waterToastBody").textContent = t("water.remind");
    Toast.getOrCreateInstance($("waterToast")).show();
    try { if (window.Notification && Notification.permission === "granted") new Notification(t("water.title"), { body: t("water.remind") }); } catch (_) {}
    log("hint", t("water.remind"));
}

/* ----- the health card ----- */
async function buildCard() {
    const area = $("hcPrintArea"), card = H.healthCard(work.profile);
    area.innerHTML = "";
    if (!card) return false;
    const accent = work.card.accent || H.COLOR.teal;
    const wrap = h("div", "hc-card"); wrap.style.setProperty("--hc-accent", accent);
    const head = h("div", "hc-card-head");
    const title = h("div", "hc-card-title", work.card.title || t("card.title"));
    try { if (work.card.family) title.style.fontFamily = '"' + await H.textFontData.useFamily(work.card.family, { bold: work.card.bold, italic: work.card.italic }) + '", sans-serif'; } catch (_) {}
    title.style.fontWeight = work.card.bold ? "700" : "400"; title.style.fontStyle = work.card.italic ? "italic" : "normal";
    const p = card.profile;
    head.append(title, h("div", "hc-card-sub", t("card.profile", { sex: t(p.sex === "male" ? "sex.male" : "sex.female"), age: p.age, h: cmText(p.height), w: kgText(p.weight) }) + " · " + dateText(new Date())));
    wrap.appendChild(head);
    const tbl = h("table", "hc-card-table");
    card.rows.forEach(function (r) { const tr = h("tr"); tr.append(h("td", "", t(r[0])), h("td", "", fmt(r[1]))); tbl.appendChild(tr); });
    wrap.appendChild(tbl);
    const st = H.diaryStats(work.diary, p.height);
    if (st) {
        wrap.appendChild(h("div", "hc-card-h", t("c.diary")));
        const d = h("table", "hc-card-table");
        H.sortDiary(work.diary).slice(-8).forEach(function (e) { const tr = h("tr"); tr.append(h("td", "", dateText(H.parseDate(e.date))), h("td", "", kgText(e.weight) + (e.note ? " — " + e.note : ""))); d.appendChild(tr); });
        wrap.appendChild(d);
    }
    wrap.appendChild(h("div", "hc-card-foot", t("foot.general")));
    area.appendChild(wrap);
    return true;
}
async function printCard() {
    readProfile();
    if (!(await buildCard())) { status("warning", t("warn.profile")); log("error", t("warn.profile")); return; }
    // the print style hides everything next to the card: the card must be a child of <body> (on the site the app sits inside <main>)
    if ($("hcPrintArea").parentNode !== document.body) document.body.appendChild($("hcPrintArea"));
    log("action", t("logPrint"));
    window.print();
}

/* ----- files ----- */
function stamp() { return H.isoDate(); }
// a reason why nothing was saved: shown in the Export window itself (the preview is behind it) and in the journal
function exportWarn(msg) {
    const el = $("exportMsg");
    if (el) { el.textContent = msg || ""; el.classList.toggle("d-none", !msg); }
    if (msg) { status("warning", msg); log("warn", msg); }
}
function exportProject() {
    saveFile(new Blob([JSON.stringify({ app: APP.name, version: APP.version, work: work }, null, 2)], { type: "application/json" }), "health-calculator-" + stamp() + ".json");
    log("action", t("logExport", { what: "JSON" }));
}
function exportDiary() {
    if (!work.diary.length) { exportWarn(t("hint.diaryEmpty")); return; }
    exportWarn("");
    saveFile(new Blob([H.diaryCsv(work.diary)], { type: "text/csv" }), "weight-diary-" + stamp() + ".csv");
    log("action", t("logExport", { what: "CSV" }));
}
function exportFoodLog() {
    if (!Object.keys(work.foodlog).length) { exportWarn(t("hint.logEmpty")); return; }
    exportWarn("");
    saveFile(new Blob([H.foodLogCsv(work.foodlog, work.custom)], { type: "text/csv" }), "food-log-" + stamp() + ".csv");
    log("action", t("logExport", { what: "CSV" }));
}
function exportChart() {
    if (!chart || $("chartWrap").classList.contains("d-none")) { exportWarn(t("warn.noChart")); return; }
    exportWarn("");
    // the chart as shown, sharp (at least twice the screen's pixels) and on the page's own background: its canvas is
    // see-through and its text has the theme's color (light in the dark theme), unreadable on a white page
    const was = chart.options.devicePixelRatio;
    chart.options.devicePixelRatio = Math.max(2, window.devicePixelRatio || 1);
    chart.resize();
    const src = $("chart"), c = document.createElement("canvas");
    c.width = src.width; c.height = src.height;
    const x = c.getContext("2d");
    x.fillStyle = getComputedStyle(document.body).getPropertyValue("--bs-body-bg").trim() || "#ffffff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0);
    chart.options.devicePixelRatio = was;
    chart.resize();
    c.toBlob(function (b) { if (b) saveFile(b, work.calc + "-chart-" + stamp() + ".png"); }, "image/png");
    log("action", t("logExport", { what: "PNG" }));
}
function resultText() {
    const box = $("result").cloneNode(true);
    box.querySelectorAll("button").forEach(function (b) { b.remove(); });
    return calcName(work.calc) + "\n" + box.innerText.replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
/* the result as it is read aloud: the calculator's name, the big number with its unit and what it means, the notes,
   each tile ("label: value"), list item and table row; not the colored scale (the number says it) nor the chart */
function resultBlocks() {
    const out = [{ text: calcName(work.calc), el: $("previewTitle") }];
    const line = function (el) {
        return Array.from(el.children).filter(function (c) { return !c.matches("button, .hc-dot"); })
            .map(function (c) { return c.innerText.trim(); }).filter(Boolean).join(", ");
    };
    function walk(el) {
        if (el.matches("button, input, select, textarea, canvas, svg, .hc-scale, .hc-ticks, .hc-chart")) return;
        if (el.querySelector("#heroValue, #heroBadge") && el.matches(".text-center")) {      // 24.2 kg/m². Normal weight. …
            const kids = Array.from(el.children), v = el.querySelector("#heroValue");
            let s = "";
            kids.forEach(function (k, i) {
                const tx = k.innerText.trim();
                if (!tx) return;
                if (v && i === 1 && kids[0] === v && !k.querySelector(".badge")) s += " " + tx;   // the unit after the number
                else s += (s ? ". " : "") + tx;
            });
            out.push({ text: s, el: el });
        } else if (el.matches(".row") && el.querySelector(".border.rounded")) {              // the tiles
            el.querySelectorAll(".border.rounded").forEach(function (c) {
                const p = Array.from(c.children).map(function (x) { return x.innerText.trim(); }).filter(Boolean);
                out.push({ text: p.length > 1 ? p[0] + ": " + p.slice(1).join(" ") : p.join(""), el: c });
            });
        } else if (el.matches(".list-group")) {
            el.querySelectorAll(".list-group-item").forEach(function (li) { out.push({ text: line(li), el: li }); });
        } else if (el.matches("table, .table-responsive") || (el.querySelector("table") && !el.querySelector(".list-group"))) {
            el.querySelectorAll("tr").forEach(function (tr) {
                out.push({ text: Array.from(tr.cells).map(function (c) { return c.innerText.trim(); }).filter(Boolean).join(", "), el: tr });
            });
        } else if (el.children.length && Array.from(el.children).some(function (c) { return c.matches("div, ul, ol, table, p"); })) {
            Array.from(el.children).forEach(walk);
        } else if (el.innerText.trim()) out.push({ text: el.innerText, el: el });
    }
    Array.from($("result").children).forEach(walk);
    return out;
}
async function copyResult() {
    try { await navigator.clipboard.writeText(resultText()); log("action", t("logCopied")); status("success", t("logCopied")); }
    catch (e) { log("error", String(e && e.message || e)); }
}
async function importFile(file) {
    try {
        const text = await file.text();
        if (/\.csv$/i.test(file.name) || /^date[,;]/i.test(text)) {
            const add = H.parseDiaryCsv(text);
            if (!add.length) throw new Error(t("warn.csv"));
            add.forEach(function (e) { work.diary = H.addDiaryEntry(work.diary, e); });
            work.calc = "diary";
            renderAll(); snapshot();
            log("action", t("logImportCsv", { n: add.length }));
            return;
        }
        const data = JSON.parse(text);
        applyWork(data.work || data, true);
        log("action", t("logImport", { name: file.name }));
    } catch (e) {
        status("danger", t("warn.import") + " " + (e && e.message || e));
        log("error", t("warn.import") + " " + (e && e.message || e));
    }
}
function getWork() { return { work: work }; }
async function restoreWork(saved) { if (saved && saved.work) { applyWork(saved.work); showFromOs(false); } }

/* ----- the profile from OpenLibs OS: when its settings are in this browser, an empty profile is
   filled in from the person's OS profile (their own data, entered once for every app); what they type here wins ----- */
function emptyProfile(p) { return !p.sex && !p.age && !p.height && !p.weight; }
function profileFromOs() {
    const op = osProfile();
    if (!op || !emptyProfile(work.profile)) return false;
    work.profile = H.normalizeProfile(op);
    return !emptyProfile(work.profile);
}
function showFromOs(on) { $("profileFromOs").classList.toggle("d-none", !on); }

/* ----- the card's text + font block ----- */
async function mountCardBlock() {
    block = await mountTextFont($("cardTextFont"), {
        data: H.textFontData,
        value: { text: work.card.title, family: work.card.family, bold: work.card.bold, italic: work.card.italic },
        hide: ["size", "underline", "letterSpacing", "lineHeight"],
        extra: $("cardExtra"),
        onInput: function (st) { work.card = Object.assign({}, work.card, { title: st.text, family: st.family, bold: st.bold, italic: st.italic }); scheduleSnapshot(); },
        onChange: function () { snapshot(); },
        onUpload: function (file, name) { log("action", t("logUploaded", { name: name })); }
    });
    const ta = block.root.querySelector(".tf-text");
    ta.rows = 1; ta.placeholder = t("ph.cardTitle");
}

/* ----- texts the page sets itself (App-Kit fills data-i18n / data-i18n-title / data-i18n-placeholder) ----- */
function renderAll() {
    writeProfile();
    $("cardAccent").value = work.card.accent;
    if (block) block.setState({ text: work.card.title, family: work.card.family, bold: work.card.bold, italic: work.card.italic });
    buildCalcList(); buildInputs(); renderResult(); setWaterTimer();
}
function ownTexts() {
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = t(el.getAttribute("data-i18n-ph")); });
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) { if (el.textContent.trim()) el.removeAttribute("aria-label"); else el.setAttribute("aria-label", t(el.getAttribute("data-i18n-title"))); });   // a name only for an icon button: visible text names the rest
    const ta = block && block.root.querySelector(".tf-text");
    if (ta) ta.placeholder = t("ph.cardTitle");
    if (app) { buildCalcList(); buildInputs(); renderResult(); }
}

/* ----- wiring ----- */
function wire() {
    $("calcSearch").addEventListener("input", buildCalcList);
    $("calcSearch").addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        const first = $("calcList").querySelector("[data-calc]"); if (first) { e.preventDefault(); selectCalc(first.dataset.calc); }
    });
    $("calcList").addEventListener("click", function (e) { const b = e.target.closest("[data-calc]"); if (b) selectCalc(b.dataset.calc); });
    ["sexMale", "sexFemale", "pAge", "pHeight", "pWeight"].forEach(function (id) {
        $(id).addEventListener("input", function () { readProfile(); showFromOs(false); renderResult(); scheduleSnapshot(); });
        $(id).addEventListener("change", function () { if (id.indexOf("sex") === 0 && work.calc === "fat") buildInputs(); renderResult(); });
    });
    ["unitsMetric", "unitsImperial"].forEach(function (id) {
        $(id).addEventListener("change", function () {
            work.units = $("unitsImperial").checked ? "imperial" : "metric";
            writeProfile(); buildInputs(); renderResult(); snapshot();
            log("action", t("logUnits", { u: t(work.units === "imperial" ? "units.imperial" : "units.metric") }));
        });
    });
    const box = $("inputsBody");
    box.addEventListener("input", function (e) {
        const el = e.target;
        if (el.dataset.input) { setValue(el.dataset.input, el.dataset.unit ? toMetric(el.dataset.unit, el.value) : el.value); commit(false); }
        else if (el.id === "logDate") { work.values.foodlog = { date: el.value }; renderResult(); }
    });
    box.addEventListener("change", function (e) {
        const el = e.target;
        if (el.dataset.input) { snapshot(); return; }
        if (el.id === "waterEvery") {
            work.waterEvery = +el.value; setWaterTimer(); snapshot();
            if (work.waterEvery && window.Notification && Notification.permission === "default") { try { Notification.requestPermission(); } catch (_) {} }
            log("action", work.waterEvery ? t("logWaterOn", { n: work.waterEvery }) : t("logWaterOff"));
        }
    });
    box.addEventListener("click", function (e) {
        if (e.target.closest("#foodAddBtn")) addFood();
        else if (e.target.closest("#diaryAddBtn")) addDiary();
    });
    box.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
        if (e.target.id === "foodGrams") { e.preventDefault(); addFood(); }
        else if (/^diary/.test(e.target.id)) { e.preventDefault(); addDiary(); }
    });
    $("cfAddBtn").addEventListener("click", addCustom);
    $("cardAccent").addEventListener("input", function () { work.card = Object.assign({}, work.card, { accent: this.value }); scheduleSnapshot(); });
    $("cardPrintBtn").addEventListener("click", printCard);
    $("exportSaveBtn").addEventListener("click", exportProject);
    $("printBtn").addEventListener("click", function () { Modal.getOrCreateInstance($("exportModal")).hide(); printCard(); });
    $("diaryCsvBtn").addEventListener("click", exportDiary);
    $("foodCsvBtn").addEventListener("click", exportFoodLog);
    $("chartPngBtn").addEventListener("click", exportChart);
    $("exportModal").addEventListener("show.bs.modal", function () { exportWarn(""); });
    $("copyBtn").addEventListener("click", copyResult);
    // "Read aloud": the result in the page's language (a browser that cannot speak keeps the button hidden)
    if (app.canRead && app.canRead()) {
        $("readBtn").classList.remove("d-none");
        reader = app.readAloud($("readBtn"), { blocks: resultBlocks, message: function (s) { if (s) status("warning", s); } });
    }
    $("importSaveBtn").addEventListener("click", function () { const f = $("importProject").files[0]; if (f) importFile(f); });
    window.addEventListener("afterprint", function () { $("hcPrintArea").innerHTML = ""; });
    // this page's own keys (undo / redo, Ctrl+J… come from App-Kit): Ctrl+P prints the card, Ctrl+S saves the work file
    document.addEventListener("keydown", function (e) {
        if (!(e.ctrlKey || e.metaKey)) return;
        const k = e.key.toLowerCase();
        if (k === "p") { e.preventDefault(); printCard(); }
        else if (k === "s") { e.preventDefault(); exportProject(); }
    });
}

let started = null;
function init(options) {
    if (started) return started;
    const o = options || {};
    started = (async function () {
        injectOwnCss();
        work = H.normalizeWork({});
        app = await createApp({
            slug: "health-calculator", name: APP.name, version: APP.version, base: new URL("./", import.meta.url), lang: o.lang || "en",
            template: o.template || new URL("./health-calculator_tpl.html", import.meta.url), mount: o.mount,
            state: { get: function () { return work; }, set: function (w) { applyWork(w); } },
            features: { project: false },                     // Export / Import are this page's own (JSON work, CSV diary)
            work: { get: getWork, restore: restoreWork },
            beforeUndo: function () { if (snapTimer) snapshot(); },
            ownKeys: ["KeyS"],
            onText: ownTexts
        });
        wire();
        autoEnhance({ colors: H.listNamedColors, texts: H.namedColorTexts });
        showFromOs(profileFromOs());
        renderAll();
        // the OS profile changed in another tab: a profile still taken from it follows
        onOsSettings(function () {
            if ($("profileFromOs").classList.contains("d-none") && !emptyProfile(work.profile)) return;
            work.profile = H.normalizeProfile({});
            showFromOs(profileFromOs()); writeProfile(); buildInputs(); renderResult(); changed();
        });
        await mountCardBlock();
        app.reset();
        return app;
    })();
    return started;
}

const HealthCalculatorUI = Object.assign({ init: init }, HealthCalc);
export default HealthCalculatorUI;
export { init };
export * from "./health-calculator.js";
