/*!
 * health-calculator — a standalone ES module with 29 health and fitness
 * calculators: body composition, nutrition, fitness and cardio, health
 * markers, children (WHO 2007 BMI-for-age), women's health and diaries.
 * Logic only: no page wiring, no storage, no external URLs, English only.
 * Every text a result needs is a locale KEY (the page translates it); every
 * number is metric (cm, kg) — the page converts units for display.
 *
 *   import HealthCalc from "@openlibsdev/health-calculator";
 *   const profile = { sex: "female", age: 34, height: 168, weight: 61 };   // cm, kg
 *   const r = HealthCalc.compute("bmi", profile, {});
 *   // r = { hero: { value: { n: 21.6, d: 1 }, unit: "unit.kgm2", color }, badge: { key, color },
 *   //       scale: { segments, pos, ticks: [[percent, label]] }, note: { key, params }, tiles: [...], table: {...}, chart: {...} }
 *
 * A result value is one of: { n, d } a number with d decimals, { kg } a mass,
 * { cm } a length, { date } a Date, { key, params } a text, or a plain string.
 * CALCS lists every calculator with its group, icon and input fields;
 * compute() returns { warn: key } when the inputs do not allow a result.
 *
 * Sources: WHO (BMI, waist-hip), WHO 2007 growth reference 5–19 years (LMS,
 * monthly, with the WHO restricted z method beyond ±3 SD), ACC/AHA 2017 blood
 * pressure, ADA / ADAG (HbA1c), Mifflin–St Jeor, Harris–Benedict (revised),
 * Katch–McArdle, Cunningham, Boer (LBM), US Navy and Deurenberg (body fat),
 * Devine / Robinson / Miller / Hamwi, Mosteller / DuBois, Tanaka, Karvonen,
 * Uth (VO2max), Epley / Brzycki, Widmark, Naegele. Estimates only.
 *
 * Bare imports (resolved by the page's import map): "image-forge" (named
 * colors for the color fields), "font-forge" (the site's text + font block,
 * used for the title of the printed health card).
 *
 * License: MIT.
 *
 * Live demo:     https://openlibs.dev/en/app/health-calculator/
 * Documentation: https://openlibs.dev/en/lib/health-calculator/
 * Source:        https://github.com/OpenLibsDev/health-calculator
 */
import { listNamedColors, namedColorTexts, findNamedColor } from "@openlibsdev/image-forge";
import { textFontData } from "@openlibsdev/font-forge";

const APP = { name: "Health-Calculator", version: "1.1.0", created: "2026-11-13" };
const COLOR = { blue: "#3b82f6", cyan: "#22d3ee", good: "#10b981", green: "#22c55e", warn: "#f59e0b", orange: "#f97316", bad: "#ef4444", dark: "#b91c1c", teal: "#0d9488", indigo: "#2563eb" };
const DAY = 86400000;

/* ----- units ----- */
const UNITS = {
    inToCm: function (i) { return i * 2.54; }, cmToIn: function (c) { return c / 2.54; },
    lbToKg: function (l) { return l / 2.2046226218; }, kgToLb: function (k) { return k * 2.2046226218; }
};
function round(n, d) { const k = Math.pow(10, d == null ? 1 : d); return Math.round(n * k) / k; }
const num = function (n, d) { return { n: n, d: d == null ? 1 : d }; };
const txt = function (key, params) { return { key: key, params: params }; };

/* ----- local dates (never UTC: a meal logged after midnight belongs to the new day) ----- */
function isoDate(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function parseDate(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function addDays(d, n) { const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return r; }
function daysBetween(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY); }

/* ----- statistics ----- */
function erf(x) {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
}
function normCDF(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

/* ----- WHO 2007 BMI-for-age, 5–19 years: L, M, S for each month 61..228 ----- */
const WHO_BMI = {"male":[[-0.7387,15.2641,0.0839],[-0.7621,15.2616,0.08414],[-0.7856,15.2604,0.08439],[-0.8089,15.2605,0.08464],[-0.8322,15.2619,0.0849],[-0.8554,15.2645,0.08516],[-0.8785,15.2684,0.08543],[-0.9015,15.2737,0.0857],[-0.9243,15.2801,0.08597],[-0.9471,15.2877,0.08625],[-0.9697,15.2965,0.08653],[-0.9921,15.3062,0.08682],[-1.0144,15.3169,0.08711],[-1.0365,15.3285,0.08741],[-1.0584,15.3408,0.08771],[-1.0801,15.354,0.08802],[-1.1017,15.3679,0.08833],[-1.123,15.3825,0.08865],[-1.1441,15.3978,0.08898],[-1.1649,15.4137,0.08931],[-1.1856,15.4302,0.08964],[-1.206,15.4473,0.08998],[-1.2261,15.465,0.09033],[-1.246,15.4832,0.09068],[-1.2656,15.5019,0.09103],[-1.2849,15.521,0.09139],[-1.304,15.5407,0.09176],[-1.3228,15.5608,0.09213],[-1.3414,15.5814,0.09251],[-1.3596,15.6023,0.09289],[-1.3776,15.6237,0.09327],[-1.3953,15.6455,0.09366],[-1.4126,15.6677,0.09406],[-1.4297,15.6903,0.09445],[-1.4464,15.7133,0.09486],[-1.4629,15.7368,0.09526],[-1.479,15.7606,0.09567],[-1.4947,15.7848,0.09609],[-1.5101,15.8094,0.09651],[-1.5252,15.8344,0.09693],[-1.5399,15.8597,0.09735],[-1.5542,15.8855,0.09778],[-1.5681,15.9116,0.09821],[-1.5817,15.9381,0.09864],[-1.5948,15.9651,0.09907],[-1.6076,15.9925,0.09951],[-1.6199,16.0205,0.09994],[-1.6318,16.049,0.10038],[-1.6433,16.0781,0.10082],[-1.6544,16.1078,0.10126],[-1.6651,16.1381,0.1017],[-1.6753,16.1692,0.10214],[-1.6851,16.2009,0.10259],[-1.6944,16.2333,0.10303],[-1.7032,16.2665,0.10347],[-1.7116,16.3004,0.10391],[-1.7196,16.3351,0.10435],[-1.7271,16.3704,0.10478],[-1.7341,16.4065,0.10522],[-1.7407,16.4433,0.10566],[-1.7468,16.4807,0.10609],[-1.7525,16.5189,0.10652],[-1.7578,16.5578,0.10695],[-1.7626,16.5974,0.10738],[-1.767,16.6376,0.1078],[-1.771,16.6786,0.10823],[-1.7745,16.7203,0.10865],[-1.7777,16.7628,0.10906],[-1.7804,16.8059,0.10948],[-1.7828,16.8497,0.10989],[-1.7847,16.8941,0.1103],[-1.7862,16.9392,0.1107],[-1.7873,16.985,0.1111],[-1.7881,17.0314,0.1115],[-1.7884,17.0784,0.11189],[-1.7884,17.1262,0.11228],[-1.788,17.1746,0.11266],[-1.7873,17.2236,0.11304],[-1.7861,17.2734,0.11342],[-1.7846,17.324,0.11379],[-1.7828,17.3752,0.11415],[-1.7806,17.4272,0.11451],[-1.778,17.4799,0.11487],[-1.7751,17.5334,0.11522],[-1.7719,17.5877,0.11556],[-1.7684,17.6427,0.1159],[-1.7645,17.6985,0.11623],[-1.7604,17.7551,0.11656],[-1.7559,17.8124,0.11688],[-1.7511,17.8704,0.1172],[-1.7461,17.9292,0.11751],[-1.7408,17.9887,0.11781],[-1.7352,18.0488,0.11811],[-1.7293,18.1096,0.11841],[-1.7232,18.171,0.11869],[-1.7168,18.233,0.11898],[-1.7102,18.2955,0.11925],[-1.7033,18.3586,0.11952],[-1.6962,18.4221,0.11979],[-1.6888,18.486,0.12005],[-1.6811,18.5502,0.1203],[-1.6732,18.6148,0.12055],[-1.6651,18.6795,0.12079],[-1.6568,18.7445,0.12102],[-1.6482,18.8095,0.12125],[-1.6394,18.8746,0.12148],[-1.6304,18.9398,0.1217],[-1.6211,19.005,0.12191],[-1.6116,19.0701,0.12212],[-1.602,19.1351,0.12233],[-1.5921,19.2,0.12253],[-1.5821,19.2648,0.12272],[-1.5719,19.3294,0.12291],[-1.5615,19.3937,0.1231],[-1.551,19.4578,0.12328],[-1.5403,19.5217,0.12346],[-1.5294,19.5853,0.12363],[-1.5185,19.6486,0.1238],[-1.5074,19.7117,0.12396],[-1.4961,19.7744,0.12412],[-1.4848,19.8367,0.12428],[-1.4733,19.8987,0.12443],[-1.4617,19.9603,0.12458],[-1.45,20.0215,0.12473],[-1.4382,20.0823,0.12487],[-1.4263,20.1427,0.12501],[-1.4143,20.2026,0.12514],[-1.4022,20.2621,0.12528],[-1.39,20.3211,0.12541],[-1.3777,20.3796,0.12554],[-1.3653,20.4376,0.12567],[-1.3529,20.4951,0.12579],[-1.3403,20.5521,0.12591],[-1.3277,20.6085,0.12603],[-1.3149,20.6644,0.12615],[-1.3021,20.7197,0.12627],[-1.2892,20.7745,0.12638],[-1.2762,20.8287,0.1265],[-1.2631,20.8824,0.12661],[-1.2499,20.9355,0.12672],[-1.2366,20.9881,0.12683],[-1.2233,21.04,0.12694],[-1.2098,21.0914,0.12704],[-1.1962,21.1423,0.12715],[-1.1826,21.1925,0.12726],[-1.1688,21.2423,0.12736],[-1.155,21.2914,0.12746],[-1.141,21.34,0.12756],[-1.127,21.388,0.12767],[-1.1129,21.4354,0.12777],[-1.0986,21.4822,0.12787],[-1.0843,21.5285,0.12797],[-1.0699,21.5742,0.12807],[-1.0553,21.6193,0.12816],[-1.0407,21.6638,0.12826],[-1.026,21.7077,0.12836],[-1.0112,21.751,0.12845],[-0.9962,21.7937,0.12855],[-0.9812,21.8358,0.12864],[-0.9661,21.8773,0.12874],[-0.9509,21.9182,0.12883],[-0.9356,21.9585,0.12893],[-0.9202,21.9982,0.12902],[-0.9048,22.0374,0.12911],[-0.8892,22.076,0.1292],[-0.8735,22.114,0.1293],[-0.8578,22.1514,0.12939],[-0.8419,22.1883,0.12948]],"female":[[-0.8886,15.2441,0.09692],[-0.9068,15.2434,0.09738],[-0.9248,15.2433,0.09783],[-0.9427,15.2438,0.09829],[-0.9605,15.2448,0.09875],[-0.978,15.2464,0.0992],[-0.9954,15.2487,0.09966],[-1.0126,15.2516,0.10012],[-1.0296,15.2551,0.10058],[-1.0464,15.2592,0.10104],[-1.063,15.2641,0.10149],[-1.0794,15.2697,0.10195],[-1.0956,15.276,0.10241],[-1.1115,15.2831,0.10287],[-1.1272,15.2911,0.10333],[-1.1427,15.2998,0.10379],[-1.1579,15.3095,0.10425],[-1.1728,15.32,0.10471],[-1.1875,15.3314,0.10517],[-1.2019,15.3439,0.10562],[-1.216,15.3572,0.10608],[-1.2298,15.3717,0.10654],[-1.2433,15.3871,0.107],[-1.2565,15.4036,0.10746],[-1.2693,15.4211,0.10792],[-1.2819,15.4397,0.10837],[-1.2941,15.4593,0.10883],[-1.306,15.4798,0.10929],[-1.3175,15.5014,0.10974],[-1.3287,15.524,0.1102],[-1.3395,15.5476,0.11065],[-1.3499,15.5723,0.1111],[-1.36,15.5979,0.11156],[-1.3697,15.6246,0.11201],[-1.379,15.6523,0.11246],[-1.388,15.681,0.11291],[-1.3966,15.7107,0.11335],[-1.4047,15.7415,0.1138],[-1.4125,15.7732,0.11424],[-1.4199,15.8058,0.11469],[-1.427,15.8394,0.11513],[-1.4336,15.8738,0.11557],[-1.4398,15.909,0.11601],[-1.4456,15.9451,0.11644],[-1.4511,15.9818,0.11688],[-1.4561,16.0194,0.11731],[-1.4607,16.0575,0.11774],[-1.465,16.0964,0.11816],[-1.4688,16.1358,0.11859],[-1.4723,16.1759,0.11901],[-1.4753,16.2166,0.11943],[-1.478,16.258,0.11985],[-1.4803,16.2999,0.12026],[-1.4823,16.3425,0.12067],[-1.4838,16.3858,0.12108],[-1.485,16.4298,0.12148],[-1.4859,16.4746,0.12188],[-1.4864,16.52,0.12228],[-1.4866,16.5663,0.12268],[-1.4864,16.6133,0.12307],[-1.4859,16.6612,0.12346],[-1.4851,16.71,0.12384],[-1.4839,16.7595,0.12422],[-1.4825,16.81,0.1246],[-1.4807,16.8614,0.12497],[-1.4787,16.9136,0.12534],[-1.4763,16.9667,0.12571],[-1.4737,17.0208,0.12607],[-1.4708,17.0757,0.12643],[-1.4677,17.1316,0.12678],[-1.4642,17.1883,0.12713],[-1.4606,17.2459,0.12748],[-1.4567,17.3044,0.12782],[-1.4526,17.3637,0.12816],[-1.4482,17.4238,0.12849],[-1.4436,17.4847,0.12882],[-1.4389,17.5464,0.12914],[-1.4339,17.6088,0.12946],[-1.4288,17.6719,0.12978],[-1.4235,17.7357,0.13009],[-1.418,17.8001,0.1304],[-1.4123,17.8651,0.1307],[-1.4065,17.9306,0.13099],[-1.4006,17.9966,0.13129],[-1.3945,18.063,0.13158],[-1.3883,18.1297,0.13186],[-1.3819,18.1967,0.13214],[-1.3755,18.2639,0.13241],[-1.3689,18.3312,0.13268],[-1.3621,18.3986,0.13295],[-1.3553,18.466,0.13321],[-1.3483,18.5333,0.13347],[-1.3413,18.6006,0.13372],[-1.3341,18.6677,0.13397],[-1.3269,18.7346,0.13421],[-1.3195,18.8012,0.13445],[-1.3121,18.8675,0.13469],[-1.3046,18.9335,0.13492],[-1.297,18.9991,0.13514],[-1.2894,19.0642,0.13537],[-1.2816,19.1289,0.13559],[-1.2739,19.1931,0.1358],[-1.2661,19.2567,0.13601],[-1.2583,19.3197,0.13622],[-1.2504,19.382,0.13642],[-1.2425,19.4437,0.13662],[-1.2345,19.5045,0.13681],[-1.2266,19.5647,0.137],[-1.2186,19.624,0.13719],[-1.2107,19.6824,0.13738],[-1.2027,19.74,0.13756],[-1.1947,19.7966,0.13774],[-1.1867,19.8523,0.13791],[-1.1788,19.907,0.13808],[-1.1708,19.9607,0.13825],[-1.1629,20.0133,0.13841],[-1.1549,20.0648,0.13858],[-1.147,20.1152,0.13873],[-1.139,20.1644,0.13889],[-1.1311,20.2125,0.13904],[-1.1232,20.2595,0.1392],[-1.1153,20.3053,0.13934],[-1.1074,20.3499,0.13949],[-1.0996,20.3934,0.13963],[-1.0917,20.4357,0.13977],[-1.0838,20.4769,0.13991],[-1.076,20.517,0.14005],[-1.0681,20.556,0.14018],[-1.0603,20.5938,0.14031],[-1.0525,20.6306,0.14044],[-1.0447,20.6663,0.14057],[-1.0368,20.7008,0.1407],[-1.029,20.7344,0.14082],[-1.0212,20.7668,0.14094],[-1.0134,20.7982,0.14106],[-1.0055,20.8286,0.14118],[-0.9977,20.858,0.1413],[-0.9898,20.8863,0.14142],[-0.9819,20.9137,0.14153],[-0.974,20.9401,0.14164],[-0.9661,20.9656,0.14176],[-0.9582,20.9901,0.14187],[-0.9503,21.0138,0.14198],[-0.9423,21.0367,0.14208],[-0.9344,21.0587,0.14219],[-0.9264,21.0801,0.1423],[-0.9184,21.1007,0.1424],[-0.9104,21.1206,0.1425],[-0.9024,21.1399,0.14261],[-0.8944,21.1586,0.14271],[-0.8863,21.1768,0.14281],[-0.8783,21.1944,0.14291],[-0.8703,21.2116,0.14301],[-0.8623,21.2282,0.14311],[-0.8542,21.2444,0.1432],[-0.8462,21.2603,0.1433],[-0.8382,21.2757,0.1434],[-0.8301,21.2908,0.14349],[-0.8221,21.3055,0.14359],[-0.814,21.32,0.14368],[-0.806,21.3341,0.14377],[-0.798,21.348,0.14386],[-0.7899,21.3617,0.14396],[-0.7819,21.3752,0.14405],[-0.7738,21.3884,0.14414],[-0.7658,21.4014,0.14423],[-0.7577,21.4143,0.14432],[-0.7496,21.4269,0.14441]]};
function whoLMS(sex, months) {
    const t = WHO_BMI[sex === "female" ? "female" : "male"];
    const m = Math.max(61, Math.min(228, months));
    const lo = Math.floor(m), hi = Math.min(228, lo + 1), f = m - lo, a = t[lo - 61], b = t[hi - 61];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function lmsValue(L, M, S, z) { return M * Math.pow(1 + L * S * z, 1 / L); }
/* WHO z-score with the "restricted" method beyond ±3 SD (WHO 2006/2007 growth reference). */
function whoZ(x, L, M, S) {
    let z = (Math.pow(x / M, L) - 1) / (L * S);
    if (z > 3) { const sd3 = lmsValue(L, M, S, 3), sd23 = sd3 - lmsValue(L, M, S, 2); z = 3 + (x - sd3) / sd23; }
    else if (z < -3) { const sd3 = lmsValue(L, M, S, -3), sd23 = lmsValue(L, M, S, -2) - sd3; z = -3 + (x - sd3) / sd23; }
    return z;
}

/* ----- shared formulas ----- */
function bmiOf(p) { return p.weight / Math.pow(p.height / 100, 2); }
function bmrMifflin(p) { return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "male" ? 5 : -161); }
function lbmBoer(p) { return p.sex === "male" ? 0.407 * p.weight + 0.267 * p.height - 19.2 : 0.252 * p.weight + 0.473 * p.height - 48.3; }
function maxHrTanaka(age) { return 208 - 0.7 * age; }
function pickCat(value, cats) { for (let i = 0; i < cats.length; i++) if (value < cats[i][0]) return cats[i]; return cats[cats.length - 1]; }
function okProfile(p, need) {
    if ((need.indexOf("s") >= 0) && p.sex !== "male" && p.sex !== "female") return false;
    if ((need.indexOf("h") >= 0) && !(p.height >= 50 && p.height <= 260)) return false;
    if ((need.indexOf("w") >= 0) && !(p.weight >= 3 && p.weight <= 400)) return false;
    if ((need.indexOf("a") >= 0) && !(p.age >= 1 && p.age <= 120)) return false;
    return true;
}
const BMI_CATS = [[16, "cat.bmi.severeThin", COLOR.blue], [18.5, "cat.bmi.thin", COLOR.cyan], [25, "cat.bmi.normal", COLOR.good], [30, "cat.bmi.over", COLOR.warn], [35, "cat.bmi.ob1", COLOR.orange], [40, "cat.bmi.ob2", COLOR.bad], [Infinity, "cat.bmi.ob3", COLOR.dark]];

/* ----- foods (per 100 g): key -> English name in the locale "food.<key>" ----- */
const FOODS = [
    ["chicken", 165, 31, 3.6, 0], ["beef", 250, 26, 17, 0], ["salmon", 208, 20, 13, 0], ["egg", 143, 13, 10, 1.1],
    ["cottage", 121, 17, 5, 3], ["milk", 52, 2.8, 2.5, 4.7], ["yogurt", 60, 3.5, 3.2, 4.7], ["cheese", 350, 25, 27, 2],
    ["rice", 130, 2.7, 0.3, 28], ["buckwheat", 110, 4, 1.1, 20], ["oats", 389, 17, 7, 66], ["pasta", 158, 5.8, 0.9, 31],
    ["bread", 265, 9, 3.2, 49], ["potato", 82, 2, 0.1, 17], ["beans", 127, 8.7, 0.5, 22], ["banana", 89, 1.1, 0.3, 23],
    ["apple", 52, 0.3, 0.2, 14], ["avocado", 160, 2, 15, 9], ["almonds", 579, 21, 50, 22], ["olive", 884, 0, 100, 0]
].map(function (f) { return { id: f[0], name: "food." + f[0], k: f[1], p: f[2], f: f[3], c: f[4] }; });
/* Calories and macros of a list of { food, grams } (food: an entry of FOODS or a custom one). */
function mealTotals(items) {
    const t = { k: 0, p: 0, f: 0, c: 0 };
    items.forEach(function (it) { const r = it.grams / 100; t.k += it.food.k * r; t.p += it.food.p * r; t.f += it.food.f * r; t.c += it.food.c * r; });
    return t;
}

/* ----- the calculators ----- */
const sel = function (key, options, def) { return { key: key, type: "select", options: options, def: def }; };
const numIn = function (key, def, o) { return Object.assign({ key: key, type: "number", def: def }, o || {}); };
const MET_LIST = [["walk", 3.5], ["brisk", 5], ["run8", 8.3], ["run12", 11.8], ["bike", 7.5], ["swim", 8], ["strength", 6], ["hiit", 9], ["yoga", 3], ["rope", 12], ["football", 7], ["tennis", 7.3], ["housework", 3.3]];
const CALCS = {
    bmi: { group: "body", icon: "speedometer2", inputs: [] },
    fat: { group: "body", icon: "droplet-half", inputs: [numIn("neck", "", { unit: "len" }), numIn("waist", "", { unit: "len" }), numIn("hip", "", { unit: "len", showIf: "female" })] },
    ideal: { group: "body", icon: "bullseye", inputs: [] },
    lbm: { group: "body", icon: "person-arms-up", inputs: [] },
    whr: { group: "body", icon: "rulers", inputs: [numIn("waist", "", { unit: "len" }), numIn("hip", "", { unit: "len" })] },
    whtr: { group: "body", icon: "aspect-ratio", inputs: [numIn("waist", "", { unit: "len" })] },
    bsa: { group: "body", icon: "bounding-box", inputs: [] },
    cal: { group: "nutrition", icon: "fire", inputs: [sel("activity", ["1.2", "1.375", "1.55", "1.725", "1.9"], "1.55"), sel("goal", ["-0.2", "-0.1", "0", "0.1", "0.15"], "0"), sel("macros", ["30,30,40", "40,30,30", "25,20,55", "30,60,10"], "30,30,40")] },
    protein: { group: "nutrition", icon: "egg-fried", inputs: [sel("protGoal", ["0.8", "1.2", "1.6", "1.8", "1.4", "2.0"], "1.2")] },
    meal: { group: "nutrition", icon: "basket", tool: true, inputs: [] },
    foodlog: { group: "nutrition", icon: "journal-check", tool: true, inputs: [] },
    bmrcompare: { group: "nutrition", icon: "calculator", inputs: [numIn("bodyFat", "", { min: 3, max: 60, step: 0.1, optional: true })] },
    water: { group: "nutrition", icon: "cup-straw", inputs: [sel("waterAct", ["0", "0.35", "0.7"], "0.35")] },
    goal: { group: "nutrition", icon: "graph-down-arrow", inputs: [numIn("goalWeight", "", { unit: "wt" }), sel("goalRate", ["0.25", "0.5", "0.75", "1"], "0.5")] },
    hr: { group: "fitness", icon: "activity", inputs: [numIn("restHr", "", { min: 30, max: 120, optional: true })] },
    vo2: { group: "fitness", icon: "lungs", inputs: [numIn("restHr", "", { min: 30, max: 120 })] },
    met: { group: "fitness", icon: "person-walking", inputs: [sel("metAct", MET_LIST.map(function (m) { return m[0]; }), "run8"), numIn("minutes", "", { min: 1 })] },
    pace: { group: "fitness", icon: "stopwatch", inputs: [numIn("distance", "", { min: 0.1, step: 0.01 }), numIn("hours", "", { min: 0 }), numIn("mins", "", { min: 0 }), numIn("secs", "", { min: 0, max: 59 })] },
    orm: { group: "fitness", icon: "trophy", inputs: [numIn("liftWeight", "", { unit: "wt", min: 1 }), numIn("reps", "", { min: 1, max: 15 })] },
    bp: { group: "health", icon: "heart", inputs: [numIn("sys", "", { min: 60, max: 260 }), numIn("dia", "", { min: 30, max: 160 })] },
    a1c: { group: "health", icon: "droplet", inputs: [numIn("a1c", "", { min: 3, max: 20, step: 0.1 })] },
    sleep: { group: "health", icon: "moon", inputs: [{ key: "wake", type: "time", def: "" }] },
    caffeine: { group: "health", icon: "cup-hot", inputs: [numIn("caffMg", "", { min: 1 }), { key: "caffTime", type: "time", def: "" }, { key: "bedTime", type: "time", def: "" }] },
    smoke: { group: "health", icon: "wind", inputs: [numIn("cigDay", "", { min: 1 }), numIn("cigYears", "", { min: 1 })] },
    bac: { group: "health", icon: "droplet-fill", inputs: [numIn("drinks", "", { min: 0, step: 0.5 }), sel("drinkSize", ["10", "14"], "10"), numIn("hoursSince", "", { min: 0, step: 0.5 })] },
    childbmi: { group: "kids", icon: "balloon", inputs: [sel("childSex", ["male", "female"], "male"), numIn("childYears", "", { min: 5, max: 19 }), numIn("childMonths", "", { min: 0, max: 11 }), numIn("childHeight", "", { unit: "len" }), numIn("childWeight", "", { unit: "wt" })] },
    preg: { group: "women", icon: "calendar-heart", inputs: [{ key: "lmp", type: "date", def: "" }] },
    ovul: { group: "women", icon: "calendar-check", inputs: [{ key: "lmp", type: "date", def: "" }, numIn("cycle", "", { min: 20, max: 45 })] },
    diary: { group: "tools", icon: "journal-text", tool: true, inputs: [] }
};
const GROUPS = ["body", "nutrition", "fitness", "health", "kids", "women", "tools"];

/* The value of one input for a calculator before the person fills it in: a choice (select) has its usual option;
   the person's own figures, dates and times start empty (nobody else's data is shown as theirs). */
function inputDefaults(id) {
    const o = {};
    (CALCS[id] ? CALCS[id].inputs : []).forEach(function (f) {
        o[f.key] = f.type === "date" && f.defDays != null ? isoDate(addDays(new Date(), f.defDays)) : f.def;
    });
    return o;
}

const FORMULAS = {
    bmi: function (p) {
        if (!okProfile(p, "hw")) return { warn: "warn.heightWeight" };
        const bmi = bmiOf(p), cur = pickCat(bmi, BMI_CATS), h2 = Math.pow(p.height / 100, 2);
        const r = {
            hero: { value: num(bmi, 1), unit: "unit.kgm2", color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            scale: { segments: [[3.5, COLOR.blue], [6.5, COLOR.good], [5, COLOR.warn], [5, COLOR.orange], [5, COLOR.bad]], pos: (bmi - 15) / 25 * 100, ticks: [[0, "15"], [14, "18.5"], [40, "25"], [60, "30"], [100, "40+"]] },
            note: { key: "note.bmiRange", params: { lo: { kg: 18.5 * h2 }, hi: { kg: 24.9 * h2 } }, icon: "check2-circle", color: COLOR.good }
        };
        if (p.age > 0 && p.age < 18) r.foot = "foot.bmiChild";
        return r;
    },
    fat: function (p, v) {
        if (!okProfile(p, "hwas")) return { warn: "warn.profile" };
        const neck = +v.neck, waist = +v.waist, hip = +v.hip;
        if (!(neck > 0 && waist > 0)) return { warn: "warn.girths" };
        let navy;
        if (p.sex === "male") { if (!(waist - neck > 0)) return { warn: "warn.waistNeck" }; navy = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(p.height)) - 450; }
        else { if (!(waist + hip - neck > 0) || !(hip > 0)) return { warn: "warn.girths" }; navy = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(p.height)) - 450; }
        navy = Math.max(2, Math.min(60, navy));
        const deur = 1.2 * bmiOf(p) + 0.23 * p.age - 10.8 * (p.sex === "male" ? 1 : 0) - 5.4;
        const cats = p.sex === "male"
            ? [[6, "cat.fat.essential", COLOR.blue], [14, "cat.fat.athlete", COLOR.good], [18, "cat.fat.fitness", COLOR.green], [25, "cat.fat.average", COLOR.warn], [Infinity, "cat.fat.over", COLOR.bad]]
            : [[14, "cat.fat.essential", COLOR.blue], [21, "cat.fat.athlete", COLOR.good], [25, "cat.fat.fitness", COLOR.green], [32, "cat.fat.average", COLOR.warn], [Infinity, "cat.fat.over", COLOR.bad]];
        const cur = pickCat(navy, cats), fatKg = p.weight * navy / 100;
        return {
            hero: { value: num(navy, 1), unit: "unit.pct", color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            tiles: [{ label: "tile.fatMass", value: { kg: fatKg } }, { label: "tile.leanMass", value: { kg: p.weight - fatKg } }, { label: "tile.navy", value: num(navy, 1), unit: "unit.pct" }, { label: "tile.deurenberg", value: num(deur, 1), unit: "unit.pct" }],
            foot: p.age < 18 ? "foot.fatAdults" : "foot.fat"
        };
    },
    ideal: function (p) {
        if (!(p.height >= 100 && p.height <= 260) || !okProfile(p, "w")) return { warn: "warn.height100" };
        if (!okProfile(p, "s")) return { warn: "warn.sex" };
        const io = (p.height - 152.4) / 2.54, m = p.sex === "male";
        const f = { Devine: (m ? 50 : 45.5) + 2.3 * io, Robinson: (m ? 52 : 49) + (m ? 1.9 : 1.7) * io, Miller: (m ? 56.2 : 53.1) + (m ? 1.41 : 1.36) * io, Hamwi: (m ? 48 : 45.5) + (m ? 2.7 : 2.2) * io };
        const names = Object.keys(f), avg = names.reduce(function (s, k) { return s + f[k]; }, 0) / names.length, h2 = Math.pow(p.height / 100, 2);
        return {
            hero: { value: { kg: avg }, color: COLOR.teal }, sub: { key: "sub.idealNow", params: { w: { kg: p.weight } } },
            note: { key: "note.bmiRange", params: { lo: { kg: 18.5 * h2 }, hi: { kg: 24.9 * h2 } }, icon: "check2-circle", color: COLOR.good },
            table: { rows: names.map(function (n) { return [n, { kg: f[n] }]; }) }
        };
    },
    lbm: function (p) {
        if (!okProfile(p, "hws")) return { warn: "warn.profile" };
        const lbm = lbmBoer(p), h = p.height / 100, ffmi = lbm / (h * h), nffmi = ffmi + 6.1 * (1.8 - h);
        const cats = p.sex === "male"
            ? [[18, "cat.ffmi.below", COLOR.blue], [20, "cat.ffmi.avg", COLOR.good], [22, "cat.ffmi.athletic", COLOR.green], [25, "cat.ffmi.excellent", COLOR.warn], [Infinity, "cat.ffmi.outstanding", COLOR.bad]]
            : [[15, "cat.ffmi.below", COLOR.blue], [17, "cat.ffmi.avg", COLOR.good], [19, "cat.ffmi.athletic", COLOR.green], [22, "cat.ffmi.excellent", COLOR.warn], [Infinity, "cat.ffmi.outstanding", COLOR.bad]];
        const cur = pickCat(nffmi, cats);
        return { hero: { value: num(nffmi, 1), unit: "unit.ffmi", color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            tiles: [{ label: "tile.lbm", value: { kg: lbm } }, { label: "tile.ffmi", value: num(ffmi, 1) }], foot: "foot.ffmi" };
    },
    whr: function (p, v) {
        const wa = +v.waist, hip = +v.hip;
        if (!(wa >= 20 && hip >= 20)) return { warn: "warn.girths" };
        if (!okProfile(p, "s")) return { warn: "warn.sex" };
        const r = wa / hip, m = p.sex === "male", th = m ? [0.9, 1.0] : [0.8, 0.85];   // WHO 2008: increased risk from 0.90 / 0.85
        const cur = r < th[0] ? ["", "cat.risk.low", COLOR.good] : (r < th[1] ? ["", "cat.risk.moderate", COLOR.warn] : ["", "cat.risk.high", COLOR.bad]);
        return { hero: { value: num(r, 2), color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            scale: { segments: m ? [[20, COLOR.good], [10, COLOR.warn], [10, COLOR.bad]] : [[10, COLOR.good], [5, COLOR.warn], [25, COLOR.bad]], pos: (r - 0.7) / 0.4 * 100, ticks: m ? [[0, "0.70"], [50, "0.90"], [75, "1.00"], [100, "1.10"]] : [[0, "0.70"], [25, "0.80"], [37.5, "0.85"], [100, "1.10"]] },
            note: { key: "note.whr", icon: "info-circle" } };
    },
    whtr: function (p, v) {
        const wa = +v.waist;
        if (!okProfile(p, "h") || !(wa >= 20)) return { warn: "warn.heightWaist" };
        const r = wa / p.height;
        const cur = pickCat(r, [[0.4, "cat.whtr.low", COLOR.blue], [0.5, "cat.whtr.healthy", COLOR.good], [0.6, "cat.risk.raised", COLOR.warn], [Infinity, "cat.risk.high", COLOR.bad]]);
        return { hero: { value: num(r, 2), color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            scale: { segments: [[5, COLOR.blue], [10, COLOR.good], [10, COLOR.warn], [5, COLOR.bad]], pos: (r - 0.35) / 0.3 * 100, ticks: [[0, "0.35"], [16.7, "0.40"], [50, "0.50"], [83.3, "0.60"], [100, "0.65+"]] },
            note: { key: "note.whtr", params: { len: { cm: p.height / 2 } }, icon: "info-circle" } };
    },
    bsa: function (p) {
        if (!okProfile(p, "hw")) return { warn: "warn.profile" };
        const most = Math.sqrt(p.height * p.weight / 3600), dub = 0.007184 * Math.pow(p.height, 0.725) * Math.pow(p.weight, 0.425);
        return { hero: { value: num(most, 2), unit: "unit.m2", color: COLOR.teal }, sub: { key: "sub.mosteller" },
            tiles: [{ label: "tile.mosteller", value: num(most, 2), unit: "unit.m2" }, { label: "tile.dubois", value: num(dub, 2), unit: "unit.m2" }] };
    },
    cal: function (p, v) {
        if (!okProfile(p, "hwas")) return { warn: "warn.profile" };
        const bmr = bmrMifflin(p), tdee = bmr * +v.activity, target = tdee * (1 + +v.goal);
        const m = String(v.macros).split(",").map(Number), prot = target * m[0] / 400, fat = target * m[1] / 900, carb = target * m[2] / 400;
        const r = { hero: { value: num(target, 0), unit: "unit.kcalDay", color: COLOR.teal }, sub: { key: "sub.dailyTarget" },
            tiles: [{ label: "tile.bmr", value: num(bmr, 0) }, { label: "tile.tdee", value: num(tdee, 0) }, { label: "tile.protein", value: num(prot, 0), unit: "unit.g" }, { label: "tile.fat", value: num(fat, 0), unit: "unit.g" }, { label: "tile.carbs", value: num(carb, 0), unit: "unit.g" }],
            chart: { type: "doughnut", labels: ["tile.protein", "tile.fat", "tile.carbs"], data: [Math.round(prot * 4), Math.round(fat * 9), Math.round(carb * 4)], colors: [COLOR.teal, COLOR.warn, COLOR.blue] } };
        if (target < bmr) r.alert = { key: "alert.belowBmr", params: { bmr: num(bmr, 0) } };
        return r;
    },
    protein: function (p, v) {
        if (!okProfile(p, "w")) return { warn: "warn.weight" };
        const gk = +v.protGoal, total = p.weight * gk;
        return { hero: { value: num(total, 0), unit: "unit.gProteinDay", color: COLOR.teal }, sub: { key: "sub.perKg", params: { g: num(gk, 1) } },
            tiles: [{ label: "tile.perMeal", value: num(total / 4, 0), unit: "unit.g" }, { label: "tile.kcalProtein", value: num(total * 4, 0), unit: "unit.kcal" }], foot: "foot.protein" };
    },
    bmrcompare: function (p, v) {
        if (!okProfile(p, "hwas")) return { warn: "warn.profile" };
        const mif = bmrMifflin(p);
        const hb = p.sex === "male" ? 88.362 + 13.397 * p.weight + 4.799 * p.height - 5.677 * p.age : 447.593 + 9.247 * p.weight + 3.098 * p.height - 4.330 * p.age;
        const bf = +v.bodyFat; let katch = null, cunn = null;
        if (bf >= 3 && bf <= 60) { const lbm = p.weight * (1 - bf / 100); katch = 370 + 21.6 * lbm; cunn = 500 + 22 * lbm; }
        return { hero: { value: num(mif, 0), unit: "unit.kcal", color: COLOR.teal }, sub: { key: "sub.mifflin" },
            table: { rows: [[txt("f.mifflin"), katchCell(mif)], [txt("f.harris"), katchCell(hb)], [txt("f.katch"), katchCell(katch)], [txt("f.cunningham"), katchCell(cunn)]] }, foot: "foot.bmr" };
        function katchCell(x) { return x == null ? "—" : { n: x, d: 0, unit: "unit.kcal" }; }
    },
    water: function (p, v) {
        if (!okProfile(p, "w")) return { warn: "warn.weight" };
        const base = p.weight * 0.03, total = base + (+v.waterAct);
        return { hero: { value: num(total, 2), unit: "unit.lDay", color: COLOR.teal }, sub: { key: "sub.glasses", params: { n: num(total * 4, 0) } },
            tiles: [{ label: "tile.waterBase", value: num(base, 2), unit: "unit.l" }, { label: "tile.waterTotal", value: num(total, 2), unit: "unit.l" }], foot: "foot.water" };
    },
    goal: function (p, v) {
        const tw = +v.goalWeight;
        if (!okProfile(p, "w") || !(tw >= 3)) return { warn: "warn.goal" };
        const diff = p.weight - tw, rate = +v.goalRate;
        if (Math.abs(diff) < 0.1) return { note: { key: "note.atGoal", icon: "check2-circle", color: COLOR.good } };
        const weeks = Math.abs(diff) / rate, date = addDays(new Date(), Math.round(weeks * 7)), kcal = Math.round(rate * 7700 / 7);
        const r = { hero: { value: num(weeks, 0), unit: "unit.weeks", color: COLOR.teal }, sub: { key: diff > 0 ? "sub.toLose" : "sub.toGain", params: { w: { kg: Math.abs(diff) } } },
            tiles: [{ label: "tile.goalDate", value: { date: date } }, { label: diff > 0 ? "tile.deficit" : "tile.surplus", value: (diff > 0 ? "−" : "+") + kcal, unit: "unit.kcalDay" }], foot: "foot.goal" };
        if (diff > 0 && rate / p.weight > 0.01) r.alert = { key: "alert.fastLoss" };
        return r;
    },
    hr: function (p, v) {
        if (!okProfile(p, "a")) return { warn: "warn.age" };
        const max = Math.round(maxHrTanaka(p.age)), rest = +v.restHr || 0, kar = rest >= 30 && rest < max, res = max - rest;
        const z = function (a, b) { return kar ? [Math.round(rest + res * a), Math.round(rest + res * b)] : [Math.round(max * a), Math.round(max * b)]; };
        const Z = [["zone.1", "50–60%", z(0.5, 0.6), COLOR.blue], ["zone.2", "60–70%", z(0.6, 0.7), COLOR.good], ["zone.3", "70–80%", z(0.7, 0.8), COLOR.green], ["zone.4", "80–90%", z(0.8, 0.9), COLOR.warn], ["zone.5", "90–100%", z(0.9, 1), COLOR.bad]];
        return { hero: { value: num(max, 0), unit: "unit.bpm", color: COLOR.bad }, sub: { key: kar ? "sub.maxHrKarvonen" : "sub.maxHr" },
            list: Z.map(function (x) { return { color: x[3], title: txt(x[0]), sub: txt("sub.ofMax", { pct: x[1] }), value: x[2][0] + "–" + x[2][1], unit: "unit.bpm" }; }) };
    },
    vo2: function (p, v) {
        const rest = +v.restHr;
        if (!okProfile(p, "a") || !(rest >= 30)) return { warn: "warn.ageRest" };
        if (!okProfile(p, "s")) return { warn: "warn.sex" };
        const vo2 = 15.3 * (maxHrTanaka(p.age) / rest), m = p.sex === "male";
        const cur = pickCat(vo2, m ? [[35, "cat.vo2.low", COLOR.bad], [42, "cat.vo2.below", COLOR.warn], [46, "cat.vo2.avg", COLOR.green], [52, "cat.vo2.good", COLOR.good], [Infinity, "cat.vo2.excellent", COLOR.teal]]
            : [[28, "cat.vo2.low", COLOR.bad], [34, "cat.vo2.below", COLOR.warn], [38, "cat.vo2.avg", COLOR.green], [44, "cat.vo2.good", COLOR.good], [Infinity, "cat.vo2.excellent", COLOR.teal]]);
        return { hero: { value: num(vo2, 1), unit: "unit.vo2", color: cur[2] }, badge: { key: cur[1], color: cur[2] }, foot: "foot.vo2" };
    },
    met: function (p, v) {
        if (!okProfile(p, "w")) return { warn: "warn.weight" };
        const met = (MET_LIST.find(function (m) { return m[0] === v.metAct; }) || MET_LIST[2])[1], min = +v.minutes || 0;
        if (!(min > 0)) return { warn: "warn.minutes" };
        const kcal = met * 3.5 * p.weight / 200 * min;
        return { hero: { value: num(kcal, 0), unit: "unit.kcal", color: COLOR.teal }, sub: { key: "sub.burned" },
            tiles: [{ label: "tile.perMin", value: num(min ? kcal / min : 0, 1), unit: "unit.kcal" }, { label: "tile.intensity", value: num(met, 1), unit: "unit.met" }] };
    },
    pace: function (p, v) {
        const d = +v.distance || 0, t = (+v.hours || 0) * 3600 + (+v.mins || 0) * 60 + (+v.secs || 0);
        if (!(d > 0 && t > 0)) return { warn: "warn.pace" };
        const total = Math.round(t / d), mm = Math.floor(total / 60), ss = total % 60, pace = mm + ":" + String(ss).padStart(2, "0");   // rounded once: never "4:60"
        return { hero: { value: pace, unit: "unit.minKm", color: COLOR.teal }, sub: { key: "sub.avgPace" },
            tiles: [{ label: "tile.speed", value: num(d / (t / 3600), 1), unit: "unit.kmh" }, { label: "tile.per1000", value: pace }] };
    },
    orm: function (p, v) {
        const w = +v.liftWeight, reps = Math.max(1, Math.min(15, Math.round(+v.reps || 1)));   // Brzycki is not defined from 37 reps on
        if (!(w > 0)) return { warn: "warn.liftWeight" };
        if (!(+v.reps >= 1)) return { warn: "warn.reps" };
        const orm = reps === 1 ? w : (w * (1 + reps / 30) + w * 36 / (37 - reps)) / 2;
        const pct = [[100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12]];
        return { hero: { value: { kg: orm }, color: COLOR.teal }, sub: { key: "sub.orm" },
            table: { head: ["th.pct1rm", "th.weight", "th.reps"], rows: pct.map(function (x) { return [x[0] + "%", { kg: orm * x[0] / 100 }, txt("cell.reps", { n: x[1] })]; }) }, foot: "foot.orm" };
    },
    bp: function (p, v) {
        const s = +v.sys, d = +v.dia;
        if (!(s >= 60 && d >= 30)) return { warn: "warn.bp" };
        let k, c, n;
        if (s > 180 || d > 120) { k = "cat.bp.crisis"; c = COLOR.dark; n = "note.bp.crisis"; }
        else if (s >= 140 || d >= 90) { k = "cat.bp.stage2"; c = COLOR.bad; n = "note.bp.stage2"; }
        else if (s >= 130 || d >= 80) { k = "cat.bp.stage1"; c = COLOR.orange; n = "note.bp.stage1"; }
        else if (s >= 120) { k = "cat.bp.elevated"; c = COLOR.warn; n = "note.bp.elevated"; }
        else if (s < 90 || d < 60) { k = "cat.bp.low"; c = COLOR.blue; n = "note.bp.low"; }
        else { k = "cat.bp.normal"; c = COLOR.good; n = "note.bp.normal"; }
        return { hero: { value: s + "/" + d, unit: "unit.mmHg", color: c }, badge: { key: k, color: c }, note: { key: n, icon: "info-circle" }, foot: "foot.bp" };
    },
    a1c: function (p, v) {
        const a = +v.a1c;
        if (!(a >= 3)) return { warn: "warn.a1c" };
        const mg = 28.7 * a - 46.7, mmol = mg / 18.0182;
        const cur = a < 5.7 ? ["cat.a1c.normal", COLOR.good] : (a < 6.5 ? ["cat.a1c.pre", COLOR.warn] : ["cat.a1c.diabetes", COLOR.bad]);
        return { hero: { value: num(mmol, 1), unit: "unit.mmolL", color: cur[1] }, badge: { key: cur[0], color: cur[1] }, sub: { key: "sub.avgGlucose" },
            tiles: [{ label: "tile.glucose", value: num(mmol, 1), unit: "unit.mmolL" }, { label: "tile.glucoseMg", value: num(mg, 0), unit: "unit.mgdl" }], foot: "foot.a1c" };
    },
    sleep: function (p, v) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(v.wake || "");
        if (!m) return { warn: "warn.wake" };
        const wakeMin = +m[1] * 60 + +m[2];
        return { sub: { key: "sub.sleepAt", params: { t: v.wake } },
            list: [6, 5, 4, 3].map(function (cyc) {
                const b = ((wakeMin - (cyc * 90 + 15)) % 1440 + 1440) % 1440;
                return { color: COLOR.teal, icon: "moon-stars-fill", title: String(Math.floor(b / 60)).padStart(2, "0") + ":" + String(b % 60).padStart(2, "0"),
                    sub: txt("sub.cycles", { n: cyc, h: num(cyc * 1.5, 1) }), badge: cyc >= 5 ? { key: "cat.sleep.optimal", color: COLOR.good } : null };
            }), foot: "foot.sleep" };
    },
    caffeine: function (p, v) {
        const dose = +v.caffMg || 0, a = /^(\d{1,2}):(\d{2})$/.exec(v.caffTime || ""), b = /^(\d{1,2}):(\d{2})$/.exec(v.bedTime || "");
        if (!(dose >= 1) || !a || !b) return { warn: "warn.caffeine" };
        const half = 5;
        let hToBed = ((+b[1] * 60 + +b[2]) - (+a[1] * 60 + +a[2])) / 60; if (hToBed < 0) hToBed += 24;
        const atBed = dose * Math.pow(0.5, hToBed / half), toSafe = Math.max(0, half * Math.log2(dose / 50));
        const cur = atBed < 50 ? ["cat.caff.ok", COLOR.good] : (atBed < 100 ? ["cat.caff.mild", COLOR.warn] : ["cat.caff.bad", COLOR.bad]);
        const labels = [], data = [];
        for (let h = 0; h <= 12; h++) { labels.push(h + "h"); data.push(Math.round(dose * Math.pow(0.5, h / half))); }
        return { hero: { value: num(atBed, 0), unit: "unit.mgAtBed", color: cur[1] }, badge: { key: cur[0], color: cur[1] },
            chart: { type: "line", labels: labels, data: data, colors: [COLOR.teal], yTitle: "unit.mg" },
            tiles: [{ label: "tile.to50", value: txt("cell.inHours", { n: num(toSafe, 1) }) }, { label: "tile.after5h", value: num(dose / 2, 0), unit: "unit.mg" }],
            alert: dose > 400 ? { key: "alert.caffeine400" } : null, foot: "foot.caffeine" };
    },
    smoke: function (p, v) {
        const c = +v.cigDay, y = +v.cigYears;
        if (!(c >= 1 && y >= 1)) return { warn: "warn.smoke" };
        const py = c / 20 * y, cur = py < 10 ? ["cat.risk.moderate", COLOR.warn] : (py < 20 ? ["cat.risk.raised", COLOR.orange] : ["cat.risk.high", COLOR.bad]);
        return { hero: { value: num(py, 1), unit: "unit.packYears", color: cur[1] }, badge: { key: cur[0], color: cur[1] }, note: { key: "note.smoke", icon: "lungs" } };
    },
    bac: function (p, v) {
        if (!okProfile(p, "w")) return { warn: "warn.weight" };
        if (!okProfile(p, "s")) return { warn: "warn.sex" };
        if (!(+v.drinks > 0)) return { warn: "warn.drinks" };
        const grams = (+v.drinks || 0) * (+v.drinkSize || 10), hrs = +v.hoursSince || 0, r = p.sex === "male" ? 0.68 : 0.55;
        // Widmark: g of alcohol per kg of body water ≈ per mille (g/L); elimination ~0.15 ‰ per hour
        const permille = Math.max(0, grams / (p.weight * r) - 0.15 * hrs);
        const cur = pickCat(permille, [[0.2, "cat.bac.minimal", COLOR.good], [0.5, "cat.bac.light", COLOR.green], [0.8, "cat.bac.noticeable", COLOR.warn], [1.5, "cat.bac.strong", COLOR.bad], [Infinity, "cat.bac.dangerous", COLOR.dark]]);
        const sober = permille > 0 ? permille / 0.15 : 0;
        return { hero: { value: num(permille, 2), unit: "unit.permille", color: cur[2] }, badge: { key: cur[1], color: cur[2] },
            tiles: [{ label: "tile.bacPct", value: num(permille / 10, 3), unit: "unit.pct" }, { label: "tile.sober", value: txt("cell.inHours", { n: num(sober, 1) }) }],
            alert: { key: "alert.bac", danger: true }, note: { key: "note.bac", icon: "info-circle" } };
    },
    childbmi: function (p, v) {
        const months = Math.round((+v.childYears || 0) * 12 + (+v.childMonths || 0)), h = +v.childHeight, w = +v.childWeight;
        if (!(+v.childYears > 0) && !(h > 0) && !(w > 0)) return { warn: "warn.child" };
        if (months < 61 || months > 228) return { warn: "warn.childAge" };
        if (!(h >= 80 && w >= 8)) return { warn: "warn.childBody" };
        const bmi = w / Math.pow(h / 100, 2), lms = whoLMS(v.childSex, months), z = whoZ(bmi, lms[0], lms[1], lms[2]);
        const pct = normCDF(z) * 100;
        const cur = z < -3 ? ["cat.child.severeThin", COLOR.indigo] : z < -2 ? ["cat.child.thin", COLOR.blue] : z <= 1 ? ["cat.child.normal", COLOR.good] : z <= 2 ? ["cat.child.over", COLOR.warn] : ["cat.child.obese", COLOR.bad];
        const pctShow = pct < 1 ? "<1" : pct > 99 ? ">99" : String(Math.round(pct));
        return { hero: { value: num(bmi, 1), unit: "unit.kgm2", color: cur[1] }, badge: { key: cur[0], color: cur[1] },
            tiles: [{ label: "tile.percentile", value: txt("cell.percentile", { p: pctShow }) }, { label: "tile.zscore", value: num(z, 1) }],
            note: { key: "note.childThresholds", params: { y: Math.floor(months / 12), m: months % 12, thin: num(lmsValue(lms[0], lms[1], lms[2], -2), 1), over: num(lmsValue(lms[0], lms[1], lms[2], 1), 1), obese: num(lmsValue(lms[0], lms[1], lms[2], 2), 1) }, icon: "info-circle" },
            foot: "foot.child" };
    },
    preg: function (p, v) {
        const lmp = parseDate(v.lmp);
        if (!lmp) return { warn: "warn.date" };
        const today = new Date(), days = daysBetween(lmp, today);
        if (days < 0) return { warn: "warn.future" };
        if (days > 44 * 7) return { warn: "warn.tooLong" };
        const due = addDays(lmp, 280), wk = Math.floor(days / 7), tri = wk < 13 ? "cat.tri.1" : wk < 28 ? "cat.tri.2" : "cat.tri.3";
        return { hero: { value: txt("cell.weeksDays", { w: wk, d: days % 7 }), color: COLOR.teal }, sub: { key: tri },
            tiles: [{ label: "tile.dueDate", value: { date: due } }, { label: "tile.daysLeft", value: num(Math.max(0, daysBetween(today, due)), 0), unit: "unit.days" }], foot: "foot.preg" };
    },
    ovul: function (p, v) {
        const lmp = parseDate(v.lmp), cyc = Math.round(+v.cycle || 0);
        if (!lmp) return { warn: "warn.date" };
        if (!cyc) return { warn: "warn.cycleEnter" };
        if (!(cyc >= 20 && cyc <= 45)) return { warn: "warn.cycle" };
        const ov = addDays(lmp, cyc - 14);
        return { hero: { value: { date: ov, short: true }, color: COLOR.teal }, sub: { key: "sub.ovulation" },
            tiles: [{ label: "tile.fertile", value: { range: [addDays(ov, -5), addDays(ov, 1)] }, wide: true }, { label: "tile.nextPeriod", value: { date: addDays(lmp, cyc) }, wide: true }], foot: "foot.ovul" };
    }
};
function compute(id, profile, values) {
    const f = FORMULAS[id];
    if (!f) throw new Error("health-calculator: unknown calculator \"" + id + "\"");
    const p = normalizeProfile(profile);
    return f(p, Object.assign(inputDefaults(id), values || {}));
}
function normalizeProfile(p) {
    p = p || {};
    // sex: "male" | "female" | "" (not chosen yet: the person's own profile starts empty)
    return { sex: p.sex === "female" || p.sex === "male" ? p.sex : "", age: +p.age || 0, height: +p.height || 0, weight: +p.weight || 0 };
}

/* The printable health card: the main figures for a profile (moderate activity). */
function healthCard(profile) {
    const p = normalizeProfile(profile);
    if (!okProfile(p, "hwas")) return null;
    const bmi = bmiOf(p), h2 = Math.pow(p.height / 100, 2), bmr = bmrMifflin(p), tdee = bmr * 1.55, lbm = lbmBoer(p), max = Math.round(maxHrTanaka(p.age));
    return {
        profile: p,
        rows: [
            ["card.bmi", { pair: [num(bmi, 1), "unit.kgm2"], cat: pickCat(bmi, BMI_CATS)[1] }],
            ["card.range", { range: [{ kg: 18.5 * h2 }, { kg: 24.9 * h2 }] }],
            ["card.bmr", { n: bmr, d: 0, unit: "unit.kcal" }],
            ["card.tdee", { n: tdee, d: 0, unit: "unit.kcal" }],
            ["card.macros", { macros: [Math.round(tdee * 0.3 / 4), Math.round(tdee * 0.3 / 9), Math.round(tdee * 0.4 / 4)] }],
            ["card.water", { n: p.weight * 0.03, d: 2, unit: "unit.lDay" }],
            ["card.lbm", { kg: lbm }],
            ["card.ffmi", { n: lbm / h2, d: 1 }],
            ["card.bsa", { n: Math.sqrt(p.height * p.weight / 3600), d: 2, unit: "unit.m2" }],
            ["card.maxhr", { n: max, d: 0, unit: "unit.bpm" }],
            ["card.fatburn", { text: Math.round(max * 0.6) + "–" + Math.round(max * 0.7), unit: "unit.bpm" }]
        ]
    };
}


/* ----- the weight diary: [{ date: "YYYY-MM-DD", weight: kg, waist?: cm, note? }] ----- */
function sortDiary(entries) {
    return (entries || []).filter(function (e) { return e && parseDate(e.date) && +e.weight > 0; })
        .slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
}
/* One entry per date: a new entry for a date that is already there replaces it. */
function addDiaryEntry(entries, entry) {
    const rest = (entries || []).filter(function (e) { return e.date !== entry.date; });
    rest.push({ date: entry.date, weight: +entry.weight, waist: entry.waist ? +entry.waist : null, note: String(entry.note || "").slice(0, 200) });
    return sortDiary(rest);
}
function diaryStats(entries, heightCm) {
    const d = sortDiary(entries);
    if (!d.length) return null;
    const w = d.map(function (e) { return e.weight; }), first = d[0], last = d[d.length - 1];
    const span = daysBetween(parseDate(first.date), parseDate(last.date));
    return {
        count: d.length, first: first, last: last, change: last.weight - first.weight,
        min: Math.min.apply(null, w), max: Math.max.apply(null, w),
        perWeek: span >= 7 ? (last.weight - first.weight) / span * 7 : null,
        bmi: heightCm > 0 ? last.weight / Math.pow(heightCm / 100, 2) : null,
        labels: d.map(function (e) { return e.date; }), weights: w
    };
}
function csvCell(v) { v = v == null ? "" : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function diaryCsv(entries) {
    return "date,weight_kg,waist_cm,note\n" + sortDiary(entries).map(function (e) {
        return [e.date, round(e.weight, 2), e.waist ? round(e.waist, 1) : "", csvCell(e.note || "")].join(",");
    }).join("\n") + "\n";
}
function parseCsvLine(line) {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
        else if (ch === '"') q = true; else if (ch === "," || ch === ";") { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur); return out;
}
/* Diary entries from a CSV (date, weight in kg, waist in cm, note); a header line is skipped. */
function parseDiaryCsv(text) {
    let out = [];
    String(text || "").split(/\r?\n/).forEach(function (line) {
        if (!line.trim()) return;
        const c = parseCsvLine(line), w = parseFloat(String(c[1] || "").replace(",", "."));
        if (!parseDate((c[0] || "").trim()) || !(w > 0 && w < 500)) return;
        out = addDiaryEntry(out, { date: c[0].trim(), weight: w, waist: parseFloat(c[2]) || null, note: c[3] || "" });
    });
    return out;
}

/* ----- the food log: { "YYYY-MM-DD": [{ food: id, grams, meal }] } ----- */
const MEALS = ["breakfast", "lunch", "dinner", "snack"];
/* A food by id: built-in, or one of the custom foods [{ id, name, k, p, f, c }]. */
function findFood(id, custom) {
    return FOODS.find(function (f) { return f.id === id; }) || (custom || []).find(function (f) { return f.id === id; }) || null;
}
function makeCustomFood(o) {
    const name = String(o.name || "").trim().slice(0, 60);
    const n = function (v) { v = parseFloat(v); return v >= 0 && v < 1000 ? v : 0; };
    if (!name || !(parseFloat(o.k) > 0)) return null;
    return { id: "custom-" + (o.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), name: name, custom: true, k: n(o.k), p: n(o.p), f: n(o.f), c: n(o.c) };
}
/* Totals of a list of { food: id, grams } with the foods resolved (unknown ids are skipped). */
function itemsTotals(items, custom) {
    return mealTotals((items || []).map(function (it) { return { food: findFood(it.food, custom), grams: +it.grams || 0 }; })
        .filter(function (it) { return it.food && it.grams > 0; }));
}
function foodLogCsv(log, custom) {
    const rows = ["date,meal,food,grams,kcal,protein_g,fat_g,carbs_g"];
    Object.keys(log || {}).sort().forEach(function (d) {
        (log[d] || []).forEach(function (it) {
            const f = findFood(it.food, custom); if (!f) return;
            const r = it.grams / 100;
            rows.push([d, it.meal || "", csvCell(f.custom ? f.name : f.id), it.grams, Math.round(f.k * r), round(f.p * r, 1), round(f.f * r, 1), round(f.c * r, 1)].join(","));
        });
    });
    return rows.join("\n") + "\n";
}

/* ----- the whole work of the page (project file / autosave) ----- */
const WORK_DEFAULTS = {
    calc: "bmi", units: "metric",
    profile: { sex: "", age: 0, height: 0, weight: 0 },   // the person's own data, entered by them (or from their OS profile)
    values: {}, meal: [], foodlog: {}, custom: [], diary: [],
    card: { title: "", family: (textFontData.defaults && textFontData.defaults.family) || "", bold: true, italic: false, accent: "#0d9488" },
    waterEvery: 0
};
function normalizeWork(w) {
    w = w || {};
    const d = JSON.parse(JSON.stringify(WORK_DEFAULTS));
    const out = Object.assign(d, {
        calc: CALCS[w.calc] ? w.calc : d.calc,
        units: w.units === "imperial" ? "imperial" : "metric",
        profile: Object.assign(d.profile, w.profile || {}),
        values: w.values && typeof w.values === "object" ? w.values : {},
        meal: Array.isArray(w.meal) ? w.meal.filter(function (i) { return i && i.food && +i.grams > 0; }) : [],
        foodlog: w.foodlog && typeof w.foodlog === "object" ? w.foodlog : {},
        custom: Array.isArray(w.custom) ? w.custom.map(function (f) { return makeCustomFood(Object.assign({}, f, { id: String(f.id || "").replace(/^custom-/, "") })); }).filter(Boolean) : [],
        diary: sortDiary(w.diary),
        card: Object.assign(d.card, w.card || {}),
        waterEvery: [0, 30, 60, 90, 120].indexOf(+w.waterEvery) >= 0 ? +w.waterEvery : 0
    });
    out.profile = normalizeProfile(out.profile);
    return out;
}

const HealthCalc = {
    APP, COLOR, UNITS, CALCS, GROUPS, FOODS, MET_LIST, WHO_BMI,
    compute, inputDefaults, normalizeProfile, healthCard, mealTotals, MEALS, WORK_DEFAULTS, normalizeWork,
    sortDiary, addDiaryEntry, diaryStats, diaryCsv, parseDiaryCsv, findFood, makeCustomFood, itemsTotals, foodLogCsv,
    listNamedColors, namedColorTexts, findNamedColor, textFontData,
    bmiOf, bmrMifflin, lbmBoer, maxHrTanaka, whoLMS, whoZ, lmsValue, normCDF, round, isoDate, parseDate, addDays, daysBetween
};
export default HealthCalc;
export {
    APP, COLOR, UNITS, CALCS, GROUPS, FOODS, MET_LIST, WHO_BMI,
    compute, inputDefaults, normalizeProfile, healthCard, mealTotals, MEALS, WORK_DEFAULTS, normalizeWork,
    sortDiary, addDiaryEntry, diaryStats, diaryCsv, parseDiaryCsv, findFood, makeCustomFood, itemsTotals, foodLogCsv,
    listNamedColors, namedColorTexts, findNamedColor, textFontData,
    bmiOf, bmrMifflin, lbmBoer, maxHrTanaka, whoLMS, whoZ, lmsValue, normCDF, round, isoDate, parseDate, addDays, daysBetween
};
