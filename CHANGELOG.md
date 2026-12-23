# Changelog

## 1.1.0

- The inputs have no default personal figures any more: they start empty, and a result without its figures says what to enter.
- The app in the package: its interface (`src/health-calculator_ui.js`, `import { init } from "@openlibsdev/health-calculator/ui"`), its HTML template (`src/health-calculator_tpl.html`), styles and texts in 29 languages, a demo page (`demo/index.html`) and types (`ui.d.ts`). `init({ template })` takes a template of your own. The app is built on [`@openlibsdev/app-kit`](https://github.com/OpenLibsDev/app-kit).
- Release notes: https://openlibs.dev/en/blog/library-updates-1-1-0/#health-calculator

## 1.0.1

- The result card title now uses font-forge's default family for the page's language (Zakon Text or DejaVu Sans) instead of a fixed font; requires @openlibsdev/font-forge 1.0.1.

## 1.0.0

First release as a separate package (ES module) on npm and GitHub.

Documentation: https://openlibs.dev/en/lib/health-calculator/
