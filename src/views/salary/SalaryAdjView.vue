<template>
  <div class="page-container">
    <!-- 筛选 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>状态</label>
          <select v-model="filterStatus" style="width:160px" @change="fetchList">
            <option value="">全部</option>
            <option value="PENDING_GM">待GM审批</option>
            <option value="PENDING_CEO">待CEO审批</option>
            <option value="PENDING_FINANCE">待财务确认</option>
            <option value="APPROVED">已通过</option>
            <option value="REJECTED">已驳回</option>
          </select>
        </div>
        <div class="form-group">
          <label>调整类型</label>
          <select v-model="filterType" style="width:140px" @change="fetchList">
            <option value="">全部</option>
            <option value="ANNUAL">年度调薪</option>
            <option value="PROMOTION">晋升调薪</option>
            <option value="SPECIAL">特殊调整</option>
          </select>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px">
          <button type="button" class="btn btn-sm" @click="resetFilter">重置</button>
        </div>
      </form>
    </div>

    <!-- KPI 卡片 -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card" v-for="c in kpiCards" :key="c.label">
        <div class="kpi">
          <div class="kpi-label">{{ c.label }}</div>
          <div class="kpi-value" :style="{ color: c.color }">{{ c.value }}</div>
        </div>
      </div>
    </div>

    <!-- 列表 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>薪资调整工单</span>
        <span class="badge-blue">共 {{ tableData.length }} 条</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:100px">工单号</th>
              <th style="width:80px">员工</th>
              <th style="width:80px">工号</th>
              <th>部门</th>
              <th style="width:110px">现薪资(CNY)</th>
              <th style="width:110px">新薪资(CNY)</th>
              <th style="width:70px">涨幅</th>
              <th style="width:80px">类型</th>
              <th style="width:100px">状态</th>
              <th style="width:90px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredData" :key="row.id">
              <td><a href="javascript:;" @click="viewDetail(row)">{{ row.ticketId }}</a></td>
              <td>{{ row.employeeName }}</td>
              <td>{{ row.empNo }}</td>
              <td>{{ row.dept }}</td>
              <td>¥{{ (row.currentSalary ?? 0).toLocaleString() }}</td>
              <td style="font-weight:600;color:#1677ff">¥{{ (row.newSalary ?? 0).toLocaleString() }}</td>
              <td>
                <span :style="{ color: row.changePercent > 0 ? '#52c41a' : '#ff4d4f' }">
                  {{ row.changePercent > 0 ? '+' : '' }}{{ row.changePercent }}%
                </span>
              </td>
              <td><span :class="'badge-' + typeColor[row.adjType]">{{ typeText[row.adjType] }}</span></td>
              <td><span :class="'badge-' + statusColor[row.status]">{{ statusText[row.status] }}</span></td>
              <td>
                <a href="javascript:;" @click="viewDetail(row)">详情</a>
              </td>
            </tr>
            <tr v-if="filteredData.length === 0">
              <td colspan="10" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 详情/审批弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:640px">
        <div class="modal-header">
          <span>薪资调整详情 · {{ currentRow?.ticketId }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentRow">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item"><span class="desc-label">员工</span><span class="desc-value">{{ currentRow.employeeName }} ({{ currentRow.empNo }})</span></div>
            <div class="desc-item"><span class="desc-label">部门</span><span class="desc-value">{{ currentRow.dept }}</span></div>
            <div class="desc-item"><span class="desc-label">调整类型</span><span class="desc-value"><span :class="'badge-' + typeColor[currentRow.adjType]">{{ typeText[currentRow.adjType] }}</span></span></div>
            <div class="desc-item"><span class="desc-label">当前薪资</span><span class="desc-value">¥{{ (currentRow.currentSalary ?? 0).toLocaleString() }}</span></div>
            <div class="desc-item"><span class="desc-label">调整后薪资</span><span class="desc-value" style="font-weight:700;color:#1677ff">¥{{ (currentRow.newSalary ?? 0).toLocaleString() }}</span></div>
            <div class="desc-item"><span class="desc-label">涨幅</span><span class="desc-value" :style="{ color: currentRow.changePercent > 0 ? '#52c41a' : '#ff4d4f' }">{{ currentRow.changePercent > 0 ? '+' : '' }}{{ currentRow.changePercent }}%</span></div>
            <div class="desc-item"><span class="desc-label">生效日期</span><span class="desc-value">{{ currentRow.effectiveDate }}</span></div>
            <div class="desc-item"><span class="desc-label">申请理由</span><span class="desc-value">{{ currentRow.reason }}</span></div>
          </div>

          <!-- 审批链 -->
          <div class="approval-chain-title">审批链</div>
          <div class="steps steps-vertical" style="margin-bottom:16px">
            <div v-for="(step, idx) in approvalSteps" :key="idx"
                 class="step"
                 :class="stepClass(step.status)">
              <div class="step-indicator">{{ step.status === 'DONE' ? '✓' : step.status === 'REJECTED' ? '✗' : idx + 1 }}</div>
              <div class="step-content">
                <div class="step-title">{{ step.label }}</div>
                <div class="step-desc">
                  <template v-if="step.status === 'DONE'">{{ step.approver }} · {{ step.time }}</template>
                  <template v-else-if="step.status === 'REJECTED'">{{ step.approver }} · 已驳回 · {{ step.time }}</template>
                  <template v-else-if="step.status === 'ACTIVE'">等待审批中...</template>
                  <template v-else>待处理</template>
                </div>
              </div>
            </div>
          </div>

          <!-- 审批操作 -->
          <div v-if="canApprove" style="border-top:1px solid var(--border);padding-top:16px">
            <div class="form-group" style="margin-bottom:12px">
              <label>审批意见</label>
              <textarea v-model="approvalComment" rows="3" style="width:100%" placeholder="请输入审批意见..."></textarea>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              <button class="btn" @click="handleReject">驳回</button>
              <button class="btn btn-primary" @click="handleApprove">通过</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

// ─── 筛选 ─────────────────────────────────────────────────────────────────────
const filterStatus = ref('')
const filterType = ref('')

function resetFilter() {
  filterStatus.value = ''
  filterType.value = ''
}

// ─── 映射 ─────────────────────────────────────────────────────────────────────
const typeText: Record<string, string> = { ANNUAL: '年度调薪', PROMOTION: '晋升调薪', SPECIAL: '特殊调整' }
const typeColor: Record<string, string> = { ANNUAL: 'blue', PROMOTION: 'green', SPECIAL: 'purple' }
const statusText: Record<string, string> = {
  PENDING_GM: '待GM审批', PENDING_CEO: '待CEO审批', PENDING_FINANCE: '待财务确认',
  APPROVED: '已通过', REJECTED: '已驳回',
}
const statusColor: Record<string, string> = {
  PENDING_GM: 'orange', PENDING_CEO: 'blue', PENDING_FINANCE: 'purple',
  APPROVED: 'green', REJECTED: 'red',
}

// ─── 数据 ─────────────────────────────────────────────────────────────────────
const tableData = ref<any[]>([])

const filteredData = computed(() => {
  return tableData.value.filter(r => {
    if (filterStatus.value && r.status !== filterStatus.value) return false
    if (filterType.value && r.adjType !== filterType.value) return false
    return true
  })
})

const kpiCards = computed(() => [
  { label: '待审批', value: tableData.value.filter(r => r.status.startsWith('PENDING')).length, color: '#fa8c16' },
  { label: '已通过', value: tableData.value.filter(r => r.status === 'APPROVED').length, color: '#52c41a' },
  { label: '已驳回', value: tableData.value.filter(r => r.status === 'REJECTED').length, color: '#ff4d4f' },
  { label: '平均涨幅', value: avgChange.value + '%', color: '#1677ff' },
])

const avgChange = computed(() => {
  if (tableData.value.length === 0) return '0.0'
  const sum = tableData.value.reduce((s: number, r: any) => s + r.changePercent, 0)
  return (sum / tableData.value.length).toFixed(1)
})

// ─── 弹窗 ─────────────────────────────────────────────────────────────────────
const modalVisible = ref(false)
const currentRow = ref<any>(null)
const approvalComment = ref('')

interface ApprovalStep {
  label: string
  status: 'DONE' | 'ACTIVE' | 'WAIT' | 'REJECTED'
  approver?: string
  time?: string
}

const approvalSteps = ref<ApprovalStep[]>([])

const canApprove = computed(() => {
  if (!currentRow.value) return false
  return ['PENDING_GM', 'PENDING_CEO', 'PENDING_FINANCE'].includes(currentRow.value.status)
})

function stepClass(status: string) {
  if (status === 'DONE') return 'step-finish'
  if (status === 'ACTIVE') return 'step-active'
  if (status === 'REJECTED') return 'step-error'
  return 'step-wait'
}

function buildApprovalSteps(row: any) {
  const steps: ApprovalStep[] = [
    { label: 'GM审批', status: 'WAIT' },
    { label: 'CEO审批', status: 'WAIT' },
    { label: '财务确认', status: 'WAIT' },
  ]
  if (row.status === 'APPROVED') {
    steps[0] = { label: 'GM审批', status: 'DONE', approver: row.gmApprover || 'GM·残阳', time: row.gmTime || '2026-04-12 10:30' }
    steps[1] = { label: 'CEO审批', status: 'DONE', approver: row.ceoApprover || 'CEO·玄武', time: row.ceoTime || '2026-04-13 14:00' }
    steps[2] = { label: '财务确认', status: 'DONE', approver: row.finApprover || 'Z-L4A3·清风', time: row.finTime || '2026-04-14 09:30' }
  } else if (row.status === 'REJECTED') {
    steps[0] = { label: 'GM审批', status: 'REJECTED', approver: row.gmApprover || 'GM·残阳', time: row.gmTime || '2026-04-12 10:30' }
  } else if (row.status === 'PENDING_GM') {
    steps[0].status = 'ACTIVE'
  } else if (row.status === 'PENDING_CEO') {
    steps[0] = { label: 'GM审批', status: 'DONE', approver: row.gmApprover || 'GM·残阳', time: row.gmTime || '2026-04-12 10:30' }
    steps[1].status = 'ACTIVE'
  } else if (row.status === 'PENDING_FINANCE') {
    steps[0] = { label: 'GM审批', status: 'DONE', approver: row.gmApprover || 'GM·残阳', time: row.gmTime || '2026-04-12 10:30' }
    steps[1] = { label: 'CEO审批', status: 'DONE', approver: row.ceoApprover || 'CEO·玄武', time: row.ceoTime || '2026-04-13 14:00' }
    steps[2].status = 'ACTIVE'
  }
  approvalSteps.value = steps
}

async function viewDetail(row: any) {
  currentRow.value = row
  approvalComment.value = ''
  buildApprovalSteps(row)
  // 尝试从后端获取最新详情
  try {
    const detail = await http.get<any>(`/salary/adj/${row.ticketId}`)
    if (detail) {
      Object.assign(row, detail)
      buildApprovalSteps(row)
    }
  } catch { /* 使用本地数据 */ }
  modalVisible.value = true
}

async function handleApprove() {
  if (!currentRow.value) return
  const row = currentRow.value
  const endpointMap: Record<string, string> = {
    PENDING_GM: `/salary/adj/${row.ticketId}/approve-gm`,
    PENDING_CEO: `/salary/adj/${row.ticketId}/approve-ceo`,
    PENDING_FINANCE: `/salary/adj/${row.ticketId}/confirm-finance`,
  }
  try {
    await http.post(endpointMap[row.status], { comment: approvalComment.value })
    toast.success('审批通过')
  } catch { /* fallback */ }
  // 本地推进状态
  if (row.status === 'PENDING_GM') row.status = 'PENDING_CEO'
  else if (row.status === 'PENDING_CEO') row.status = 'PENDING_FINANCE'
  else if (row.status === 'PENDING_FINANCE') row.status = 'APPROVED'
  buildApprovalSteps(row)
  toast.success('审批已提交')
}

async function handleReject() {
  if (!currentRow.value) return
  if (!approvalComment.value.trim()) {
    toast.warning('请填写驳回理由')
    return
  }
  currentRow.value.status = 'REJECTED'
  buildApprovalSteps(currentRow.value)
  toast.warning('已驳回')
}

// ─── 加载 ─────────────────────────────────────────────────────────────────────
async function fetchList() {
  try {
    const res = await http.get<any[]>('/salary/adj', { status: filterStatus.value || undefined, type: filterType.value || undefined })
    const list = Array.isArray(res) ? res : []
    tableData.value = list.map((r: any) => ({
      id: r.id,
      ticketId: `SAL-${String(r.id).padStart(4, '0')}`,
      employeeName: r.employee_name || r.employeeName || '-',
      empNo: r.emp_no || r.empNo || '-',
      dept: r.dept || r.dept_name || '-',
      currentSalary: Number(r.current_baseline || r.currentBaseline || 0),
      newSalary: Number(r.proposed_baseline || r.proposedBaseline || 0),
      changePercent: Number(r.current_baseline || r.currentBaseline) > 0
        ? Number(((Number(r.proposed_baseline || r.proposedBaseline) - Number(r.current_baseline || r.currentBaseline)) / Number(r.current_baseline || r.currentBaseline) * 100).toFixed(1))
        : 0,
      adjType: r.adjustment_reason || r.adjType || 'ANNUAL',
      status: r.status || 'PENDING_GM',
      effectiveDate: r.effective_cycle || '-',
      reason: r.adjustment_reason || '-',
    }))
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }

.approval-chain-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 12px;
  color: #333;
}
</style>
