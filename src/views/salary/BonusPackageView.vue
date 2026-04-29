<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">奖金包方案</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="showProposal = true">新建方案</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>方案名称</th>
            <th style="width:110px">奖金总额</th>
            <th style="width:90px">覆盖人数</th>
            <th style="width:100px">周期</th>
            <th style="width:90px">状态</th>
            <th style="width:180px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.name }}</td>
            <td style="font-weight:600;color:var(--primary)">¥{{ (row.totalAmount ?? 0).toLocaleString() }}</td>
            <td>{{ row.headcount }} 人</td>
            <td>{{ row.period }}</td>
            <td><span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span></td>
            <td>
              <div style="display:flex;gap:8px">
                <button
                  v-if="row.status === 'PENDING'"
                  class="btn btn-green btn-sm"
                  @click="handleApprove(row)"
                >审批</button>
                <button
                  v-if="row.status === 'APPROVED'"
                  class="btn btn-primary btn-sm"
                  @click="handleAutoAllocate(row)"
                >自动分配</button>
                <a style="cursor:pointer;color:var(--primary)" @click="viewDetail(row)">明细</a>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分配明细面板 -->
    <div v-if="detailVisible" class="card" style="margin-top:12px">
      <div class="card-header">
        <span class="card-title">分配明细 — {{ detailPackage?.name }}</span>
        <button class="btn btn-sm" @click="detailVisible = false">关闭</button>
      </div>
      <div class="alert alert-info" style="margin-bottom:12px">
        奖金总额 <strong>¥{{ (detailPackage?.totalAmount ?? 0).toLocaleString() }}</strong>，覆盖 <strong>{{ detailPackage?.headcount }}</strong> 人，按 F1 综合分自动分配。
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:90px">工号</th>
            <th style="width:80px">花名</th>
            <th>部门</th>
            <th style="width:80px">F1分</th>
            <th style="width:100px">分配比例</th>
            <th style="width:130px">分配金额</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in detailAllocations" :key="item.empNo">
            <td style="font-family:monospace">{{ item.empNo }}</td>
            <td>{{ item.name }}</td>
            <td>{{ item.dept }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:4px">
                <div class="progress-bar" style="width:60px">
                  <div class="progress-fill" :style="{ width: item.f1Score + '%', background: item.f1Score >= 80 ? '#52c41a' : '#faad14' }"></div>
                </div>
                <span style="font-size:11px">{{ item.f1Score }}</span>
              </div>
            </td>
            <td style="color:#722ed1;font-weight:600">{{ item.ratio }}%</td>
            <td style="color:var(--primary);font-weight:600">¥{{ (item.amount ?? 0).toLocaleString() }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr style="font-weight:700">
            <td colspan="4" style="text-align:right">合计</td>
            <td style="color:#722ed1">100.0%</td>
            <td style="color:var(--primary)">¥{{ (detailPackage?.totalAmount ?? 0).toLocaleString() }}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- 新建方案弹窗 -->
    <div v-if="showProposal" class="modal-overlay" @click.self="showProposal = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">
          新建奖金包方案
          <span style="cursor:pointer;font-size:18px" @click="showProposal = false">&times;</span>
        </div>
        <div class="form-group">
          <label>方案名称 <span class="text-red">*</span></label>
          <input v-model="form.name" placeholder="请输入方案名称" maxlength="50" />
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>奖金总额 <span class="text-red">*</span></label>
            <input type="number" v-model.number="form.totalAmount" min="0" step="1000" placeholder="请输入金额" />
          </div>
          <div class="form-group">
            <label>周期 <span class="text-red">*</span></label>
            <select v-model="form.period">
              <option value="" disabled>请选择</option>
              <option value="2026Q1">2026年Q1</option>
              <option value="2026Q2">2026年Q2</option>
              <option value="2026H1">2026年上半年</option>
              <option value="2025FY">2025年年度</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>方案说明</label>
          <textarea v-model="form.remark" rows="3" placeholder="请说明奖金包分配规则" maxlength="300"></textarea>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="showProposal = false">取消</button>
          <button class="btn btn-primary" @click="submitProposal" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交方案' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface BonusPackage {
  id: number
  name: string
  totalAmount: number
  headcount: number
  period: string
  status: string
}

interface Allocation {
  empNo: string
  name: string
  dept: string
  f1Score: number
  ratio: number
  amount: number
}

const loading = ref(false)
const showProposal = ref(false)
const submitting = ref(false)
const detailVisible = ref(false)
const detailPackage = ref<BonusPackage | null>(null)
const detailAllocations = ref<Allocation[]>([])
const tableData = ref<BonusPackage[]>([])

const statusBadge: Record<string, string> = { DRAFT: 'gray', PENDING: 'blue', APPROVED: 'green', ALLOCATED: 'green', REJECTED: 'red' }
const statusText: Record<string, string> = { DRAFT: '草稿', PENDING: '待审批', APPROVED: '已审批', ALLOCATED: '已分配', REJECTED: '已驳回' }

const form = reactive({ name: '', totalAmount: undefined as number | undefined, period: '', remark: '' })

async function fetchList() {
  loading.value = true
  try {
    const res = await http.get<BonusPackage[]>('/expense/bonus-package/list')
    tableData.value = Array.isArray(res) ? res : ((res as any)?.records ?? [])
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

async function submitProposal() {
  if (!form.name || !form.totalAmount || !form.period) { toast.error('请填写所有必填项'); return }
  submitting.value = true
  try {
    await http.post('/expense/bonus-package/proposal', { ...form })
    toast.success('方案已提交')
    showProposal.value = false
    Object.assign(form, { name: '', totalAmount: undefined, period: '', remark: '' })
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  } finally { submitting.value = false }
}

async function handleApprove(row: BonusPackage) {
  if (!confirm(`确定审批通过方案「${row.name}」？`)) return
  try {
    await http.post('/expense/bonus-package/approve', { id: row.id })
    toast.success('方案已审批通过')
    row.status = 'APPROVED'
  } catch (e: any) { toast.error(`操作失败: ${e?.message || e}`) }
}

async function handleAutoAllocate(row: BonusPackage) {
  if (!confirm(`确定对方案「${row.name}」执行自动分配？\n将按 F1 综合分自动计算 ${row.headcount} 人的分配金额。`)) return
  try {
    await http.post('/expense/bonus-package/auto-allocate', { id: row.id })
    toast.success('自动分配完成')
    row.status = 'ALLOCATED'
  } catch (e: any) { toast.error(`操作失败: ${e?.message || e}`) }
}

async function viewDetail(row: BonusPackage) {
  detailPackage.value = row
  detailVisible.value = true
  try {
    const res = await http.get<Allocation[]>('/expense/bonus-package/detail', { id: row.id })
    detailAllocations.value = res
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.form-grid { display: grid; gap: 12px; }
.progress-bar { height: 6px; background: #f0f0f0; border-radius: 3px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 3px; transition: width 0.3s; }
</style>
