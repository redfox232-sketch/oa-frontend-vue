<template>
  <div class="page-container">
    <div style="margin-bottom:16px">
      <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">出差申请</h2>
      <p style="font-size:13px;color:var(--text2);margin:4px 0 0">发起出差审批，追踪差旅费用</p>
    </div>

    <div class="grid-layout">
      <!-- 申请表单 -->
      <div class="card" style="margin-bottom:0">
        <div class="card-title">发起出差申请</div>
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label>目的地 <span class="text-red">*</span></label>
            <input v-model="form.destination" placeholder="请输入出差目的地" required />
          </div>
          <div class="grid-2col" style="gap:12px">
            <div class="form-group">
              <label>出发日期 <span class="text-red">*</span></label>
              <input type="date" v-model="form.startDate" @change="onDateChange" required />
            </div>
            <div class="form-group">
              <label>返回日期 <span class="text-red">*</span></label>
              <input type="date" v-model="form.endDate" @change="onDateChange" :min="form.startDate" required />
            </div>
          </div>
          <div class="form-group">
            <label>出差天数</label>
            <input type="number" :value="form.days" disabled />
          </div>
          <div class="form-group">
            <label>出差目的 <span class="text-red">*</span></label>
            <textarea v-model="form.purpose" rows="3" placeholder="请详细描述出差目的" required></textarea>
          </div>
          <div class="form-group">
            <label>预计费用（元） <span class="text-red">*</span></label>
            <input type="number" v-model.number="form.estimatedCost" min="0" step="0.01" placeholder="预估总费用" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交申请' }}
          </button>
        </form>
      </div>

      <!-- 历史记录 -->
      <div class="card" style="margin-bottom:0">
        <div class="card-title" style="justify-content:space-between">
          我的出差记录
          <a @click="loadRecords" style="cursor:pointer;color:var(--primary);font-size:13px;font-weight:500">刷新</a>
        </div>
        <div v-if="tableLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th>申请编号</th>
              <th>目的地</th>
              <th>出发</th>
              <th>返回</th>
              <th style="width:60px">天数</th>
              <th>费用(元)</th>
              <th style="width:90px">状态</th>
              <th style="width:70px">进度</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedRecords" :key="record.id">
              <td class="truncate" style="max-width:120px">{{ record.applyNo }}</td>
              <td>{{ record.destination }}</td>
              <td>{{ record.startDate }}</td>
              <td>{{ record.endDate }}</td>
              <td>{{ record.days }}</td>
              <td>{{ record.estimatedCost }}</td>
              <td><span :class="statusBadgeClass(record.status)">{{ statusLabel(record.status) }}</span></td>
              <td>
                <button v-if="record.processInstanceId" class="btn btn-sm" @click="showHistory(record.processInstanceId)">进度</button>
              </td>
            </tr>
            <tr v-if="!records.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
        <div v-if="records.length" class="pagination">
          <span class="page-info">共 {{ records.length }} 条</span>
          <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
          <button class="active">{{ currentPage }}</button>
          <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
        </div>
      </div>
    </div>

    <!-- 审批历史 Modal -->
    <div v-if="historyVisible" class="modal-overlay" @click.self="historyVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          审批进度
          <span style="cursor:pointer;font-size:18px" @click="historyVisible = false">&times;</span>
        </div>
        <div v-if="historyLoading" class="empty-state">加载中...</div>
        <template v-else>
          <div v-if="historyList.length" class="timeline">
            <div v-for="(step, idx) in historyList" :key="idx" class="timeline-item">
              <div class="timeline-dot" :style="{ background: stepColorVal(step.status) }"></div>
              <div class="timeline-body">
                <div style="font-weight:600">{{ step.stepName }}</div>
                <div style="font-size:12px;color:#888">{{ step.activatedAt?.slice(0, 16) }}</div>
                <div v-if="step.comment" style="margin-top:4px;color:#555">{{ step.comment }}</div>
              </div>
            </div>
          </div>
          <div v-else class="empty-state">暂无审批记录</div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import dayjs from 'dayjs'
import {
  applyTrip, getMyTripRecords, getApprovalHistory,
  type TripRecord, type ApprovalHistory,
} from '@/api/workflow'

const submitting = ref(false)
const tableLoading = ref(false)
const records = ref<TripRecord[]>([])
const currentPage = ref(1)
const pageSize = 8

const form = reactive({
  destination: '',
  startDate: '',
  endDate: '',
  days: 0,
  purpose: '',
  estimatedCost: 0,
})

function onDateChange() {
  if (form.startDate && form.endDate) {
    form.days = dayjs(form.endDate).diff(dayjs(form.startDate), 'day') + 1
  }
}

async function handleSubmit() {
  if (!form.destination || !form.startDate || !form.endDate || !form.purpose || !form.estimatedCost) {
    toast.error('请填写所有必填项')
    return
  }
  submitting.value = true
  try {
    await applyTrip({
      destination: form.destination,
      startDate: form.startDate,
      endDate: form.endDate,
      days: form.days,
      purpose: form.purpose,
      estimatedCost: form.estimatedCost,
    })
    toast.success('出差申请已提交，等待审批')
    Object.assign(form, { destination: '', startDate: '', endDate: '', days: 0, purpose: '', estimatedCost: 0 })
    loadRecords()
  } catch {
    // 错误由拦截器处理
  } finally {
    submitting.value = false
  }
}

const totalPages = computed(() => Math.ceil(records.value.length / pageSize))
const paginatedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return records.value.slice(start, start + pageSize)
})

async function loadRecords() {
  tableLoading.value = true
  try {
    records.value = await getMyTripRecords()
  } catch {
    records.value = []
  } finally {
    tableLoading.value = false
  }
}

function statusLabel(s: string) {
  const m: Record<string, string> = {
    DRAFT: '草稿', PENDING: '审批中', APPROVED: '已批准', REJECTED: '已拒绝', CANCELLED: '已撤回',
  }
  return m[s] ?? s
}
function statusBadgeClass(s: string) {
  const m: Record<string, string> = {
    DRAFT: 'badge-gray', PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red', CANCELLED: 'badge-gray',
  }
  return m[s] ?? 'badge-gray'
}

// ─── 审批历史 ─────────────────────────────────────────────────────────────────
const historyVisible = ref(false)
const historyLoading = ref(false)
const historyList = ref<ApprovalHistory[]>([])

async function showHistory(processInstanceId: string) {
  historyVisible.value = true
  historyLoading.value = true
  try {
    historyList.value = await getApprovalHistory(processInstanceId)
  } catch {
    historyList.value = []
  } finally {
    historyLoading.value = false
  }
}

function stepColorVal(s: string) {
  if (s === 'APPROVED' || s === 'COMPLETED') return 'var(--green)'
  if (s === 'REJECTED') return 'var(--red)'
  if (s === 'ACTIVE') return 'var(--primary)'
  return '#888'
}

onMounted(loadRecords)
</script>

<style scoped>
.page-container { padding: 24px; }
.grid-layout { display: grid; grid-template-columns: 5fr 7fr; gap: 24px; }
.grid-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-body { flex: 1; }
</style>
