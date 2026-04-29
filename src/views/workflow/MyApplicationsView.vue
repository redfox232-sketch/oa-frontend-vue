<template>
  <div class="page-container">
    <div style="margin-bottom:16px">
      <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">我的申请</h2>
      <p style="font-size:13px;color:var(--text2);margin:4px 0 0">查看我发起的所有审批流状态</p>
    </div>

    <div class="card">
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'leave' }" @click="activeTab = 'leave'">请假申请</div>
        <div class="tab" :class="{ active: activeTab === 'trip' }" @click="activeTab = 'trip'">出差申请</div>
        <div class="tab" :class="{ active: activeTab === 'expense' }" @click="activeTab = 'expense'">费用报销</div>
        <div class="tab" :class="{ active: activeTab === 'hc' }" @click="activeTab = 'hc'">HC编制申请</div>
      </div>

      <!-- 请假申请 -->
      <div v-if="activeTab === 'leave'">
        <div v-if="leaveLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th>申请编号</th>
              <th>假期类型</th>
              <th>开始日期</th>
              <th>结束日期</th>
              <th style="width:70px">天数</th>
              <th style="width:100px">状态</th>
              <th>申请时间</th>
              <th style="width:160px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in leaveList" :key="record.id">
              <td>{{ record.applyNo }}</td>
              <td>{{ leaveTypeMap[record.leaveType] || record.leaveType }}</td>
              <td>{{ record.startDate }}</td>
              <td>{{ record.endDate }}</td>
              <td>{{ record.days }}</td>
              <td><span :class="statusBadgeClass(record.status)">{{ statusLabel(record.status) }}</span></td>
              <td>{{ record.createTime?.slice(0, 10) }}</td>
              <td>
                <div style="display:flex;gap:8px">
                  <button v-if="record.status === 'PENDING'" class="btn btn-sm btn-red" @click="cancelLeaveRecord(record)">撤回</button>
                  <button v-if="record.processInstanceId" class="btn btn-sm" @click="showHistory(record.processInstanceId)">审批进度</button>
                </div>
              </td>
            </tr>
            <tr v-if="!leaveList.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
      </div>

      <!-- 出差申请 -->
      <div v-if="activeTab === 'trip'">
        <div v-if="tripLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th>申请编号</th>
              <th>目的地</th>
              <th>开始日期</th>
              <th>结束日期</th>
              <th style="width:70px">天数</th>
              <th>预计费用(元)</th>
              <th style="width:100px">状态</th>
              <th style="width:100px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in tripList" :key="record.id">
              <td>{{ record.applyNo }}</td>
              <td>{{ record.destination }}</td>
              <td>{{ record.startDate }}</td>
              <td>{{ record.endDate }}</td>
              <td>{{ record.days }}</td>
              <td>{{ record.estimatedCost }}</td>
              <td><span :class="statusBadgeClass(record.status)">{{ statusLabel(record.status) }}</span></td>
              <td>
                <button v-if="record.processInstanceId" class="btn btn-sm" @click="showHistory(record.processInstanceId)">审批进度</button>
              </td>
            </tr>
            <tr v-if="!tripList.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
      </div>

      <!-- 费用报销 -->
      <div v-if="activeTab === 'expense'">
        <div v-if="expenseLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th>报销单号</th>
              <th>标题</th>
              <th>类型</th>
              <th>金额</th>
              <th style="width:100px">状态</th>
              <th>申请日期</th>
              <th style="width:140px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in expenseList" :key="record.id">
              <td>{{ record.reportNo }}</td>
              <td class="truncate" style="max-width:200px">{{ record.title }}</td>
              <td>{{ record.reportType }}</td>
              <td>{{ record.totalAmount ?? '-' }} {{ record.currency ?? '' }}</td>
              <td><span :class="expenseStatusBadgeClass(record.status ?? '')">{{ expenseStatusLabel(record.status ?? '') }}</span></td>
              <td>{{ record.applyDate }}</td>
              <td>
                <div style="display:flex;gap:8px">
                  <button v-if="record.status === 'PENDING'" class="btn btn-sm btn-red" @click="withdrawExpense(record)">撤回</button>
                  <button v-if="record.processInstanceId" class="btn btn-sm" @click="showHistory(record.processInstanceId)">审批进度</button>
                </div>
              </td>
            </tr>
            <tr v-if="!expenseList.length"><td colspan="7" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
      </div>

      <!-- HC编制申请 -->
      <div v-if="activeTab === 'hc'">
        <div v-if="hcLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th>工单号</th>
              <th>岗位编号</th>
              <th style="width:70px">序列</th>
              <th style="width:80px">HC数量</th>
              <th style="width:130px">状态</th>
              <th style="width:90px">退回次数</th>
              <th>发起时间</th>
              <th style="width:80px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in hcList" :key="record.id">
              <td>{{ record.appNo }}</td>
              <td>{{ record.positionCode }}</td>
              <td>{{ record.sequenceType }}</td>
              <td>{{ record.hcCount }}</td>
              <td><span :class="hcStatusBadgeClass(record.status)">{{ hcStatusLabel(record.status) }}</span></td>
              <td>{{ record.returnCount }}</td>
              <td>{{ record.createdAt?.slice(0, 10) }}</td>
              <td>
                <button class="btn btn-sm" @click="showHcDetail(record)">详情</button>
              </td>
            </tr>
            <tr v-if="!hcList.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 审批进度 Modal -->
    <div v-if="historyVisible" class="modal-overlay" @click.self="historyVisible = false">
      <div class="modal-panel" style="max-width:640px">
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
                <div class="step-title">{{ step.stepName }}</div>
                <div class="step-meta">
                  <span>{{ step.activatedAt ? step.activatedAt.slice(0, 16) : '' }}</span>
                  <span :class="stepBadgeClass(step.status)" style="margin-left:8px">{{ step.status }}</span>
                </div>
                <div v-if="step.comment" class="step-comment">{{ step.comment }}</div>
              </div>
            </div>
          </div>
          <div v-else class="empty-state">暂无审批记录</div>
        </template>
      </div>
    </div>

    <!-- HC详情 Modal -->
    <div v-if="hcDetailVisible" class="modal-overlay" @click.self="hcDetailVisible = false">
      <div class="modal-panel" style="max-width:520px">
        <div class="modal-title">
          HC申请详情
          <span style="cursor:pointer;font-size:18px" @click="hcDetailVisible = false">&times;</span>
        </div>
        <div v-if="selectedHc" class="descriptions">
          <div class="desc-item"><div class="desc-label">工单号</div><div class="desc-value">{{ selectedHc.appNo }}</div></div>
          <div class="desc-item"><div class="desc-label">申请人</div><div class="desc-value">{{ selectedHc.applicantName }}</div></div>
          <div class="desc-item"><div class="desc-label">部门</div><div class="desc-value">{{ selectedHc.deptName }}</div></div>
          <div class="desc-item"><div class="desc-label">岗位编号</div><div class="desc-value">{{ selectedHc.positionCode }}</div></div>
          <div class="desc-item"><div class="desc-label">序列</div><div class="desc-value">{{ selectedHc.sequenceType }}</div></div>
          <div class="desc-item"><div class="desc-label">HC数量</div><div class="desc-value">{{ selectedHc.hcCount }}</div></div>
          <div class="desc-item" style="grid-column:1/-1">
            <div class="desc-label">状态</div>
            <div class="desc-value"><span :class="hcStatusBadgeClass(selectedHc.status)">{{ hcStatusLabel(selectedHc.status) }}</span></div>
          </div>
          <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">申请理由</div><div class="desc-value">{{ selectedHc.reason }}</div></div>
          <div class="desc-item"><div class="desc-label">退回次数</div><div class="desc-value">{{ selectedHc.returnCount }}</div></div>
          <div class="desc-item"><div class="desc-label">发起时间</div><div class="desc-value">{{ selectedHc.createdAt?.slice(0, 16) }}</div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { toast } from '@/utils/toast'
import {
  getMyLeaveRecords, getMyTripRecords, cancelLeave,
  getApprovalHistory, type LeaveRecord, type TripRecord, type ApprovalHistory
} from '@/api/workflow'
import { getExpenseReports, withdrawExpenseReport, type ExpenseReport } from '@/api/expense'
import { getMyHcApplications, type HcApplication } from '@/api/hc'

const activeTab = ref('leave')

// ─── 请假 ─────────────────────────────────────────────────────────────────────
const leaveLoading = ref(false)
const leaveList = ref<LeaveRecord[]>([])

const leaveTypeMap: Record<string, string> = {
  ANNUAL: '年假', SICK: '病假', PERSONAL: '事假',
  MATERNITY: '产假', MARRIAGE: '婚假', BEREAVEMENT: '丧假',
}

async function loadLeave() {
  leaveLoading.value = true
  try {
    leaveList.value = await getMyLeaveRecords()
  } catch {
    leaveList.value = []
  } finally {
    leaveLoading.value = false
  }
}

async function cancelLeaveRecord(record: LeaveRecord) {
  try {
    await cancelLeave(record.id)
    toast.success('已撤回请假申请')
    loadLeave()
  } catch {
    // 错误由拦截器处理
  }
}

// ─── 出差 ─────────────────────────────────────────────────────────────────────
const tripLoading = ref(false)
const tripList = ref<TripRecord[]>([])

async function loadTrip() {
  tripLoading.value = true
  try {
    tripList.value = await getMyTripRecords()
  } catch {
    tripList.value = []
  } finally {
    tripLoading.value = false
  }
}

// ─── 报销 ─────────────────────────────────────────────────────────────────────
const expenseLoading = ref(false)
const expenseList = ref<ExpenseReport[]>([])

async function loadExpense() {
  expenseLoading.value = true
  try {
    const res = await getExpenseReports({ myOnly: true, page: 1, size: 50 })
    expenseList.value = (res as any).records ?? res as any
  } catch {
    expenseList.value = []
  } finally {
    expenseLoading.value = false
  }
}

async function withdrawExpense(record: ExpenseReport) {
  try {
    await withdrawExpenseReport(record.id!)
    toast.success('已撤回报销申请')
    loadExpense()
  } catch {
    // 错误由拦截器处理
  }
}

// ─── HC申请 ──────────────────────────────────────────────────────────────────
const hcLoading = ref(false)
const hcList = ref<HcApplication[]>([])
const hcDetailVisible = ref(false)
const selectedHc = ref<HcApplication | null>(null)

async function loadHc() {
  hcLoading.value = true
  try {
    hcList.value = await getMyHcApplications()
  } catch {
    hcList.value = []
  } finally {
    hcLoading.value = false
  }
}

function showHcDetail(record: HcApplication) {
  selectedHc.value = record
  hcDetailVisible.value = true
}

// ─── 审批历史 Modal ───────────────────────────────────────────────────────────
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

// ─── 状态映射 ─────────────────────────────────────────────────────────────────
function statusLabel(s: string) {
  const map: Record<string, string> = {
    DRAFT: '草稿', PENDING: '审批中', APPROVED: '已通过', REJECTED: '已拒绝', CANCELLED: '已撤回',
  }
  return map[s] ?? s
}
function statusBadgeClass(s: string) {
  const map: Record<string, string> = {
    DRAFT: 'badge-gray', PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red', CANCELLED: 'badge-gray',
  }
  return map[s] ?? 'badge-gray'
}
function expenseStatusLabel(s: string) {
  const map: Record<string, string> = {
    DRAFT: '草稿', PENDING: '审批中', APPROVED: '已批准', REJECTED: '已拒绝', PAID: '已打款',
  }
  return map[s] ?? s
}
function expenseStatusBadgeClass(s: string) {
  const map: Record<string, string> = {
    DRAFT: 'badge-gray', PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red', PAID: 'badge-blue',
  }
  return map[s] ?? 'badge-gray'
}
function hcStatusLabel(s: string) {
  const map: Record<string, string> = {
    PENDING: '待审批', L5C1_REVIEW: 'L5C1审核中', Z_L5_REVIEW: 'Z-L5审核中',
    APPROVED: '已通过', REJECTED: '已拒绝', HOLD: '已搁置',
  }
  return map[s] ?? s
}
function hcStatusBadgeClass(s: string) {
  const map: Record<string, string> = {
    PENDING: 'badge-blue', L5C1_REVIEW: 'badge-gold', Z_L5_REVIEW: 'badge-gold',
    APPROVED: 'badge-green', REJECTED: 'badge-red', HOLD: 'badge-gold',
  }
  return map[s] ?? 'badge-gray'
}
function stepColorVal(s: string) {
  if (s === 'APPROVED' || s === 'COMPLETED') return 'var(--green)'
  if (s === 'REJECTED') return 'var(--red)'
  if (s === 'ACTIVE') return 'var(--primary)'
  return '#888'
}
function stepBadgeClass(s: string) {
  if (s === 'APPROVED' || s === 'COMPLETED') return 'badge-green'
  if (s === 'REJECTED') return 'badge-red'
  if (s === 'ACTIVE') return 'badge-blue'
  return 'badge-gray'
}

// ─── Tab 切换懒加载 ────────────────────────────────────────────────────────────
watch(activeTab, (tab) => {
  if (tab === 'leave' && !leaveList.value.length) loadLeave()
  if (tab === 'trip' && !tripList.value.length) loadTrip()
  if (tab === 'expense' && !expenseList.value.length) loadExpense()
  if (tab === 'hc' && !hcList.value.length) loadHc()
})

onMounted(() => loadLeave())
</script>

<style scoped>
.page-container {
  padding: 24px;
}
.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-body { flex: 1; }
.step-title { font-weight: 600; font-size: 14px; }
.step-meta { font-size: 12px; color: #888; margin-top: 2px; }
.step-comment {
  margin-top: 4px;
  font-size: 13px;
  color: #555;
  background: var(--bg3);
  padding: 4px 8px;
  border-radius: 4px;
}
</style>
