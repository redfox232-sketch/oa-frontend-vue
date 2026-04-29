<template>
  <div class="steps">
    <div
      v-for="(step, idx) in steps"
      :key="idx"
      class="step"
      :class="{ active: idx === current, done: idx < current }"
    >
      <span class="step-number">{{ idx < current ? '✓' : idx + 1 }}</span>
      <span>{{ step }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  steps: string[]
  current: number
}>()
</script>
