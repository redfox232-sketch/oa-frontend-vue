<template>
  <div class="tabs">
    <div
      v-for="tab in tabs"
      :key="tab.key"
      class="tab"
      :class="{ active: modelValue === tab.key }"
      @click="$emit('update:modelValue', tab.key)"
    >
      {{ tab.label }}
      <span v-if="tab.badge" class="tab-badge">{{ tab.badge }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface TabItem {
  key: string
  label: string
  badge?: string | number
}

defineProps<{
  tabs: TabItem[]
  modelValue: string
}>()

defineEmits<{
  'update:modelValue': [key: string]
}>()
</script>

<style scoped>
.tab-badge {
  background: var(--red);
  color: #fff;
  font-size: 10px;
  padding: 0 6px;
  border-radius: 8px;
  margin-left: 6px;
}
</style>
