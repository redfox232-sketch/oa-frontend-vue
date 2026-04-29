<template>
  <button
    class="btn"
    :class="[
      type && `btn-${type}`,
      size === 'sm' && 'btn-sm',
      block && 'btn-block',
    ]"
    :disabled="disabled || loading"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="btn-spinner" />
    <slot />
  </button>
</template>

<script setup lang="ts">
defineProps<{
  type?: 'primary' | 'red' | 'green' | 'ghost' | 'gold' | 'blue'
  size?: 'sm' | 'default'
  disabled?: boolean
  loading?: boolean
  block?: boolean
}>()

defineEmits<{ click: [e: MouseEvent] }>()
</script>

<style scoped>
.btn-block { width: 100%; }
.btn-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
