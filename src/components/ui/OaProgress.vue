<template>
  <div class="progress-bar">
    <div
      class="progress-fill"
      :style="{ width: `${percent}%`, background: color || 'var(--primary)' }"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  percent: number
  color?: string
}>()
</script>
