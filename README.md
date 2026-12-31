# Health calculator

[![npm](https://img.shields.io/npm/v/@openlibsdev/health-calculator?label=npm&color=0d6efd)](https://www.npmjs.com/package/@openlibsdev/health-calculator) [![CI](https://github.com/OpenLibsDev/health-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/OpenLibsDev/health-calculator/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-198754)](https://github.com/OpenLibsDev/health-calculator/blob/main/LICENSE) [![Texts in 29 languages](https://img.shields.io/badge/texts-29_languages-6f42c1)](https://openlibs.dev/en/lib/health-calculator/)

**Health calculators: BMI, ideal weight, body fat, calories, heart rate zones, WHO child growth, pregnancy and others, plus a food log and a weight diary. Pure functions, no network.**

[Live app](https://openlibs.dev/en/app/health-calculator/) · [Documentation](https://openlibs.dev/en/lib/health-calculator/) · [Demo page](demo/index.html) · [npm](https://www.npmjs.com/package/@openlibsdev/health-calculator) · [All OpenLibs libraries](https://openlibs.dev/en/lib/)

<a href="https://openlibs.dev/en/app/health-calculator/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OpenLibsDev/health-calculator/main/.github/screenshots/dark.png">
    <img src="https://raw.githubusercontent.com/OpenLibsDev/health-calculator/main/.github/screenshots/light.png" alt="Health calculator: the app" width="880">
  </picture>
</a>

`@openlibsdev/health-calculator` is the code of the free [Health calculator](https://openlibs.dev/en/app/health-calculator/) app on OpenLibs, in two parts:

- **the library** — `import HealthCalculator from "@openlibsdev/health-calculator"`: an ES module with no interface and no texts, for your own UI;
- **the app** — `import { init } from "@openlibsdev/health-calculator/ui"`: the same app as on openlibs.dev, with its HTML template, styles, texts in 29 languages and a light and a dark theme, built on [App-Kit](https://github.com/OpenLibsDev/app-kit).

It runs in the browser: files are processed on the device and are not uploaded anywhere. Free, no sign-up.

**Documentation in 29 languages:** [العربية](https://openlibs.dev/ar/lib/health-calculator/) · [བོད་ཡིག](https://openlibs.dev/bo/lib/health-calculator/) · [Català](https://openlibs.dev/ca/lib/health-calculator/) · [Čeština](https://openlibs.dev/cs/lib/health-calculator/) · [Deutsch](https://openlibs.dev/de/lib/health-calculator/) · [English](https://openlibs.dev/en/lib/health-calculator/) · [Español](https://openlibs.dev/es/lib/health-calculator/) · [Euskara](https://openlibs.dev/eu/lib/health-calculator/) · [فارسی](https://openlibs.dev/fa/lib/health-calculator/) · [Français](https://openlibs.dev/fr/lib/health-calculator/) · [עברית](https://openlibs.dev/he/lib/health-calculator/) · [हिन्दी](https://openlibs.dev/hi/lib/health-calculator/) · [Hrvatski](https://openlibs.dev/hr/lib/health-calculator/) · [Magyar](https://openlibs.dev/hu/lib/health-calculator/) · [Bahasa Indonesia](https://openlibs.dev/id/lib/health-calculator/) · [Íslenska](https://openlibs.dev/is/lib/health-calculator/) · [Italiano](https://openlibs.dev/it/lib/health-calculator/) · [日本語](https://openlibs.dev/ja/lib/health-calculator/) · [한국어](https://openlibs.dev/ko/lib/health-calculator/) · [Polski](https://openlibs.dev/pl/lib/health-calculator/) · [Português](https://openlibs.dev/pt/lib/health-calculator/) · [Português (Brasil)](https://openlibs.dev/pt-BR/lib/health-calculator/) · [Română](https://openlibs.dev/ro/lib/health-calculator/) · [Русский](https://openlibs.dev/ru/lib/health-calculator/) · [Shqip](https://openlibs.dev/sq/lib/health-calculator/) · [Türkçe](https://openlibs.dev/tr/lib/health-calculator/) · [Українська](https://openlibs.dev/uk/lib/health-calculator/) · [简体中文](https://openlibs.dev/zh-Hans/lib/health-calculator/) · [繁體中文](https://openlibs.dev/zh-Hant/lib/health-calculator/)

## Install

```sh
npm install @openlibsdev/health-calculator
```

The app also needs `@openlibsdev/app-kit`, `bootstrap` and `chart.js`:

```sh
npm install @openlibsdev/app-kit bootstrap chart.js
```

Or install nothing: the import maps below load everything from jsDelivr.

## The library

```js
import HealthCalculator from "@openlibsdev/health-calculator";

const profile = { sex: "female", age: 34, height: 168, weight: 61 };   // cm, kg
const r = HealthCalculator.compute("bmi", profile, {});
console.log(r.hero.value.n);            // 21.6
console.log(HealthCalculator.bmrMifflin(profile));
```

Without a build step:

```html
<script type="module">
  import HealthCalculator from "https://cdn.jsdelivr.net/npm/@openlibsdev/health-calculator@1.1.1/+esm";
</script>
```

### Files loaded at run time

Some files are loaded only when they are needed (`@imagemagick/magick-wasm`, `@imagemagick/magick-wasm/magick.wasm`, `dejavu-fonts/`, `google-fonts/`, `imagetracerjs`, `jspdf`). The library finds them through the page's import map, so add these entries (or point them at your own copies):

```html
<script type="importmap">
{
  "imports": {
    "@imagemagick/magick-wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/index.js",
    "@imagemagick/magick-wasm/magick.wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/magick.wasm",
    "dejavu-fonts/": "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/",
    "google-fonts/": "https://fonts.googleapis.com/",
    "imagetracerjs": "https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/+esm",
    "jspdf": "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/+esm"
  }
}
</script>
```

### API

- `HealthCalculator.APP` — Name, version and release date of the library: {name, version, created}.
- `HealthCalculator.CALCS` — All calculators with their inputs.
- `HealthCalculator.COLOR` — Colors of the results: good, warning, bad and others.
- `HealthCalculator.FOODS` — Food table with nutrients per 100 g.
- `HealthCalculator.GROUPS` — Calculator groups.
- `HealthCalculator.MEALS` — Meals of the food log: breakfast, lunch, dinner, snack.
- `HealthCalculator.MET_LIST` — Activities with their MET value, for calorie burn.
- `HealthCalculator.UNITS` — Unit conversion: inches ↔ cm, pounds ↔ kg.
- `HealthCalculator.WHO_BMI` — WHO 2007 BMI-for-age reference (5–19 years): L, M, S for each month, by sex.
- `HealthCalculator.WORK_DEFAULTS` — Default state of the whole work: calculator, units, profile, inputs, food log, custom foods, weight diary.
- `HealthCalculator.addDays(d, n)` — A date plus a number of days.
- `HealthCalculator.addDiaryEntry(entries, entry)` — Adds a weight diary entry.
- `HealthCalculator.bmiOf(p)` — Body mass index.
- `HealthCalculator.bmrMifflin(p)` — Basal metabolic rate (Mifflin–St Jeor).
- `HealthCalculator.compute(id, profile, values)` — Runs a calculator by its id for a profile and inputs; returns the result to show: main value, badge, scale, notes, tiles, table, chart.
- `HealthCalculator.daysBetween(a, b)` — Number of days between two dates.
- `HealthCalculator.diaryCsv(entries)` — Weight diary as CSV.
- `HealthCalculator.diaryStats(entries, heightCm)` — Statistics of the weight diary.
- `HealthCalculator.findFood(id, custom)` — A food by id: a built-in one or one of the custom foods.
- `HealthCalculator.findNamedColor(text, lang)` — Finds a named color by its name in the given language ("dark blue" → #00008b).
- `HealthCalculator.foodLogCsv(log, custom)` — Food log as CSV: date, meal, food, grams, kcal, protein, fat, carbs.
- `HealthCalculator.healthCard(profile)` — Main figures of a profile for the printable health card, or null when the profile is incomplete.
- `HealthCalculator.inputDefaults(id)` — Default inputs of a calculator.
- `HealthCalculator.isoDate(d)` — A local date as "YYYY-MM-DD" (today when none is given).
- `HealthCalculator.itemsTotals(items, custom)` — Nutrient totals of a list of {food, grams}; unknown foods are skipped.
- `HealthCalculator.lbmBoer(p)` — Lean body mass (Boer).
- `HealthCalculator.listNamedColors(lang)` — Lists the named colors with their names in the given language.
- `HealthCalculator.lmsValue(L, M, S, z)` — Value for a z-score from WHO L, M, S parameters.
- `HealthCalculator.makeCustomFood(o)` — Makes a custom food from {name, k, p, f, c} per 100 g, or null when the data is wrong.
- `HealthCalculator.maxHrTanaka(age)` — Maximum heart rate (Tanaka).
- `HealthCalculator.mealTotals(items)` — Nutrient totals of a meal.
- `HealthCalculator.namedColorTexts(lang)` — Labels of the color field in the given language (the texts of the color picker), English for a missing language.
- `HealthCalculator.normCDF(z)` — Standard normal distribution: probability that a value is below z.
- `HealthCalculator.normalizeProfile(p)` — Checks a profile and fills in the missing fields.
- `HealthCalculator.normalizeWork(w)` — Checks a saved work (project or autosave) and fills in what is missing.
- `HealthCalculator.parseDate(s)` — "YYYY-MM-DD" → local date, or null.
- `HealthCalculator.parseDiaryCsv(text)` — Reads a weight diary from CSV.
- `HealthCalculator.round(n, d)` — Rounds a number to the given number of decimals (1 by default).
- `HealthCalculator.sortDiary(entries)` — Weight diary entries that are valid, sorted by date.
- `HealthCalculator.textFontData` — Data for a text and font block: the font list, loading a font style, adding a font file, the block's labels in a language and the default values.
- `HealthCalculator.whoLMS(sex, months)` — WHO growth reference parameters for a sex and age in months.
- `HealthCalculator.whoZ(x, L, M, S)` — Z-score by the LMS method.

The full reference, in 29 languages: https://openlibs.dev/en/lib/health-calculator/ · TypeScript types: `index.d.ts`.

## React, Vue and Svelte

Ready components, one file each: they draw when they mount, follow new props and clean up when they unmount.

- React 18 and 19: [`examples/react/BmiCard.jsx`](https://github.com/OpenLibsDev/health-calculator/blob/main/examples/react/BmiCard.jsx)
- Vue 3 (`<script setup>`): [`examples/vue/BmiCard.vue`](https://github.com/OpenLibsDev/health-calculator/blob/main/examples/vue/BmiCard.vue)
- Svelte 5 (runes): [`examples/svelte/BmiCard.svelte`](https://github.com/OpenLibsDev/health-calculator/blob/main/examples/svelte/BmiCard.svelte)

Install the library with npm, and give the page the import map of the files it loads at run time (above). With server rendering (Next.js, Nuxt, SvelteKit), show the component only in the browser. On the [documentation page](https://openlibs.dev/en/lib/health-calculator/#usage) each one opens as a ready Vite project on StackBlitz.

## The app

The whole app in a page of yours: Bootstrap 5.3 for the look, an import map for the modules, an element where the app goes.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Health calculator</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
  <script type="importmap">
  {
    "imports": {
      "@openlibsdev/health-calculator": "https://cdn.jsdelivr.net/npm/@openlibsdev/health-calculator@1.1.1/src/health-calculator.js",
      "@openlibsdev/health-calculator/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/health-calculator@1.1.1/src/health-calculator_ui.js",
      "@openlibsdev/health-calculator/": "https://cdn.jsdelivr.net/npm/@openlibsdev/health-calculator@1.1.1/",
      "@openlibsdev/image-forge": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/src/image-forge.js",
      "@openlibsdev/image-forge/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/src/image-forge_ui.js",
      "@openlibsdev/image-forge/": "https://cdn.jsdelivr.net/npm/@openlibsdev/image-forge@1.1.0/",
      "@openlibsdev/font-forge": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/src/font-forge.js",
      "@openlibsdev/font-forge/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/src/font-forge_ui.js",
      "@openlibsdev/font-forge/": "https://cdn.jsdelivr.net/npm/@openlibsdev/font-forge@1.1.0/",
      "@openlibsdev/app-kit": "https://cdn.jsdelivr.net/npm/@openlibsdev/app-kit@1.2.0/src/app-kit/app-kit.js",
      "@openlibsdev/app-kit/shared/": "https://cdn.jsdelivr.net/npm/@openlibsdev/app-kit@1.2.0/src/shared/",
      "@openlibsdev/text-to-speech": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.1/src/text-to-speech.js",
      "@openlibsdev/text-to-speech/ui": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.1/src/text-to-speech_ui.js",
      "@openlibsdev/text-to-speech/": "https://cdn.jsdelivr.net/npm/@openlibsdev/text-to-speech@1.0.1/",
      "@imagemagick/magick-wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/index.js",
      "@imagemagick/magick-wasm/magick.wasm": "https://cdn.jsdelivr.net/npm/@imagemagick/magick-wasm@0.0.35/dist/magick.wasm",
      "@popperjs/core": "https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/+esm",
      "@simonwep/pickr": "https://cdn.jsdelivr.net/npm/@simonwep/pickr@1.10.2/dist/pickr.min.mjs",
      "@simonwep/pickr/dist/themes/classic.min.css": "https://cdn.jsdelivr.net/npm/@simonwep/pickr@1.10.2/dist/themes/classic.min.css",
      "bootstrap": "https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.esm.min.js",
      "chart.js": "https://esm.sh/chart.js@4.4.1",
      "chart.js/auto": "https://esm.sh/chart.js@4.4.1/auto",
      "dejavu-fonts/": "https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/",
      "google-fonts/": "https://fonts.googleapis.com/",
      "harfbuzzjs": "https://cdn.jsdelivr.net/npm/harfbuzzjs@1.6.4/dist/index.mjs",
      "imagetracerjs": "https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/+esm",
      "jspdf": "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/+esm"
    }
  }
  </script>
</head>
<body>
  <main class="container py-3">
    <div data-ol-mount></div>
  </main>
  <script type="module">
    import { init } from "@openlibsdev/health-calculator/ui";
    const app = await init({ lang: "en" });
  </script>
</body>
</html>
```

`init(options)` builds the app and resolves with it (`App` in `ui.d.ts`):

- `lang` — the language of its texts, one of the 29 below; `"en"` by default;
- `mount` — where it goes: an element or a CSS selector; by default the element with `data-ol-mount`, else the end of `<body>`;
- `template` — the address of your own template (see below).

The running app: `app.setLang("de")`, `app.log("ok", "Done")`, `app.project()` (the project as an object), `app.exportProject()`, `app.openProject(data)`, `app.t(key)` …

### Language and theme

The texts come in 29 languages: `ar`, `bo`, `ca`, `cs`, `de`, `en`, `es`, `eu`, `fa`, `fr`, `he`, `hi`, `hr`, `hu`, `id`, `is`, `it`, `ja`, `ko`, `pl`, `pt`, `pt-BR`, `ro`, `ru`, `sq`, `tr`, `uk`, `zh-Hans`, `zh-Hant`. Switch without a reload with `app.setLang(code)` or with the event the OpenLibs apps listen to:

```js
document.dispatchEvent(new CustomEvent("app:lang", { detail: { code: "de" } }));
```

The app sets `<html lang dir>`: Arabic, Hebrew and Persian go right to left.

The light or dark look is Bootstrap's `data-bs-theme` on `<html>`. After you switch it, tell the app, so that what it draws itself (canvases, previews) follows:

```js
document.documentElement.setAttribute("data-bs-theme", "dark");
document.dispatchEvent(new CustomEvent("app:theme", { detail: { mode: "dark", dark: true } }));
```

### The template

The app's markup is `src/health-calculator_tpl.html`: blocks (`<template data-block="name">`) that go into App-Kit's frame — the title bar, the toolbar, the "Settings" and "Result" cards, the windows. Its texts are keys (`data-i18n="key"`), filled from `src/locales/<lang>.json`.

- **One block of your own**: put `<template data-block="name">…</template>` into your page; the app takes it instead of its own.
- **A template of your own**: copy `src/health-calculator_tpl.html`, change it, and pass its address: `init({ template: "/my/health-calculator_tpl.html" })`.
- **Only some blocks**: a template that builds on this one gives only the blocks it changes: `<template data-extends="@openlibsdev/health-calculator/src/health-calculator_tpl.html"></template>` and then its blocks (the address is found through the import map).

Keep the `id` and `data-*` attributes the code uses; the classes and the layout are yours. The common styles are `src/shared/layout.css` of App-Kit (linked by the app when the page does not), its own are in `src/health-calculator.css`.

### Working offline

The toolbar gets an **Offline** button: it keeps the app and everything it needs on the device, so the app opens and works without the network. It needs one file on your site, App-Kit's service worker: copy `src/app-kit/offline-worker.js` of `@openlibsdev/app-kit` next to your page as `sw.js` and register it there:

```html
<script>
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
</script>
```

Without it there is no button, so a page never shows one that cannot work. The worker serves only the files the button kept (your site's files from the network first, so an update is never mixed with old code; the kept copy only without the network); every other request of your site goes to the network as before. The button's texts come in the 29 languages.

### Demo

`demo/index.html` is a page with the app, a light / dark switch and a language menu. Serve the package folder and open it:

```sh
npx serve .
# then http://localhost:3000/demo/
```

It loads the package's own files from `../src/` and the rest from jsDelivr. Its `sw.js` is App-Kit's worker: the Offline button works there too.

## Dependencies

| Package | Version | License |
|---|---|---|
| [@imagemagick/magick-wasm](https://github.com/dlemstra/magick-wasm) | 0.0.35 | Apache-2.0 |
| [@popperjs/core](https://github.com/floating-ui/floating-ui) | 2.11.8 | MIT |
| [@simonwep/pickr](https://github.com/simonwep/pickr#readme) | 1.10.2 | MIT |
| [bootstrap](https://getbootstrap.com/) | 5.3.9 | MIT |
| [bootstrap-icons](https://icons.getbootstrap.com/) | 1.11.3 | MIT |
| [chart.js](https://www.chartjs.org) | 4.4.1 | MIT |
| [dejavu-fonts-ttf](https://dejavu-fonts.github.io/) | 2.37.3 | Bitstream-Vera |
| [Google Fonts](https://fonts.google.com/) |  | OFL-1.1 (each font its own) |
| [harfbuzzjs](https://harfbuzz.github.io/harfbuzzjs) | 1.6.4 | MIT |
| [imagetracerjs](https://github.com/jankovicsandras/imagetracerjs#readme) | 1.2.6 | Unlicense |
| [jspdf](https://github.com/parallax/jsPDF) | 4.2.1 | MIT |

Each is loaded from its own address (jsDelivr, esm.sh, unpkg or the import map you give); this package holds none of their files.

## Contributing

Bug reports, ideas and better translations are welcome: see [CONTRIBUTING.md](https://github.com/OpenLibsDev/health-calculator/blob/main/CONTRIBUTING.md). A security problem: please report it privately, as [SECURITY.md](https://github.com/OpenLibsDev/health-calculator/blob/main/SECURITY.md) says.

## License

MIT © 2026 OpenLibs team · [openlibs.dev](https://openlibs.dev)
