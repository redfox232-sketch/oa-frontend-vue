<template>
  <div class="page-container">
    <!-- 搜索区 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <form class="form-inline" @submit.prevent="onSearch">
        <div class="form-group">
          <label>表类型</label>
          <select v-model="search.tableType" style="width:130px">
            <option :value="undefined">全部</option>
            <option value="A">A表（直属编制）</option>
            <option value="B">B表（派驻编制）</option>
            <option value="C">C表（业务用工）</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="search.status" style="width:110px">
            <option :value="undefined">全部</option>
            <option :value="0">在职</option>
            <option :value="1">冻结</option>
            <option :value="2">待入职</option>
            <option :value="3">已离职</option>
          </select>
        </div>
        <div class="form-group">
          <label>花名/工号</label>
          <input type="text" v-model="search.keyword" placeholder="花名或工号" style="width:160px"
            @keydown.enter="onSearch" />
        </div>
        <div class="form-group">
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" type="button" @click="onSearch">查询</button>
            <button class="btn" type="button" @click="onReset">重置</button>
            <button class="btn" type="button">导出花名册</button>
          </div>
        </div>
      </form>
    </div>

    <!-- 汇总统计 -->
    <div class="stats-grid" style="margin-bottom:12px">
      <div class="card card-hover stat-card" @click="switchTab('')">
        <div class="kpi">
          <div class="kpi-title">D表总人数（全员）</div>
          <div :class="['kpi-value', activeTab === '' ? 'kpi-active' : '']" style="color:#1677ff">{{ stats.total }}</div>
          <div class="kpi-suffix-inline">人</div>
        </div>
      </div>
      <div class="card card-hover stat-card" @click="switchTab('A')">
        <div class="kpi">
          <div class="kpi-title">A表（直属编制）</div>
          <div :class="['kpi-value', activeTab === 'A' ? 'kpi-active' : '']" style="color:#1677ff">{{ stats.a }}</div>
          <div class="kpi-suffix-inline">人</div>
        </div>
      </div>
      <div class="card card-hover stat-card" @click="switchTab('B')">
        <div class="kpi">
          <div class="kpi-title">B表（派驻编制）</div>
          <div :class="['kpi-value', activeTab === 'B' ? 'kpi-active' : '']" style="color:#722ed1">{{ stats.b }}</div>
          <div class="kpi-suffix-inline">人</div>
        </div>
      </div>
      <div class="card card-hover stat-card" @click="switchTab('C')">
        <div class="kpi">
          <div class="kpi-title">C表（业务用工）</div>
          <div :class="['kpi-value', activeTab === 'C' ? 'kpi-active' : '']" style="color:#52c41a">{{ stats.c }}</div>
          <div class="kpi-suffix-inline">人</div>
        </div>
      </div>
    </div>

    <!-- 多C表并存告警 -->
    <div v-if="multiCAlert" class="alert-error" style="margin-bottom:12px">
      <strong>⚠️ 多C表并存告警</strong>
      <div>检测到有员工同时挂载多条有效C表记录，绩效提交已冻结。请在3个工作日内完成处置，否则将升级至L6。</div>
    </div>

    <!-- 主表 -->
    <div class="card">
      <div class="tabs" style="padding:0 16px">
        <button :class="['tab', activeTab === '' ? 'tab-active' : '']" @click="switchTab('')">D表全员</button>
        <button :class="['tab', activeTab === 'A' ? 'tab-active' : '']" @click="switchTab('A')">A表（直属编制）</button>
        <button :class="['tab', activeTab === 'B' ? 'tab-active' : '']" @click="switchTab('B')">B表（派驻编制）</button>
        <button :class="['tab', activeTab === 'C' ? 'tab-active' : '']" @click="switchTab('C')">C表（业务用工）</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <div v-else style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in tableData" :key="record.employee_id">
              <td style="font-family:monospace;font-weight:600">{{ record.emp_no }}</td>
              <td>{{ record.flower_name }}</td>
              <td>
                <span :class="'badge-' + seqBadge[record.sequence_type]" style="font-weight:600;min-width:32px;text-align:center;display:inline-block">
                  {{ record.sequence_type }}
                </span>
              </td>
              <td>
                <span :class="'badge-' + tableBadge[record.table_type]">{{ record.table_type }}表</span>
                <span v-if="record.is_dispatched" class="badge-purple" style="margin-left:4px;font-size:11px">派驻</span>
              </td>
              <td>
                <span :title="record.role_code" class="code-tag">
                  {{ record.primary_role_code || record.role_code || '—' }}
                </span>
              </td>
              <td>{{ record.grade_level }}</td>
              <td>{{ record.entry_date }}</td>
              <td>
                <span v-if="record.is_dispatched && record.dispatch_company_code" style="color:#722ed1">
                  {{ record.dispatch_company_code }}
                  <span v-if="record.dispatch_no" class="badge-purple" style="font-size:11px;margin-left:4px">{{ record.dispatch_no }}</span>
                </span>
                <span v-else-if="record.mount_status" style="color:#52c41a">
                  {{ record.mount_status }}
                </span>
                <span v-else style="color:#ccc">—</span>
              </td>
              <td>
                <span :class="'status-dot status-' + statusDotClass[record.status]"></span>
                {{ statusLabel[record.status] ?? String(record.status) }}
              </td>
              <td>
                <div style="display:flex;gap:8px;align-items:center">
                  <a @click="openDetail(record)">详情</a>
                  <a @click="openArchivedRoles(record)" style="color:#722ed1">角色历史</a>
                </div>
              </td>
            </tr>
            <tr v-if="tableData.length === 0">
              <td :colspan="columns.length" style="text-align:center;color:#999;padding:32px">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination-bar">
        <span>共 {{ pagination.total }} 条</span>
        <div style="display:flex;gap:4px;align-items:center">
          <button class="btn btn-sm" :disabled="pagination.current <= 1" @click="gotoPage(pagination.current - 1)">上一页</button>
          <span style="padding:0 8px">{{ pagination.current }} / {{ totalPages }}</span>
          <button class="btn btn-sm" :disabled="pagination.current >= totalPages" @click="gotoPage(pagination.current + 1)">下一页</button>
        </div>
      </div>
    </div>

    <!-- 详情侧栏 -->
    <div v-if="detailVisible" class="drawer-overlay" @click.self="detailVisible = false">
      <div class="drawer-panel" style="width:520px">
        <div class="drawer-header">
          <span>员工花名册详情</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="drawer-body" v-if="detailRecord">
          <table class="descriptions">
            <tr><th>工号</th><td><span style="font-family:monospace;font-weight:600">{{ detailRecord.emp_no }}</span></td><th>花名</th><td>{{ detailRecord.flower_name }}</td></tr>
            <tr><th>序列</th><td><span :class="'badge-' + seqBadge[detailRecord.sequence_type]" style="font-weight:600">{{ detailRecord.sequence_type }}序列</span></td><th>表类型</th><td><span :class="'badge-' + tableBadge[detailRecord.table_type]">{{ detailRecord.table_type }}表</span></td></tr>
            <tr><th>主角色码</th><td colspan="3"><span style="font-family:monospace">{{ detailRecord.primary_role_code || '—' }}</span></td></tr>
            <tr><th>完整角色码</th><td colspan="3"><span style="font-family:monospace;font-size:12px;word-break:break-all">{{ detailRecord.role_code || '—' }}</span></td></tr>
            <tr><th>职级</th><td>{{ detailRecord.grade_level || '—' }}</td><th>部门ID</th><td>{{ detailRecord.dept_id || '—' }}</td></tr>
            <tr><th>入职日期</th><td>{{ detailRecord.entry_date || '—' }}</td><th>状态</th><td><span :class="'status-dot status-' + statusDotClass[detailRecord.status]"></span>{{ statusLabel[detailRecord.status] }}</td></tr>
            <tr><th>归属单位</th><td colspan="3">{{ detailRecord.original_company_code || '—' }}</td></tr>
            <template v-if="detailRecord.is_dispatched">
              <tr><th>派驻单位</th><td><span style="color:#722ed1;font-weight:500">{{ detailRecord.dispatch_company_code || '—' }}</span></td><th>派驻工单号</th><td>{{ detailRecord.dispatch_no || '—' }}</td></tr>
              <tr><th>派驻角色码</th><td colspan="3"><span style="font-family:monospace;font-size:12px">{{ detailRecord.dispatch_role_code || '—' }}</span></td></tr>
            </template>
            <template v-if="detailRecord.table_type === 'C'">
              <tr><th>挂载阵地ID</th><td>{{ detailRecord.mount_id || '—' }}</td><th>挂载状态</th><td>{{ detailRecord.mount_status || '—' }}</td></tr>
            </template>
          </table>
        </div>
      </div>
    </div>

    <!-- 历史角色码侧栏 -->
    <div v-if="archivedVisible" class="drawer-overlay" @click.self="archivedVisible = false">
      <div class="drawer-panel" style="width:600px">
        <div class="drawer-header">
          <span>历史角色码 — {{ archivedEmpNo }}</span>
          <button class="btn-close" @click="archivedVisible = false">&times;</button>
        </div>
        <div class="drawer-body">
          <div v-if="archivedLoading" class="loading-text">加载中...</div>
          <div v-else-if="archivedData.length === 0" style="text-align:center;color:#999;padding:40px">暂无历史角色码记录</div>
          <div v-else class="timeline">
            <div v-for="row in archivedData" :key="String(row.id)" class="timeline-item">
              <div class="timeline-dot" style="background:#722ed1"></div>
              <div class="timeline-content">
                <div style="font-weight:600;font-family:monospace">{{ row.role_code }}</div>
                <div style="font-size:12px;color:#666;margin-top:4px">
                  <span>有效期：{{ row.effective_from }} ~ {{ row.effective_to }}</span>
                  <span style="margin-left:12px">变更工单：{{ row.change_ticket || '—' }}</span>
                </div>
                <div v-if="row.reason" style="font-size:12px;color:#999;margin-top:2px">原因：{{ row.reason }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { getDTable, getArchivedRoles, type RosterItem } from '@/api/hc'

const loading = ref(false)
const activeTab = ref('')
const multiCAlert = ref(false)

const search = reactive({
  tableType: undefined as string | undefined,
  status: undefined as number | undefined,
  keyword: '',
})

const tableData = ref<RosterItem[]>([])
const pagination = reactive({ current: 1, pageSize: 20, total: 0 })
const totalPages = computed(() => Math.max(1, Math.ceil(pagination.total / pagination.pageSize)))
const stats = reactive({ total: 0, a: 0, b: 0, c: 0 })

const seqBadge: Record<string, string> = { Z: 'blue', Y: 'gold', J: 'green' }
const tableBadge: Record<string, string> = { A: 'blue', B: 'purple', C: 'green' }
const statusDotClass: Record<number, string> = {
  0: 'success', 1: 'warning', 2: 'processing', 3: 'default',
}
const statusLabel: Record<number, string> = { 0: '在职', 1: '冻结', 2: '待入职', 3: '已离职' }

const columns = [
  { title: '工号', dataIndex: 'emp_no', key: 'emp_no', width: 100 },
  { title: '花名', dataIndex: 'flower_name', key: 'flower_name', width: 90 },
  { title: '序列', key: 'sequence_type', width: 80 },
  { title: '表类型', key: 'table_type', width: 110 },
  { title: '主角色码', key: 'primary_role_code', width: 140 },
  { title: '职级', dataIndex: 'grade_level', key: 'grade_level', width: 80 },
  { title: '入职日期', dataIndex: 'entry_date', key: 'entry_date', width: 110 },
  { title: '派驻/挂载信息', key: 'dispatch_company_code', width: 160 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 120 },
]

async function fetchData() {
  loading.value = true
  try {
    const params: Record<string, unknown> = {
      page: pagination.current,
      size: pagination.pageSize,
    }
    if (activeTab.value) params.tableType = activeTab.value
    if (search.tableType && !activeTab.value) params.tableType = search.tableType
    if (search.keyword) params.keyword = search.keyword
    if (search.status !== undefined) params.status = search.status

    const res = await getDTable(params as Parameters<typeof getDTable>[0])
    const data = res as unknown as { records: RosterItem[]; total: number }
    tableData.value = data.records ?? []
    pagination.total = Number(data.total) || 0

    if (!activeTab.value && !search.tableType) {
      stats.total = pagination.total
    }
  } catch {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

async function fetchStats() {
  try {
    const [ra, rb, rc] = await Promise.all([
      getDTable({ page: 1, size: 1, tableType: 'A' }),
      getDTable({ page: 1, size: 1, tableType: 'B' }),
      getDTable({ page: 1, size: 1, tableType: 'C' }),
    ])
    stats.a = Number((ra as unknown as { total: number }).total) || 0
    stats.b = Number((rb as unknown as { total: number }).total) || 0
    stats.c = Number((rc as unknown as { total: number }).total) || 0
    stats.total = stats.a + stats.b + stats.c
  } catch {
    // 静默失败，stats保持0
  }
}

function onSearch() {
  pagination.current = 1
  fetchData()
}

function onReset() {
  search.tableType = undefined
  search.status = undefined
  search.keyword = ''
  activeTab.value = ''
  pagination.current = 1
  fetchData()
}

function switchTab(tab: string) {
  activeTab.value = tab
  pagination.current = 1
  search.tableType = undefined
  fetchData()
}

function gotoPage(page: number) {
  pagination.current = page
  pagination.pageSize = pagination.pageSize
  fetchData()
}

// -- 详情侧栏
const detailVisible = ref(false)
const detailRecord = ref<RosterItem | null>(null)

function openDetail(record: RosterItem) {
  detailRecord.value = record
  detailVisible.value = true
}

// -- 历史角色码侧栏
const archivedVisible = ref(false)
const archivedLoading = ref(false)
const archivedEmpNo = ref('')
const archivedData = ref<Array<Record<string, unknown>>>([])

async function openArchivedRoles(record: RosterItem) {
  archivedEmpNo.value = record.emp_no
  archivedVisible.value = true
  archivedLoading.value = true
  archivedData.value = []
  try {
    const res = await getArchivedRoles(record.emp_no)
    archivedData.value = (res as unknown as Array<Record<string, unknown>>) ?? []
  } catch {
    archivedData.value = []
  } finally {
    archivedLoading.value = false
  }
}

onMounted(() => {
  fetchData()
  fetchStats()
})
</script>

<style scoped>
.page-container {
  padding: 0;
}

.form-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.stat-card {
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.stat-card:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}

.kpi-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
}

.kpi-value {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
}

.kpi-active {
  font-weight: 700 !important;
}

.kpi-suffix-inline {
  font-size: 13px;
  color: #999;
}

.alert-error {
  padding: 12px 16px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
  color: #cf1322;
}

.tabs {
  display: flex;
  border-bottom: 1px solid #e8e8e8;
}

.tab {
  padding: 10px 16px;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.2s;
}

.tab:hover {
  color: #1677ff;
}

.tab-active {
  color: #1677ff;
  border-bottom-color: #1677ff;
  font-weight: 600;
}

.code-tag {
  font-family: monospace;
  font-size: 11px;
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 3px;
  display: inline-block;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.badge-purple {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 12px;
  background: #f9f0ff;
  color: #722ed1;
  border: 1px solid #d3adf7;
}

.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.status-success {
  background: #52c41a;
}

.status-warning {
  background: #faad14;
}

.status-processing {
  background: #1677ff;
}

.status-default {
  background: #d9d9d9;
}

.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  font-size: 13px;
  color: #666;
}

.btn-sm {
  padding: 2px 10px;
  font-size: 12px;
}

.drawer-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  background: #fff;
  height: 100%;
  box-shadow: -4px 0 12px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e8e8e8;
  font-size: 16px;
  font-weight: 600;
}

.drawer-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding: 12px 0;
  position: relative;
}

.timeline-item:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 5px;
  top: 28px;
  bottom: 0;
  width: 2px;
  background: #e8e8e8;
}

.timeline-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 4px;
}

.timeline-content {
  flex: 1;
}
</style>
