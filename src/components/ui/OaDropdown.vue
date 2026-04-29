<template>
  <div class="dropdown" ref="dropdownRef">
    <div @click="open = !open">
      <slot name="trigger" />
    </div>
    <div v-if="open" class="dropdown-menu">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const open = ref(false)
const dropdownRef = ref<HTMLElement>()

function handleClickOutside(e: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => document.addEventListener('click', handleClickOutside))
onUnmounted(() => document.removeEventListener('click', handleClickOutside))

defineExpose({ close: () => { open.value = false } })
</script>
