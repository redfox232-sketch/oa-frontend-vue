<template>
  <div class="page-container">
    <div style="margin-bottom:16px">
      <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">批量审批</h2>
      <p style="font-size:13px;color:var(--text2);margin:4px 0 0">快速处理待审批任务，支持批量通过和拒绝</p>
    </div>

    <!-- KPI 统计 -->
    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-val" style="color:var(--red)">{{ list.length }}</div>
        <div class="kpi-label">待处理总数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--primary)">{{ selectedIds.length }}</div>
        <div class="kpi-label">已选中</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--green)">{{ approvedCount }}</div>
        <div class="kpi-label">本次已通过</div>
      </div>
      <div class="kpi">
        <div class="kpi-val">{{ rejectedCount }}</div>
        <div class="kpi-label">本次已拒绝</div>
      </div>
    </div>

    <div class="card">
      <!-- 批量操作栏 -->
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div style="display:flex;gap:8px;align-items:center">
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
            <input type="checkbox" :checked="isAllSelected" @change="toggleAll" />
            全选
          </label>
          <span style="font-size:12px;color:var(--text2)">已选 {{ selectedIds.length }} 项</span>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary" :disabled="!selectedIds.length || submitting" @click="handleBatchApprove">
            {{ submitting ? '处理中...' : '批量通过' }}
          </button>
          <button class="btn btn-red" :disabled="!selectedIds.length || submitting" @click="handleBatchReject">
            批量拒绝
          </button>
        </div>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:40px"></th>
            <th>任务名称</th>
            <th style="width:100px">申请人</th>
            <th style="width:120px">部门</th>
            <th style="width:100px">业务类型</th>
            <th style="width:160px">提交时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedData" :key="item.taskId" :style="{ opacity: item.handled ? 0.5 : 1 }">
            <td>
              <input type="checkbox" :checked="selectedIds.includes(item.taskId)" @change="toggleItem(item.taskId)" :disabled="item.handled" />
            </td>
            <td>{{ item.taskName }}</td>
            <td>{{ item.applicantName }}</td>
            <td>{{ item.deptName }}</td>
            <td>
              <span :class="bizBadge[item.bizType] || 'badge-blue'">{{ bizTypeText[item.bizType] || item.bizType }}</span>
            </td>
            <td>{{ item.createTime }}</td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="6" class="empty-state">暂无待处理任务</td>
          </tr>
        </tbody>
      </table>
      <div v-if="list.length" class="pagination">
        <span class="page-info">共 {{ list.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button class="active">{{ currentPage }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
      </div>
    </div>

    <!-- 拒绝原因弹窗 -->
    <div v-if="rejectVisible" class="modal-overlay" @click.self="rejectVisible = false">
      <div class="modal-panel" style="max-width:480px">
        <div class="modal-title">
          批量拒绝
          <span style="cursor:pointer;font-size:18px" @click="rejectVisible = false">&times;</span>
        </div>
        <p style="font-size:13px;color:var(--text2);margin:0 0 12px">即将拒绝 {{ selectedIds.length }} 项审批，请填写拒绝原因：</p>
        <textarea v-model="rejectReason" rows="4" placeholder="请填写拒绝原因（必填）"></textarea>
        <div class="modal-footer">
          <button class="btn" @click="rejectVisible = false">取消</button>
          <button class="btn btn-primary" @click="confirmBatchReject" :disabled="submitting">
            {{ submitting ? '提交中...' : '确认拒绝' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { batchApprove } from '@/api/approval-chain'
import { getTodoTasks } from '@/api/workflow'

interface TaskItem {
  taskId: string
  taskName: string
  applicantName: string
  deptName: string
  bizType: string
  createTime: string
  handled?: boolean
}

const loading = ref(false)
const submitting = ref(false)
const rejectVisible = ref(false)
const rejectReason = ref('')
const currentPage = ref(1)
const pageSize = 10
const approvedCount = ref(0)
const rejectedCount = ref(0)

const bizTypeText: Record<string, string> = {
  LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', TRIP: '出差',
}
const bizBadge: Record<string, string> = {
  LEAVE: 'badge-green', EXPENSE: 'badge-purple', OVERTIME: 'badge-gold', HC: 'badge-blue', TRIP: 'badge-cyan',
}

const list = ref<TaskItem[]>([])
const selectedIds = ref<string[]>([])

const totalPages = computed(() => Math.ceil(list.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return list.value.slice(start, start + pageSize)
})

const isAllSelected = computed(() => {
  const available = list.value.filter(i => !i.handled)
  return available.length > 0 && available.every(i => selectedIds.value.includes(i.taskId))
})

function toggleAll() {
  const available = list.value.filter(i => !i.handled)
  if (isAllSelected.value) {
    selectedIds.value = []
  } else {
    selectedIds.value = available.map(i => i.taskId)
  }
}

function toggleItem(taskId: string) {
  const idx = selectedIds.value.indexOf(taskId)
  if (idx === -1) {
    selectedIds.value.push(taskId)
  } else {
    selectedIds.value.splice(idx, 1)
  }
}

async function handleBatchApprove() {
  if (!selectedIds.value.length) return
  if (!confirm(`确认批量通过 ${selectedIds.value.length} 项审批？`)) return
  submitting.value = true
  try {
    await batchApprove({ taskIds: selectedIds.value, action: 'approve' })
    const ids = new Set(selectedIds.value)
    list.value.forEach(i => { if (ids.has(i.taskId)) i.handled = true })
    approvedCount.value += selectedIds.value.length
    toast.success(`已批量通过 ${selectedIds.value.length} 项`)
    selectedIds.value = []
  } catch {
    toast.error('批量通过失败')
  } finally {
    submitting.value = false
  }
}

function handleBatchReject() {
  if (!selectedIds.value.length) return
  rejectReason.value = ''
  rejectVisible.value = true
}

async function confirmBatchReject() {
  if (!rejectReason.value.trim()) { toast.error('请填写拒绝原因'); return }
  submitting.value = true
  try {
    await batchApprove({ taskIds: selectedIds.value, action: 'reject', reason: rejectReason.value })
    const ids = new Set(selectedIds.value)
    list.value.forEach(i => { if (ids.has(i.taskId)) i.handled = true })
    rejectedCount.value += selectedIds.value.length
    toast.success(`已批量拒绝 ${selectedIds.value.length} 项`)
    selectedIds.value = []
    rejectVisible.value = false
  } catch {
    toast.error('批量拒绝失败')
  } finally {
    submitting.value = false
  }
}

async function fetchList() {
  loading.value = true
  try {
    const tasks = await getTodoTasks()
    list.value = tasks.map(t => ({
      taskId: t.taskId,
      taskName: t.taskName,
      applicantName: t.applicantName,
      deptName: t.deptName,
      bizType: t.bizType || 'LEAVE',
      createTime: t.createTime,
      handled: false,
    }))
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
</style>
