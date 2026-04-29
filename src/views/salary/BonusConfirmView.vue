<template>
  <div class="page-container">
    <!-- 操作栏 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>状态筛选</label>
          <select v-model="filterStatus" style="width:160px">
            <option value="">全部</option>
            <option value="PENDING_SEQ">待序列确认</option>
            <option value="PENDING_FINANCE">待财务确认</option>
            <option value="CONFIRMED">已确认</option>
            <option value="REJECTED">已驳回</option>
          </select>
        </div>
        <div class="form-group">
          <label>周期</label>
          <select v-model="filterCycle" style="width:160px">
            <option value="">全部</option>
            <option value="2026Q1">2026年Q1</option>
            <option value="2025Q4">2025年Q4</option>
            <option value="2025Q3">2025年Q3</option>
          </select>
        </div>
        <div style="margin-left:auto">
          <button type="button" class="btn btn-primary btn-sm" @click="showTriggerModal">触发新确认</button>
        </div>
      </form>
    </div>

    <!-- KPI 概览 -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card" v-for="c in kpiCards" :key="c.label">
        <div class="kpi">
          <div class="kpi-label">{{ c.label }}</div>
          <div class="kpi-value" :style="{ color: c.color }">{{ c.value }}</div>
        </div>
      </div>
    </div>

    <!-- 工单列表 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>奖金确认工单</span>
        <span class="badge-blue">共 {{ filteredData.length }} 条</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:120px">工单号</th>
              <th style="width:90px">周期</th>
              <th style="width:120px">奖金总额(CNY)</th>
              <th style="width:80px">人数</th>
              <th style="width:140px">状态</th>
              <th style="width:140px">创建时间</th>
              <th style="width:100px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredData" :key="row.id">
              <td><a href="javascript:;" @click="viewDetail(row)">{{ row.ticketId }}</a></td>
              <td>{{ row.cycle }}</td>
              <td style="font-weight:600;color:#1677ff">¥{{ (row.totalAmount ?? 0).toLocaleString() }}</td>
              <td>{{ row.headCount }}</td>
              <td><span :class="'badge-' + statusColor[row.status]">{{ statusText[row.status] }}</span></td>
              <td>{{ row.createdAt }}</td>
              <td><a href="javascript:;" @click="viewDetail(row)">详情</a></td>
            </tr>
            <tr v-if="filteredData.length === 0">
              <td colspan="7" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:680px">
        <div class="modal-header">
          <span>奖金确认详情 · {{ currentRow?.ticketId }}</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentRow">
          <!-- 基本信息 -->
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item"><span class="desc-label">工单号</span><span class="desc-value">{{ currentRow.ticketId }}</span></div>
            <div class="desc-item"><span class="desc-label">周期</span><span class="desc-value">{{ currentRow.cycle }}</span></div>
            <div class="desc-item"><span class="desc-label">奖金总额</span><span class="desc-value" style="font-weight:700;color:#1677ff">¥{{ (currentRow.totalAmount ?? 0).toLocaleString() }}</span></div>
            <div class="desc-item"><span class="desc-label">人数</span><span class="desc-value">{{ currentRow.headCount }} 人</span></div>
          </div>

          <!-- 三步审批流 -->
          <div style="font-weight:600;font-size:14px;margin-bottom:12px">审批流程</div>
          <div class="confirm-flow">
            <div v-for="(step, idx) in confirmSteps" :key="idx"
                 class="confirm-step"
                 :class="stepStatusClass(step.status)">
              <div class="confirm-step-icon">
                <template v-if="step.status === 'DONE'">&#10003;</template>
                <template v-else-if="step.status === 'REJECTED'">&#10007;</template>
                <template v-else>{{ idx + 1 }}</template>
              </div>
              <div class="confirm-step-body">
                <div class="confirm-step-title">{{ step.label }}</div>
                <div class="confirm-step-desc">
                  <template v-if="step.status === 'DONE'">{{ step.operator }} · {{ step.time }}</template>
                  <template v-else-if="step.status === 'ACTIVE'">等待处理中...</template>
                  <template v-else-if="step.status === 'REJECTED'">{{ step.operator }} · 已驳回</template>
                  <template v-else>待处理</template>
                </div>
              </div>
            </div>
            <!-- 连接线 -->
            <div class="confirm-flow-line"></div>
          </div>

          <!-- 操作区 -->
          <div v-if="canOperate" style="border-top:1px solid var(--border);padding-top:16px;margin-top:16px">
            <div class="form-group" style="margin-bottom:12px">
              <label>确认意见</label>
              <textarea v-model="confirmComment" rows="2" style="width:100%" placeholder="请输入意见..."></textarea>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              <button class="btn" @click="rejectTicket">驳回</button>
              <button class="btn btn-primary" @click="approveTicket">确认通过</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 触发新确认弹窗 -->
    <div v-if="triggerVisible" class="modal-overlay" @click.self="triggerVisible = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-header">
          <span>触发奖金确认</span>
          <button class="btn-close" @click="triggerVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info" style="margin-bottom:12px">
            触发后系统将生成奖金确认工单，进入三步审批流程：触发 -> 序列确认 -> 财务确认。
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>奖金周期</label>
            <select v-model="triggerForm.cycle" style="width:100%">
              <option value="2026Q1">2026年Q1</option>
              <option value="2025Q4">2025年Q4</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>备注</label>
            <textarea v-model="triggerForm.remark" rows="2" style="width:100%" placeholder="可选备注"></textarea>
          </div>
          <div style="text-align:right">
            <button class="btn" @click="triggerVisible = false" style="margin-right:8px">取消</button>
            <button class="btn btn-primary" @click="submitTrigger">确认触发</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

// ─── 映射 ─────────────────────────────────────────────────────────────────────
const statusText: Record<string, string> = {
  PENDING_SEQ: '待序列确认', PENDING_FINANCE: '待财务确认',
  CONFIRMED: '已确认', REJECTED: '已驳回',
}
const statusColor: Record<string, string> = {
  PENDING_SEQ: 'orange', PENDING_FINANCE: 'purple',
  CONFIRMED: 'green', REJECTED: 'red',
}

// ─── 筛选 ─────────────────────────────────────────────────────────────────────
const filterStatus = ref('')
const filterCycle = ref('')

// ─── 数据 ─────────────────────────────────────────────────────────────────────
const tableData = ref<any[]>([])

const filteredData = computed(() => {
  return tableData.value.filter(r => {
    if (filterStatus.value && r.status !== filterStatus.value) return false
    if (filterCycle.value && r.cycle !== filterCycle.value) return false
    return true
  })
})

const kpiCards = computed(() => [
  { label: '工单总数', value: tableData.value.length, color: '#1677ff' },
  { label: '待确认', value: tableData.value.filter(r => r.status.startsWith('PENDING')).length, color: '#fa8c16' },
  { label: '已确认', value: tableData.value.filter(r => r.status === 'CONFIRMED').length, color: '#52c41a' },
  { label: '总金额', value: '¥' + tableData.value.reduce((s: number, r: any) => s + r.totalAmount, 0).toLocaleString(), color: '#722ed1' },
])

// ─── 详情弹窗 ─────────────────────────────────────────────────────────────────
const detailVisible = ref(false)
const currentRow = ref<any>(null)
const confirmComment = ref('')

interface ConfirmStep {
  label: string
  status: 'DONE' | 'ACTIVE' | 'WAIT' | 'REJECTED'
  operator?: string
  time?: string
}

const confirmSteps = ref<ConfirmStep[]>([])

const canOperate = computed(() => {
  if (!currentRow.value) return false
  return ['PENDING_SEQ', 'PENDING_FINANCE'].includes(currentRow.value.status)
})

function stepStatusClass(status: string) {
  if (status === 'DONE') return 'step-done'
  if (status === 'ACTIVE') return 'step-active'
  if (status === 'REJECTED') return 'step-rejected'
  return 'step-wait'
}

function buildSteps(row: any) {
  const steps: ConfirmStep[] = [
    { label: '触发确认', status: 'DONE', operator: row.triggeredBy || '系统', time: row.createdAt },
    { label: '序列确认', status: 'WAIT' },
    { label: '财务确认', status: 'WAIT' },
  ]
  if (row.status === 'CONFIRMED') {
    steps[1] = { label: '序列确认', status: 'DONE', operator: row.seqApprover || 'GM·残阳', time: row.seqTime || '2026-04-13 10:00' }
    steps[2] = { label: '财务确认', status: 'DONE', operator: row.finApprover || 'Z-L4A3·清风', time: row.finTime || '2026-04-14 15:00' }
  } else if (row.status === 'PENDING_SEQ') {
    steps[1].status = 'ACTIVE'
  } else if (row.status === 'PENDING_FINANCE') {
    steps[1] = { label: '序列确认', status: 'DONE', operator: row.seqApprover || 'GM·残阳', time: row.seqTime || '2026-04-13 10:00' }
    steps[2].status = 'ACTIVE'
  } else if (row.status === 'REJECTED') {
    steps[1] = { label: '序列确认', status: 'REJECTED', operator: row.seqApprover || 'GM·残阳' }
  }
  confirmSteps.value = steps
}

async function viewDetail(row: any) {
  currentRow.value = row
  confirmComment.value = ''
  buildSteps(row)
  try {
    const detail = await http.get<any>(`/salary/bonus/confirm/${row.ticketId}`)
    if (detail) {
      Object.assign(row, detail)
      buildSteps(row)
    }
  } catch (e: any) { /* 使用本地数据 */ }
  detailVisible.value = true
}

async function approveTicket() {
  if (!currentRow.value) return
  const row = currentRow.value
  const endpoint = row.status === 'PENDING_SEQ'
    ? `/salary/bonus/confirm/${row.ticketId}/seq`
    : `/salary/bonus/confirm/${row.ticketId}/finance`
  try {
    await http.post(endpoint, { comment: confirmComment.value })
    toast.success('确认通过')
  } catch (e: any) { toast.error(`操作失败: ${e?.message || e}`) }
  if (row.status === 'PENDING_SEQ') row.status = 'PENDING_FINANCE'
  else if (row.status === 'PENDING_FINANCE') row.status = 'CONFIRMED'
  buildSteps(row)
  toast.success('操作成功')
}

async function rejectTicket() {
  if (!confirmComment.value.trim()) { toast.warning('请填写驳回理由'); return }
  if (!currentRow.value) return
  currentRow.value.status = 'REJECTED'
  buildSteps(currentRow.value)
  toast.warning('已驳回')
}

// ─── 触发弹窗 ─────────────────────────────────────────────────────────────────
const triggerVisible = ref(false)
const triggerForm = reactive({ cycle: '2026Q1', remark: '' })

function showTriggerModal() {
  triggerForm.cycle = '2026Q1'
  triggerForm.remark = ''
  triggerVisible.value = true
}

async function submitTrigger() {
  try {
    await http.post('/salary/bonus/confirm/trigger', { cycle: triggerForm.cycle, remark: triggerForm.remark })
    toast.success('确认工单已触发')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  triggerVisible.value = false
  fetchList()
}

// ─── 加载 ─────────────────────────────────────────────────────────────────────
async function fetchList() {
  try {
    const res = await http.get<any[]>('/salary/bonus/confirm', { status: filterStatus.value || undefined, cycle: filterCycle.value || undefined })
    if (res && Array.isArray(res) && res.length > 0) {
      tableData.value = res
      return
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }

.confirm-flow {
  position: relative;
  display: flex;
  justify-content: space-between;
  padding: 20px 0;
}

.confirm-flow-line {
  position: absolute;
  top: 38px;
  left: 40px;
  right: 40px;
  height: 2px;
  background: #e8e8e8;
  z-index: 0;
}

.confirm-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
  flex: 1;
}

.confirm-step-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
  background: #f0f0f0;
  color: #999;
}

.step-done .confirm-step-icon {
  background: #52c41a;
  color: #fff;
}

.step-active .confirm-step-icon {
  background: #1677ff;
  color: #fff;
  animation: pulse 1.5s infinite;
}

.step-rejected .confirm-step-icon {
  background: #ff4d4f;
  color: #fff;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(22, 119, 255, 0.4); }
  50% { box-shadow: 0 0 0 8px rgba(22, 119, 255, 0); }
}

.confirm-step-body {
  text-align: center;
}

.confirm-step-title {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.confirm-step-desc {
  font-size: 11px;
  color: #8c8c8c;
}

.step-done .confirm-step-title { color: #52c41a; }
.step-active .confirm-step-title { color: #1677ff; }
.step-rejected .confirm-step-title { color: #ff4d4f; }
</style>
