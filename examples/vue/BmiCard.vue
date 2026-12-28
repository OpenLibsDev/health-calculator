<script setup>
import { computed } from "vue";
import HealthCalculator from "@openlibsdev/health-calculator";

const props = defineProps({
  sex: { type: String, default: "female" },
  age: { type: Number, default: 34 },
  height: { type: Number, default: 168 },   // cm
  weight: { type: Number, default: 61 },    // kg
});
const profile = computed(() => ({ sex: props.sex, age: props.age, height: props.height, weight: props.weight }));
const bmi = computed(() => HealthCalculator.compute("bmi", profile.value, {}));   // badge.color: green, amber or red for the range
const bmr = computed(() => HealthCalculator.bmrMifflin(profile.value));
</script>

<template>
  <p>
    BMI <b :style="{ color: bmi.badge.color }">{{ HealthCalculator.round(bmi.hero.value.n, 1) }}</b>
    · BMR <b>{{ Math.round(bmr) }}</b> kcal/day
  </p>
</template>
