<template>
  <div class="pagination">
    <button :disabled="current <= 1" @click="go(current - 1)">&lt;</button>
    <template v-for="p in pages" :key="p">
      <span v-if="p === '...'" class="page-info">...</span>
      <button v-else :class="{ active: p === current }" @click="go(p as number)">{{ p }}</button>
    </template>
    <button :disabled="current >= totalPages" @click="go(current + 1)">&gt;</button>
    <span class="page-info">共 {{ total }} 条</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  current: number
  pageSize: number
  total: number
}>()

const emit = defineEmits<{
  'update:current': [page: number]
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const pages = computed(() => {
  const tp = totalPages.value
  const c = props.current
  if (tp <= 7) return Array.from({ length: tp }, (_, i) => i + 1)
  const result: (number | string)[] = [1]
  if (c > 3) result.push('...')
  for (let i = Math.max(2, c - 1); i <= Math.min(tp - 1, c + 1); i++) result.push(i)
  if (c < tp - 2) result.push('...')
  result.push(tp)
  return result
})

function go(page: number) {
  if (page >= 1 && page <= totalPages.value && page !== props.current) {
    emit('update:current', page)
  }
}
</script>
