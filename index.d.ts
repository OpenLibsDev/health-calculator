// Type definitions for @openlibsdev/health-calculator 1.1.1: the library (src/health-calculator.js).
// Made from the library's own exports. Documentation: https://openlibs.dev/en/lib/health-calculator/

/** Health calculators: BMI, ideal weight, body fat, calories, heart rate zones, WHO child growth, pregnancy and others, plus a food log and a weight diary. Pure functions, no network. */
declare const HealthCalculator: {
  /** Name, version and release date of the library: {name, version, created}. */
  readonly APP: { readonly name: string; readonly version: string; readonly created?: string; readonly [key: string]: any };
  /** All calculators with their inputs. */
  readonly CALCS: Record<string, any>;
  /** Colors of the results: good, warning, bad and others. */
  readonly COLOR: Record<string, any>;
  /** Food table with nutrients per 100 g. */
  readonly FOODS: readonly any[];
  /** Calculator groups. */
  readonly GROUPS: readonly any[];
  /** Meals of the food log: breakfast, lunch, dinner, snack. */
  readonly MEALS: readonly any[];
  /** Activities with their MET value, for calorie burn. */
  readonly MET_LIST: readonly any[];
  /** Unit conversion: inches ↔ cm, pounds ↔ kg. */
  readonly UNITS: Record<string, any>;
  /** WHO 2007 BMI-for-age reference (5–19 years): L, M, S for each month, by sex. */
  readonly WHO_BMI: Record<string, any>;
  /** Default state of the whole work: calculator, units, profile, inputs, food log, custom foods, weight diary. */
  readonly WORK_DEFAULTS: Record<string, any>;
  /** A date plus a number of days. */
  readonly addDays: (d?: any, n?: any) => any;
  /** Adds a weight diary entry. */
  readonly addDiaryEntry: (entries?: any, entry?: any) => any;
  /** Body mass index. */
  readonly bmiOf: (p?: any) => any;
  /** Basal metabolic rate (Mifflin–St Jeor). */
  readonly bmrMifflin: (p?: any) => any;
  /** Runs a calculator by its id for a profile and inputs; returns the result to show: main value, badge, scale, notes, tiles, table, chart. */
  readonly compute: (id?: any, profile?: any, values?: any) => any;
  /** Number of days between two dates. */
  readonly daysBetween: (a?: any, b?: any) => any;
  /** Weight diary as CSV. */
  readonly diaryCsv: (entries?: any) => any;
  /** Statistics of the weight diary. */
  readonly diaryStats: (entries?: any, heightCm?: any) => any;
  /** A food by id: a built-in one or one of the custom foods. */
  readonly findFood: (id?: any, custom?: any) => any;
  /** Finds a named color by its name in the given language ("dark blue" → #00008b). */
  readonly findNamedColor: (text?: any, lang?: any) => Promise<any>;
  /** Food log as CSV: date, meal, food, grams, kcal, protein, fat, carbs. */
  readonly foodLogCsv: (log?: any, custom?: any) => any;
  /** Main figures of a profile for the printable health card, or null when the profile is incomplete. */
  readonly healthCard: (profile?: any) => any;
  /** Default inputs of a calculator. */
  readonly inputDefaults: (id?: any) => any;
  /** A local date as "YYYY-MM-DD" (today when none is given). */
  readonly isoDate: (d?: any) => any;
  /** Nutrient totals of a list of {food, grams}; unknown foods are skipped. */
  readonly itemsTotals: (items?: any, custom?: any) => any;
  /** Lean body mass (Boer). */
  readonly lbmBoer: (p?: any) => any;
  /** Lists the named colors with their names in the given language. */
  readonly listNamedColors: (lang?: any) => Promise<any>;
  /** Value for a z-score from WHO L, M, S parameters. */
  readonly lmsValue: (L?: any, M?: any, S?: any, z?: any) => any;
  /** Makes a custom food from {name, k, p, f, c} per 100 g, or null when the data is wrong. */
  readonly makeCustomFood: (o?: any) => any;
  /** Maximum heart rate (Tanaka). */
  readonly maxHrTanaka: (age?: any) => any;
  /** Nutrient totals of a meal. */
  readonly mealTotals: (items?: any) => any;
  /** Labels of the color field in the given language (the texts of the color picker), English for a missing language. */
  readonly namedColorTexts: (lang?: any) => Promise<any>;
  /** Standard normal distribution: probability that a value is below z. */
  readonly normCDF: (z?: any) => any;
  /** Checks a profile and fills in the missing fields. */
  readonly normalizeProfile: (p?: any) => any;
  /** Checks a saved work (project or autosave) and fills in what is missing. */
  readonly normalizeWork: (w?: any) => any;
  /** "YYYY-MM-DD" → local date, or null. */
  readonly parseDate: (s?: any) => any;
  /** Reads a weight diary from CSV. */
  readonly parseDiaryCsv: (text?: any) => any;
  /** Rounds a number to the given number of decimals (1 by default). */
  readonly round: (n?: any, d?: any) => any;
  /** Weight diary entries that are valid, sorted by date. */
  readonly sortDiary: (entries?: any) => any;
  /** Data for a text and font block: the font list, loading a font style, adding a font file, the block's labels in a language and the default values. */
  readonly textFontData: Record<string, any>;
  /** WHO growth reference parameters for a sex and age in months. */
  readonly whoLMS: (sex?: any, months?: any) => any;
  /** Z-score by the LMS method. */
  readonly whoZ: (x?: any, L?: any, M?: any, S?: any) => any;
};
export default HealthCalculator;

export declare const APP: typeof HealthCalculator["APP"];
export declare const CALCS: typeof HealthCalculator["CALCS"];
export declare const COLOR: typeof HealthCalculator["COLOR"];
export declare const FOODS: typeof HealthCalculator["FOODS"];
export declare const GROUPS: typeof HealthCalculator["GROUPS"];
export declare const MEALS: typeof HealthCalculator["MEALS"];
export declare const MET_LIST: typeof HealthCalculator["MET_LIST"];
export declare const UNITS: typeof HealthCalculator["UNITS"];
export declare const WHO_BMI: typeof HealthCalculator["WHO_BMI"];
export declare const WORK_DEFAULTS: typeof HealthCalculator["WORK_DEFAULTS"];
export declare const addDays: typeof HealthCalculator["addDays"];
export declare const addDiaryEntry: typeof HealthCalculator["addDiaryEntry"];
export declare const bmiOf: typeof HealthCalculator["bmiOf"];
export declare const bmrMifflin: typeof HealthCalculator["bmrMifflin"];
export declare const compute: typeof HealthCalculator["compute"];
export declare const daysBetween: typeof HealthCalculator["daysBetween"];
export declare const diaryCsv: typeof HealthCalculator["diaryCsv"];
export declare const diaryStats: typeof HealthCalculator["diaryStats"];
export declare const findFood: typeof HealthCalculator["findFood"];
export declare const findNamedColor: typeof HealthCalculator["findNamedColor"];
export declare const foodLogCsv: typeof HealthCalculator["foodLogCsv"];
export declare const healthCard: typeof HealthCalculator["healthCard"];
export declare const inputDefaults: typeof HealthCalculator["inputDefaults"];
export declare const isoDate: typeof HealthCalculator["isoDate"];
export declare const itemsTotals: typeof HealthCalculator["itemsTotals"];
export declare const lbmBoer: typeof HealthCalculator["lbmBoer"];
export declare const listNamedColors: typeof HealthCalculator["listNamedColors"];
export declare const lmsValue: typeof HealthCalculator["lmsValue"];
export declare const makeCustomFood: typeof HealthCalculator["makeCustomFood"];
export declare const maxHrTanaka: typeof HealthCalculator["maxHrTanaka"];
export declare const mealTotals: typeof HealthCalculator["mealTotals"];
export declare const namedColorTexts: typeof HealthCalculator["namedColorTexts"];
export declare const normCDF: typeof HealthCalculator["normCDF"];
export declare const normalizeProfile: typeof HealthCalculator["normalizeProfile"];
export declare const normalizeWork: typeof HealthCalculator["normalizeWork"];
export declare const parseDate: typeof HealthCalculator["parseDate"];
export declare const parseDiaryCsv: typeof HealthCalculator["parseDiaryCsv"];
export declare const round: typeof HealthCalculator["round"];
export declare const sortDiary: typeof HealthCalculator["sortDiary"];
export declare const textFontData: typeof HealthCalculator["textFontData"];
export declare const whoLMS: typeof HealthCalculator["whoLMS"];
export declare const whoZ: typeof HealthCalculator["whoZ"];
