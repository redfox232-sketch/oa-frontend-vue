<template>
  <div class="form-group">
    <label v-if="label">
      {{ label }}
      <span v-if="required" style="color: var(--red)"> *</span>
    </label>
    <slot />
    <div v-if="error" class="field-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label?: string
  required?: boolean
  error?: string
}>()
</script>

<style scoped>
.field-error {
  font-size: 12px;
  color: var(--red);
  margin-top: 4px;
}
</style>
