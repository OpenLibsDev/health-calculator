import HealthCalculator from "@openlibsdev/health-calculator";

export default function BmiCard({ sex = "female", age = 34, height = 168, weight = 61 }) {
  const profile = { sex, age, height, weight };   // cm, kg
  const bmi = HealthCalculator.compute("bmi", profile, {});   // badge.color: green, amber or red for the range
  const bmr = HealthCalculator.bmrMifflin(profile);

  return (
    <p>
      BMI <b style={{ color: bmi.badge.color }}>{HealthCalculator.round(bmi.hero.value.n, 1)}</b>
      {" · "}BMR <b>{Math.round(bmr)}</b> kcal/day
    </p>
  );
}
