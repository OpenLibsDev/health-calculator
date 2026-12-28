<script>
  import HealthCalculator from "@openlibsdev/health-calculator";

  let { sex = "female", age = 34, height = 168, weight = 61 } = $props();   // cm, kg
  let profile = $derived({ sex, age, height, weight });
  let bmi = $derived(HealthCalculator.compute("bmi", profile, {}));   // badge.color: green, amber or red for the range
  let bmr = $derived(HealthCalculator.bmrMifflin(profile));
</script>

<p>
  BMI <b style:color={bmi.badge.color}>{HealthCalculator.round(bmi.hero.value.n, 1)}</b>
  · BMR <b>{Math.round(bmr)}</b> kcal/day
</p>
