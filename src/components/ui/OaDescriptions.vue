<template>
  <div class="descriptions">
    <div v-for="item in items" :key="item.label" class="desc-item">
      <div class="desc-label">{{ item.label }}</div>
      <div class="desc-value">
        <slot :name="item.key" :value="item.value">{{ item.value ?? '-' }}</slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface DescItem {
  key: string
  label: string
  value?: string | number
}

defineProps<{
  items: DescItem[]
}>()
</script>
