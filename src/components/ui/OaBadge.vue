<template>
  <span class="badge" :class="`badge-${color}`">
    <slot />
  </span>
</template>

<script setup lang="ts">
defineProps<{
  color?: 'red' | 'gold' | 'green' | 'blue' | 'purple' | 'gray'
}>()
</script>
