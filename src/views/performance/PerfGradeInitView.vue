<template>
  <div class="page-container">
    <!-- 当前定级概览 -->
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title" style="justify-content: space-between">
        <span>绩效定级 — 当前概览</span>
        <button class="btn btn-primary" @click="openInitiate">发起新定级周期</button>
      </div>

      <div v-if="overviewLoading" class="empty-state">加载中...</div>
      <template v-else>
        <div class="kpi-row" style="margin-bottom: 16px">
          <div class="kpi">
            <div class="kpi-val">{{ overview.cycleName || '—' }}</div>
            <div class="kpi-label">当前周期</div>
          </div>
          <div class="kpi">
            <div class="kpi-val">{{ overview.totalEmployees }}</div>
            <div class="kpi-label">参与人数</div>
          </div>
          <div class="kpi">
            <div class="kpi-val" style="color: var(--green)">{{ overview.gradedCount }}</div>
            <div class="kpi-label">已定级</div>
          </div>
          <div class="kpi">
            <div class="kpi-val" style="color: #faad14">{{ overview.pendingCount }}</div>
            <div class="kpi-label">待定级</div>
          </div>
          <div class="kpi">
            <div class="kpi-val" style="color: var(--red)">{{ overview.rejectedCount }}</div>
            <div class="kpi-label">被驳回</div>
          </div>
        </div>

        <!-- 等级分布 -->
        <div class="grade-distribution">
          <div v-for="g in gradeDistribution" :key="g.grade" class="grade-bar-item">
            <div class="grade-label">{{ g.grade }}</div>
            <div class="grade-bar-track">
              <div class="grade-bar-fill" :style="{ width: g.pct + '%', background: g.color }"></div>
            </div>
            <div class="grade-count">{{ g.count }}人 ({{ g.pct }}%)</div>
          </div>
        </div>
      </template>
    </div>

    <!-- 审批列表 -->
    <div class="card">
      <div class="card-title">待审批 / 定级记录</div>

      <div style="display: flex; gap: 12px; margin-bottom: 12px; align-items: center; flex-wrap: wrap">
        <select v-model="statusFilter" style="width: 130px">
          <option value="">全部状态</option>
          <option value="PENDING">待审批</option>
          <option value="APPROVED">已通过</option>
          <option value="REJECTED">已驳回</option>
        </select>
        <input type="text" v-model="searchKey" placeholder="搜索员工工号/姓名" style="width: 180px" />
        <button class="btn btn-primary" @click="fetchGradeList">查询</button>
      </div>

      <div class="table-wrap">
        <div v-if="listLoading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">ID</th>
              <th style="width: 100px">员工工号</th>
              <th style="width: 90px">员工姓名</th>
              <th style="width: 100px">部门</th>
              <th style="width: 90px">建议等级</th>
              <th style="width: 90px">最终等级</th>
              <th>评语</th>
              <th style="width: 90px">状态</th>
              <th style="width: 155px">提交时间</th>
              <th style="width: 150px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedData" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.empNo }}</td>
              <td>{{ record.empName }}</td>
              <td>{{ record.dept }}</td>
              <td><span :class="'badge-' + gradeBadge[record.suggestedGrade]">{{ record.suggestedGrade }}</span></td>
              <td>
                <span v-if="record.finalGrade" :class="'badge-' + gradeBadge[record.finalGrade]">{{ record.finalGrade }}</span>
                <span v-else style="color: #ccc">—</span>
              </td>
              <td class="truncate" style="max-width: 180px" :title="record.comment">{{ record.comment || '—' }}</td>
              <td><span :class="statusBadge[record.status]">{{ statusLabel[record.status] }}</span></td>
              <td>{{ record.submitTime }}</td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center">
                  <a @click="openDetail(record)" style="color: var(--primary); cursor: pointer">详情</a>
                  <template v-if="record.status === 'PENDING'">
                    <a @click="handleApprove(record)" style="color: var(--green); cursor: pointer">通过</a>
                    <a @click="openReject(record)" style="color: var(--red); cursor: pointer">驳回</a>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="filteredList.length === 0">
              <td colspan="10" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
        <div v-if="filteredList.length > 0" class="pagination">
          <span class="page-info">共 {{ filteredList.length }} 条</span>
          <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
          <button class="active">{{ currentPage }}</button>
          <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
        </div>
      </div>
    </div>

    <!-- 发起定级弹窗 -->
    <div v-if="initiateVisible" class="modal-overlay" @click.self="initiateVisible = false">
      <div class="modal-panel" style="max-width: 480px">
        <div class="modal-header">
          <span class="modal-title">发起新定级周期</span>
          <button class="modal-close" @click="initiateVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleInitiate">
            <div class="form-group">
              <label>周期名称 <span class="required">*</span></label>
              <input type="text" v-model="initForm.cycleName" placeholder="如：2026年Q2季度定级" />
            </div>
            <div class="form-group">
              <label>考核范围</label>
              <select v-model="initForm.scope" style="width: 100%">
                <option value="ALL">全员</option>
                <option value="TECH">技术序列</option>
                <option value="MGMT">管理序列</option>
                <option value="OPS">运营序列</option>
              </select>
            </div>
            <div class="form-group">
              <label>截止日期 <span class="required">*</span></label>
              <input type="date" v-model="initForm.deadline" />
            </div>
            <div class="form-group">
              <label>备注</label>
              <textarea v-model="initForm.remark" rows="3" placeholder="可选说明"></textarea>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="initiateVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleInitiate" :disabled="initSaving">{{ initSaving ? '发起中...' : '确认发起' }}</button>
        </div>
      </div>
    </div>

    <!-- 驳回弹窗 -->
    <div v-if="rejectVisible" class="modal-overlay" @click.self="rejectVisible = false">
      <div class="modal-panel" style="max-width: 440px">
        <div class="modal-header">
          <span class="modal-title">驳回定级</span>
          <button class="modal-close" @click="rejectVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>驳回原因 <span class="required">*</span></label>
            <textarea v-model="rejectReason" rows="4" placeholder="请填写驳回原因"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="rejectVisible = false">取消</button>
          <button class="btn btn-red" @click="handleReject" :disabled="rejecting">{{ rejecting ? '提交中...' : '确认驳回' }}</button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width: 560px">
        <div class="modal-header">
          <span class="modal-title">定级详情</span>
          <button class="modal-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentRecord">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">员工</div><div class="desc-value">{{ currentRecord.empName }}（{{ currentRecord.empNo }}）</div></div>
            <div class="desc-item"><div class="desc-label">部门</div><div class="desc-value">{{ currentRecord.dept }}</div></div>
            <div class="desc-item"><div class="desc-label">建议等级</div><div class="desc-value"><span :class="'badge-' + gradeBadge[currentRecord.suggestedGrade]">{{ currentRecord.suggestedGrade }}</span></div></div>
            <div class="desc-item"><div class="desc-label">最终等级</div><div class="desc-value"><span v-if="currentRecord.finalGrade" :class="'badge-' + gradeBadge[currentRecord.finalGrade]">{{ currentRecord.finalGrade }}</span><span v-else>—</span></div></div>
            <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value"><span :class="statusBadge[currentRecord.status]">{{ statusLabel[currentRecord.status] }}</span></div></div>
            <div class="desc-item"><div class="desc-label">提交时间</div><div class="desc-value">{{ currentRecord.submitTime }}</div></div>
            <div class="desc-item" style="grid-column: 1/-1"><div class="desc-label">评语</div><div class="desc-value">{{ currentRecord.comment || '暂无' }}</div></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="detailVisible = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface GradeRecord {
  id: number; empNo: string; empName: string; dept: string
  suggestedGrade: string; finalGrade: string; comment: string
  status: string; submitTime: string
}

const overviewLoading = ref(false)
const listLoading = ref(false)
const initSaving = ref(false)
const rejecting = ref(false)
const initiateVisible = ref(false)
const rejectVisible = ref(false)
const detailVisible = ref(false)
const statusFilter = ref('')
const searchKey = ref('')
const currentPage = ref(1)
const pageSize = 10
const gradeList = ref<GradeRecord[]>([])
const currentRecord = ref<GradeRecord | null>(null)
const rejectReason = ref('')
const initForm = reactive({ cycleName: '', scope: 'ALL', deadline: '', remark: '' })
const overview = reactive({ cycleName: '2026年Q1季度定级', totalEmployees: 186, gradedCount: 162, pendingCount: 18, rejectedCount: 6 })
const gradeDistribution = computed(() => {
  const total = overview.totalEmployees || 1
  return [
    { grade: 'S', count: 12, pct: Math.round(12 / total * 100), color: '#52c41a' },
    { grade: 'A', count: 48, pct: Math.round(48 / total * 100), color: '#1677ff' },
    { grade: 'B', count: 86, pct: Math.round(86 / total * 100), color: '#faad14' },
    { grade: 'C', count: 28, pct: Math.round(28 / total * 100), color: '#ff7a45' },
    { grade: 'D', count: 12, pct: Math.round(12 / total * 100), color: '#ff4d4f' },
  ]
})
const gradeBadge: Record<string, string> = { S: 'green', A: 'blue', B: 'gold', C: 'gold', D: 'red' }
const statusLabel: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回' }
const statusBadge: Record<string, string> = { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red' }
const filteredList = computed(() => {
  return gradeList.value.filter(r => {
    if (statusFilter.value && r.status !== statusFilter.value) return false
    if (searchKey.value && !r.empNo.includes(searchKey.value) && !r.empName.includes(searchKey.value)) return false
    return true
  })
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredList.value.length / pageSize)))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredList.value.slice(start, start + pageSize)
})
async function fetchOverview() {
  overviewLoading.value = true
  try {
    const res = await http.get<typeof overview>('/perf/grade/current')
    if (res) Object.assign(overview, res)
  } catch (e: any) { toast.error(`加载概览失败: ${e?.message || e}`) }
  finally { overviewLoading.value = false }
}

async function fetchGradeList() {
  listLoading.value = true
  currentPage.value = 1
  try {
    const res = await http.get<GradeRecord[]>('/perf/grade/current')
    gradeList.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { listLoading.value = false }
}
function openInitiate() {
  Object.assign(initForm, { cycleName: '', scope: 'ALL', deadline: '', remark: '' })
  initiateVisible.value = true
}

async function handleInitiate() {
  if (!initForm.cycleName) { toast.error('请输入周期名称'); return }
  if (!initForm.deadline) { toast.error('请选择截止日期'); return }
  initSaving.value = true
  try {
    await http.post('/perf/grade/initiate', { ...initForm })
    toast.success('定级周期已发起')
    initiateVisible.value = false
    fetchOverview()
  } catch (e: any) {
    toast.error(`发起失败: ${e?.message || e}`)
  } finally { initSaving.value = false }
}
function openDetail(record: GradeRecord) { currentRecord.value = record; detailVisible.value = true }
function openReject(record: GradeRecord) { currentRecord.value = record; rejectReason.value = ''; rejectVisible.value = true }
async function handleApprove(record: GradeRecord) {
  try {
    await http.post(`/perf/grade/${record.id}/approve`)
    record.status = 'APPROVED'
    record.finalGrade = record.suggestedGrade
    toast.success(`${record.empName} 定级已通过`)
    overview.gradedCount++
    overview.pendingCount = Math.max(0, overview.pendingCount - 1)
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}
async function handleReject() {
  if (!rejectReason.value.trim()) { toast.error('请填写驳回原因'); return }
  if (!currentRecord.value) return
  rejecting.value = true
  try {
    await http.post(`/perf/grade/${currentRecord.value.id}/reject`, { reason: rejectReason.value })
    currentRecord.value.status = 'REJECTED'
    toast.success('已驳回')
    overview.rejectedCount++
    overview.pendingCount = Math.max(0, overview.pendingCount - 1)
    rejectVisible.value = false
  } catch (e: any) {
    toast.error(`驳回失败: ${e?.message || e}`)
  } finally { rejecting.value = false }
}
onMounted(() => { fetchOverview(); fetchGradeList() })
</script>

<style scoped>
.page-container { padding: 0; }
.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }
.truncate { display: inline-block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
.required { color: #ff4d4f; }
.grade-distribution { display: flex; flex-direction: column; gap: 8px; }
.grade-bar-item { display: flex; align-items: center; gap: 12px; }
.grade-label { width: 24px; font-weight: 700; font-size: 14px; text-align: center; }
.grade-bar-track { flex: 1; height: 20px; background: var(--bg3, #f5f5f5); border-radius: 4px; overflow: hidden; }
.grade-bar-fill { height: 100%; border-radius: 4px; transition: width 0.4s ease; min-width: 2px; }
.grade-count { width: 90px; font-size: 12px; color: var(--text2, #999); white-space: nowrap; }
</style>
