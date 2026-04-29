<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="handleClose">
      <div class="modal-panel" :style="width ? { maxWidth: width } : {}">
        <div class="modal-title">
          <span>{{ title }}</span>
          <span class="modal-close" @click="handleClose">&times;</span>
        </div>
        <slot />
        <div v-if="$slots.footer" class="modal-footer">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
  title: string
  width?: string
  closable?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function handleClose() {
  if (props.closable === false) return
  emit('update:modelValue', false)
}
</script>

<style scoped>
.modal-close {
  font-size: 22px;
  cursor: pointer;
  color: var(--text2);
  line-height: 1;
  transition: color 0.15s;
}
.modal-close:hover { color: var(--text); }
</style>
