<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="toast"
          :class="`toast-${t.type}`"
        >
          {{ t.message }}
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { toastState } from '@/utils/toast'

const toasts = toastState
</script>

<style scoped>
.toast-enter-active { animation: fadeIn 0.3s ease; }
.toast-leave-active { animation: fadeIn 0.3s ease reverse; }
</style>
