<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content: space-between">
        <span>消息通知</span>
        <div style="display:flex;gap:8px;align-items:center">
          <button
            class="btn btn-sm"
            :class="unreadOnly ? 'btn-primary' : 'btn-ghost'"
            @click="unreadOnly = !unreadOnly; fetchList()"
          >
            {{ unreadOnly ? '仅未读' : '全部' }}
          </button>
          <button class="btn btn-sm" :disabled="marking" @click="handleMarkAll">
            {{ marking ? '处理中...' : '全部已读' }}
          </button>
        </div>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="notifications.length === 0" class="empty-state">
        <div class="empty-icon">📭</div>
        暂无通知
      </div>
      <div v-else>
        <div
          v-for="item in notifications"
          :key="item.id"
          class="notice-item"
          :style="{ background: item.isRead ? 'transparent' : 'var(--primary-light, #f0f7ff)' }"
        >
          <div
            class="notice-dot"
            :style="{ background: item.isRead ? '#d9d9d9' : '#1677ff' }"
          ></div>
          <div class="notice-body">
            <div style="display:flex;align-items:center;gap:8px">
              <span :class="'badge-' + typeBadge[item.type]">{{ typeText[item.type] }}</span>
              <span :style="{ fontWeight: item.isRead ? 'normal' : '600' }">{{ item.title }}</span>
            </div>
            <div style="color:#666;font-size:13px;margin-top:4px">{{ item.content }}</div>
            <div style="color:#999;font-size:12px;margin-top:4px">{{ item.createdAt }}</div>
          </div>
        </div>
      </div>

      <OaPagination
        v-if="total > 0"
        :current="page"
        :page-size="20"
        :total="total"
        @update:current="onPageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { OaPagination } from '@/components/ui'
import { getMyNotifications, markAllAsRead } from '@/api/notice'
import type { MsgNotification } from '@/api/notice'

const loading = ref(false)
const marking = ref(false)
const unreadOnly = ref(false)
const page = ref(1)
const total = ref(0)
const notifications = ref<MsgNotification[]>([])

const typeBadge: Record<string, string> = {
  SYSTEM: 'blue', WORKFLOW: 'green', PERF: 'gold', SALARY: 'purple', ALERT: 'red',
}
const typeText: Record<string, string> = {
  SYSTEM: '系统', WORKFLOW: '审批', PERF: '绩效', SALARY: '薪酬', ALERT: '告警',
}

async function fetchList() {
  loading.value = true
  try {
    const result = await getMyNotifications({ page: page.value, size: 20, unreadOnly: unreadOnly.value })
    notifications.value = result.records
    total.value = result.total
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function onPageChange(p: number) {
  page.value = p
  fetchList()
}

async function handleMarkAll() {
  marking.value = true
  try {
    await markAllAsRead()
    toast.success('已全部标为已读')
    await fetchList()
  } catch {
    toast.error('操作失败')
  } finally {
    marking.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container {
  padding: 0;
}

.notice-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 6px;
  margin-bottom: 4px;
  transition: background 0.15s;
}

.notice-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 8px;
  flex-shrink: 0;
}

.notice-body {
  flex: 1;
  min-width: 0;
}
</style>
