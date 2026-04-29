<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-overlay" @click.self="handleCancel">
      <div class="modal-panel" style="max-width: 400px">
        <div class="modal-title">{{ title }}</div>
        <p style="font-size: 13px; color: var(--text3); margin-bottom: 0">{{ message }}</p>
        <div class="modal-footer">
          <button class="btn" @click="handleCancel">取消</button>
          <button class="btn btn-red" :disabled="loading" @click="handleConfirm">
            {{ confirmText || '确认' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean
  title: string
  message: string
  confirmText?: string
  loading?: boolean
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
  'update:visible': [v: boolean]
}>()

function handleConfirm() { emit('confirm') }
function handleCancel() {
  emit('cancel')
  emit('update:visible', false)
}
</script>
