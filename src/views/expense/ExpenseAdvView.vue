<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <div class="stats-grid" style="margin-bottom:12px">
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">本月报销总额</div>
          <div class="kpi-value" style="color:#1677ff">¥{{ (expenseStats.monthTotal ?? 0).toLocaleString() }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">待审批</div>
          <div class="kpi-value" style="color:#faad14">{{ expenseStats.pending }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">已通过</div>
          <div class="kpi-value" style="color:#52c41a">{{ expenseStats.approved }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">已驳回</div>
          <div class="kpi-value" style="color:#ff4d4f">{{ expenseStats.rejected }}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">高级报销</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="showCreate = true">新建报销</button>
          <button
            class="btn btn-sm"
            :disabled="selectedIds.length === 0"
            @click="handleBatchApprove"
          >批量审批 ({{ selectedIds.length }})</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:40px"><input type="checkbox" @change="toggleAll" :checked="allChecked" /></th>
            <th style="width:110px">报销编号</th>
            <th>报销标题</th>
            <th style="width:90px">类型</th>
            <th style="width:110px">金额</th>
            <th style="width:100px">申请日期</th>
            <th style="width:80px">状态</th>
            <th style="width:150px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td><input type="checkbox" :value="row.id" v-model="selectedIds" /></td>
            <td style="font-family:monospace">{{ row.reportNo }}</td>
            <td class="truncate" style="max-width:200px">{{ row.title }}</td>
            <td>{{ typeText[row.expenseType] || row.expenseType }}</td>
            <td style="font-weight:600;color:var(--primary)">¥{{ (row.amount ?? 0).toFixed(2) }}</td>
            <td>{{ row.applyDate }}</td>
            <td><span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span></td>
            <td>
              <div style="display:flex;gap:8px">
                <button v-if="row.status === 'DRAFT'" class="btn btn-primary btn-sm" @click="handleSubmit(row)">提交</button>
                <button v-if="row.status === 'PENDING'" class="btn btn-green btn-sm" @click="handleApprove(row)">审批</button>
                <a style="cursor:pointer;color:var(--primary)" @click="viewDetail(row)">详情</a>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="8" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建报销弹窗 -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-title">
          新建高级报销
          <span style="cursor:pointer;font-size:18px" @click="showCreate = false">&times;</span>
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>报销类型 <span class="text-red">*</span></label>
            <select v-model="form.expenseType">
              <option value="" disabled>请选择</option>
              <option value="TRAVEL">差旅费</option>
              <option value="MEAL">餐饮费</option>
              <option value="OFFICE">办公用品</option>
              <option value="ENTERTAINMENT">业务招待</option>
              <option value="PROJECT">项目费用</option>
              <option value="OTHER">其他</option>
            </select>
          </div>
          <div class="form-group">
            <label>金额 <span class="text-red">*</span></label>
            <input type="number" v-model.number="form.amount" min="0.01" step="0.01" placeholder="请输入金额" />
          </div>
        </div>
        <div class="form-group">
          <label>报销标题 <span class="text-red">*</span></label>
          <input v-model="form.title" placeholder="请输入报销标题" maxlength="100" />
        </div>
        <div class="form-group">
          <label>说明</label>
          <textarea v-model="form.remark" rows="3" placeholder="补充说明" maxlength="300"></textarea>
        </div>
        <div class="form-group">
          <label>上传凭证</label>
          <input type="file" multiple accept="image/*,.pdf" />
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="submitting">
            {{ submitting ? '创建中...' : '创建报销' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          报销详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <div v-if="detailRow" class="descriptions">
          <div class="desc-item"><div class="desc-label">报销编号</div><div class="desc-value">{{ detailRow.reportNo }}</div></div>
          <div class="desc-item"><div class="desc-label">标题</div><div class="desc-value">{{ detailRow.title }}</div></div>
          <div class="desc-item"><div class="desc-label">类型</div><div class="desc-value">{{ typeText[detailRow.expenseType] || detailRow.expenseType }}</div></div>
          <div class="desc-item"><div class="desc-label">金额</div><div class="desc-value" style="font-weight:700;color:var(--primary)">¥{{ (detailRow.amount ?? 0).toFixed(2) }}</div></div>
          <div class="desc-item"><div class="desc-label">申请日期</div><div class="desc-value">{{ detailRow.applyDate }}</div></div>
          <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value"><span :class="'badge-' + statusBadge[detailRow.status]">{{ statusText[detailRow.status] }}</span></div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface ExpenseRow {
  id: number
  reportNo: string
  title: string
  expenseType: string
  amount: number
  applyDate: string
  status: string
}

const loading = ref(false)
const showCreate = ref(false)
const submitting = ref(false)
const detailVisible = ref(false)
const detailRow = ref<ExpenseRow | null>(null)
const tableData = ref<ExpenseRow[]>([])
const selectedIds = ref<number[]>([])

const expenseStats = reactive({ monthTotal: 0, pending: 0, approved: 0, rejected: 0 })

const statusBadge: Record<string, string> = { DRAFT: 'gray', PENDING: 'blue', APPROVED: 'green', REJECTED: 'red', PAID: 'green' }
const statusText: Record<string, string> = { DRAFT: '草稿', PENDING: '审批中', APPROVED: '已通过', REJECTED: '已驳回', PAID: '已付款' }
const typeText: Record<string, string> = { TRAVEL: '差旅费', MEAL: '餐饮费', OFFICE: '办公用品', ENTERTAINMENT: '业务招待', PROJECT: '项目费用', OTHER: '其他' }

const form = reactive({ expenseType: '', amount: undefined as number | undefined, title: '', remark: '' })

const allChecked = computed(() => tableData.value.length > 0 && selectedIds.value.length === tableData.value.length)
function toggleAll(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  selectedIds.value = checked ? tableData.value.map(r => r.id) : []
}

function computeStats(data: ExpenseRow[]) {
  expenseStats.monthTotal = data.reduce((s, r) => s + r.amount, 0)
  expenseStats.pending = data.filter(r => r.status === 'PENDING').length
  expenseStats.approved = data.filter(r => r.status === 'APPROVED' || r.status === 'PAID').length
  expenseStats.rejected = data.filter(r => r.status === 'REJECTED').length
}

async function fetchList() {
  loading.value = true
  try {
    const res = await http.get<ExpenseRow[]>('/expense/expense-adv/my')
    tableData.value = res
    computeStats(res)
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function fetchStats() {
  try {
    const res = await http.get<typeof expenseStats>('/expense/expense-adv/stats')
    Object.assign(expenseStats, res)
  } catch { /* 使用本地计算的统计 */ }
}

async function submitCreate() {
  if (!form.expenseType || !form.amount || !form.title) { toast.error('请填写所有必填项'); return }
  submitting.value = true
  try {
    await http.post('/expense/expense-adv/create', { ...form })
    toast.success('报销单已创建')
    showCreate.value = false
    Object.assign(form, { expenseType: '', amount: undefined, title: '', remark: '' })
    fetchList()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
    showCreate.value = false
  } finally { submitting.value = false }
}

async function handleSubmit(row: ExpenseRow) {
  if (!confirm(`确定提交报销单 ${row.reportNo}？`)) return
  try {
    await http.post(`/expense/expense-adv/submit/${row.id}`)
    toast.success('已提交审批')
    row.status = 'PENDING'
  } catch (e: any) { toast.error(`提交失败: ${e?.message || e}`) }
}

async function handleApprove(row: ExpenseRow) {
  if (!confirm(`确定审批通过报销单 ${row.reportNo}？`)) return
  try {
    await http.post(`/expense/expense-adv/approve/${row.id}`)
    toast.success('已审批通过')
    row.status = 'APPROVED'
    computeStats(tableData.value)
  } catch (e: any) { toast.error(`审批失败: ${e?.message || e}`) }
}

async function handleBatchApprove() {
  if (!confirm(`确定批量审批 ${selectedIds.value.length} 笔报销单？`)) return
  try {
    await http.post('/expense/expense-adv/batch-approve', { ids: selectedIds.value })
    toast.success(`已批量审批 ${selectedIds.value.length} 笔`)
    selectedIds.value = []
    fetchList()
  } catch (e: any) { toast.error(`批量审批失败: ${e?.message || e}`) }
}

function viewDetail(row: ExpenseRow) { detailRow.value = row; detailVisible.value = true }

onMounted(() => { fetchList(); fetchStats() })
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.stat-card { text-align: center; }
.kpi-title { font-size: 13px; color: #666; margin-bottom: 4px; }
.kpi-value { font-size: 24px; font-weight: 600; line-height: 1.2; }
.form-grid { display: grid; gap: 12px; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
