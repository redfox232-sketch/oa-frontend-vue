<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <div class="stats-grid" style="margin-bottom:12px">
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">复职申请总数</div>
          <div class="kpi-value" style="color:#1677ff">{{ stats.total }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">待GM审批</div>
          <div class="kpi-value" style="color:#faad14">{{ stats.pendingGm }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">已通过</div>
          <div class="kpi-value" style="color:#52c41a">{{ stats.approved }}</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">已拒绝</div>
          <div class="kpi-value" style="color:#ff4d4f">{{ stats.rejected }}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">复职管理</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="showApply = true">发起复职申请</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div class="tabs" style="margin-bottom:12px">
        <button :class="['tab', activeTab === 'all' ? 'tab-active' : '']" @click="switchTab('all')">全部</button>
        <button :class="['tab', activeTab === 'pending' ? 'tab-active' : '']" @click="switchTab('pending')">待GM审批</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>申请人</th>
            <th>原部门</th>
            <th>停职原因</th>
            <th style="width:110px">申请日期</th>
            <th>复职理由</th>
            <th style="width:90px">状态</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.applicant }}</td>
            <td>{{ row.dept }}</td>
            <td class="truncate" style="max-width:160px">{{ row.suspendReason }}</td>
            <td>{{ row.applyDate }}</td>
            <td class="truncate" style="max-width:180px">{{ row.reason }}</td>
            <td>
              <span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <div style="display:flex;gap:8px">
                <button
                  v-if="row.status === 'PENDING_GM'"
                  class="btn btn-green btn-sm"
                  @click="handleGmApprove(row)"
                >GM批准</button>
                <button
                  v-if="row.status === 'PENDING_GM'"
                  class="btn btn-sm"
                  style="color:var(--red);border-color:var(--red)"
                  @click="handleGmReject(row)"
                >GM拒绝</button>
                <span v-if="row.status !== 'PENDING_GM'" style="color:#999">—</span>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="8" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 申请弹窗 -->
    <div v-if="showApply" class="modal-overlay" @click.self="showApply = false">
      <div class="modal-panel">
        <div class="modal-title">
          发起复职申请
          <span style="cursor:pointer;font-size:18px" @click="showApply = false">&times;</span>
        </div>
        <div class="form-group">
          <label>申请人 <span class="text-red">*</span></label>
          <input v-model="form.applicant" placeholder="请输入花名或工号" />
        </div>
        <div class="form-group">
          <label>原部门 <span class="text-red">*</span></label>
          <input v-model="form.dept" placeholder="请输入原部门名称" />
        </div>
        <div class="form-group">
          <label>复职理由 <span class="text-red">*</span></label>
          <textarea v-model="form.reason" rows="4" placeholder="请详细说明复职理由" maxlength="500"></textarea>
          <span style="font-size:11px;color:var(--text2)">{{ form.reason.length }}/500</span>
        </div>
        <div class="form-group">
          <label>附件材料</label>
          <input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.png" />
          <span style="font-size:11px;color:var(--text2)">支持 PDF、Word、图片格式</span>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="showApply = false">取消</button>
          <button class="btn btn-primary" @click="submitApply" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交申请' }}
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

interface ReinstatementRow {
  id: number
  applicant: string
  dept: string
  suspendReason: string
  applyDate: string
  reason: string
  status: string
}

const loading = ref(false)
const showApply = ref(false)
const submitting = ref(false)
const activeTab = ref('all')
const tableData = ref<ReinstatementRow[]>([])
const stats = reactive({ total: 0, pendingGm: 0, approved: 0, rejected: 0 })

const statusBadge: Record<string, string> = { PENDING_GM: 'orange', APPROVED: 'green', REJECTED: 'red', PENDING_HR: 'blue' }
const statusText: Record<string, string> = { PENDING_GM: '待GM审批', APPROVED: '已通过', REJECTED: '已拒绝', PENDING_HR: '待HR审核' }

const form = reactive({ applicant: '', dept: '', reason: '' })

function computeStats(data: ReinstatementRow[]) {
  stats.total = data.length
  stats.pendingGm = data.filter(d => d.status === 'PENDING_GM').length
  stats.approved = data.filter(d => d.status === 'APPROVED').length
  stats.rejected = data.filter(d => d.status === 'REJECTED').length
}

async function fetchList() {
  loading.value = true
  try {
    const url = activeTab.value === 'pending' ? '/hr/reinstatement/pending-gm' : '/hr/reinstatement/list'
    const res = await http.get<any>(url)
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list
    computeStats(list)
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function switchTab(tab: string) {
  activeTab.value = tab
  fetchList()
}

async function submitApply() {
  if (!form.applicant || !form.dept || !form.reason) {
    toast.error('请填写所有必填项')
    return
  }
  submitting.value = true
  try {
    await http.post('/hr/reinstatement/apply', { ...form })
    toast.success('复职申请已提交')
    showApply.value = false
    Object.assign(form, { applicant: '', dept: '', reason: '' })
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  } finally {
    submitting.value = false
  }
}

async function handleGmApprove(row: ReinstatementRow) {
  if (!confirm(`确定批准 ${row.applicant} 的复职申请？`)) return
  try {
    await http.post(`/hr/reinstatement/${row.id}/gm-approve`, { approved: true })
    toast.success('GM已批准复职')
    row.status = 'APPROVED'
    computeStats(tableData.value)
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

async function handleGmReject(row: ReinstatementRow) {
  if (!confirm(`确定拒绝 ${row.applicant} 的复职申请？`)) return
  try {
    await http.post(`/hr/reinstatement/${row.id}/gm-approve`, { approved: false })
    toast.success('GM已拒绝复职')
    row.status = 'REJECTED'
    computeStats(tableData.value)
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.stat-card { text-align: center; }
.kpi-title { font-size: 13px; color: #666; margin-bottom: 4px; }
.kpi-value { font-size: 28px; font-weight: 600; line-height: 1.2; }
.tabs { display: flex; border-bottom: 1px solid #e8e8e8; }
.tab { padding: 8px 16px; background: none; border: none; border-bottom: 2px solid transparent; cursor: pointer; font-size: 14px; color: #666; }
.tab:hover { color: #1677ff; }
.tab-active { color: #1677ff; border-bottom-color: #1677ff; font-weight: 600; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
