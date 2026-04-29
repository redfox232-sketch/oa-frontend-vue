<template>
  <div class="card" :class="{ 'card-no-hover': noHover }">
    <div v-if="title || $slots.title" class="card-title">
      <slot name="title">{{ title }}</slot>
      <slot name="extra" />
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title?: string
  noHover?: boolean
}>()
</script>

<style scoped>
.card-no-hover:hover { box-shadow: var(--shadow-sm); }
</style>
