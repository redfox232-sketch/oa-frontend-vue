<template>
  <div class="kpi">
    <div class="kpi-val" :style="color ? { color } : {}">{{ value }}</div>
    <div class="kpi-label">{{ label }}</div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  value: string | number
  label: string
  color?: string
}>()
</script>
