<template>
  <div class="page-container">
    <!-- KPI 卡片 -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card" v-for="c in kpiCards" :key="c.label">
        <div class="kpi">
          <div class="kpi-label">{{ c.label }}</div>
          <div class="kpi-value" :style="{ color: c.color }">{{ c.value }}<span v-if="c.suffix" style="font-size:14px;font-weight:400;margin-left:2px">{{ c.suffix }}</span></div>
        </div>
      </div>
    </div>

    <!-- 视图切换 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>视图</label>
          <select v-model="viewMode" style="width:160px">
            <option value="my">我的加班</option>
            <option value="manage">审批管理</option>
          </select>
        </div>
        <div class="form-group">
          <label>月份</label>
          <select v-model="filterMonth" style="width:140px" @change="fetchData">
            <option value="2026-04">2026年04月</option>
            <option value="2026-03">2026年03月</option>
            <option value="2026-02">2026年02月</option>
          </select>
        </div>
        <template v-if="viewMode === 'manage'">
          <div class="form-group">
            <label>状态</label>
            <select v-model="filterStatus" style="width:120px">
              <option value="">全部</option>
              <option value="PENDING">待审批</option>
              <option value="APPROVED">已通过</option>
              <option value="REJECTED">已驳回</option>
            </select>
          </div>
        </template>
      </form>
    </div>

    <!-- 我的加班记录 -->
    <div v-if="viewMode === 'my'" class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>我的加班记录</span>
        <span class="badge-blue">本月合计 {{ myTotalHours }} 小时</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:110px">日期</th>
              <th style="width:90px">开始时间</th>
              <th style="width:90px">结束时间</th>
              <th style="width:80px">时长</th>
              <th style="width:100px">加班类型</th>
              <th>事由</th>
              <th style="width:90px">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in myRecords" :key="row.id">
              <td>{{ row.date }}</td>
              <td>{{ row.startTime }}</td>
              <td>{{ row.endTime }}</td>
              <td style="font-weight:600">{{ row.hours }}h</td>
              <td><span :class="'badge-' + otTypeColor[row.otType]">{{ otTypeText[row.otType] }}</span></td>
              <td>{{ row.reason }}</td>
              <td><span :class="'badge-' + statusColor[row.status]">{{ statusText[row.status] }}</span></td>
            </tr>
            <tr v-if="myRecords.length === 0">
              <td colspan="7" class="empty-state">暂无记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 审批管理 -->
    <div v-if="viewMode === 'manage'" class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>加班审批列表</span>
        <span class="badge-orange">待审批 {{ pendingCount }} 条</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:90px">工号</th>
              <th style="width:80px">姓名</th>
              <th>部门</th>
              <th style="width:110px">日期</th>
              <th style="width:80px">时长</th>
              <th style="width:100px">类型</th>
              <th>事由</th>
              <th style="width:90px">状态</th>
              <th style="width:130px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredApprovals" :key="row.id">
              <td>{{ row.empNo }}</td>
              <td>{{ row.employeeName }}</td>
              <td>{{ row.dept }}</td>
              <td>{{ row.date }}</td>
              <td style="font-weight:600">{{ row.hours }}h</td>
              <td><span :class="'badge-' + otTypeColor[row.otType]">{{ otTypeText[row.otType] }}</span></td>
              <td>{{ row.reason }}</td>
              <td><span :class="'badge-' + statusColor[row.status]">{{ statusText[row.status] }}</span></td>
              <td>
                <template v-if="row.status === 'PENDING'">
                  <a href="javascript:;" style="color:#52c41a;margin-right:8px" @click="handleApprove(row)">通过</a>
                  <a href="javascript:;" style="color:#ff4d4f" @click="handleReject(row)">驳回</a>
                </template>
                <span v-else style="color:#999">已处理</span>
              </td>
            </tr>
            <tr v-if="filteredApprovals.length === 0">
              <td colspan="9" class="empty-state">暂无记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 部门加班排行 -->
    <div v-if="viewMode === 'manage'" class="card" style="margin-top:16px">
      <div class="card-header">部门加班排行（本月）</div>
      <div class="card-body">
        <div class="dept-rank-list">
          <div v-for="(dept, idx) in deptRanking" :key="dept.name" class="dept-rank-item">
            <div class="dept-rank-index" :class="idx < 3 ? 'rank-top' : ''">{{ idx + 1 }}</div>
            <div class="dept-rank-name">{{ dept.name }}</div>
            <div class="dept-rank-bar-wrap">
              <div class="progress-bar" style="flex:1">
                <div class="progress-fill" :style="{ width: dept.percent + '%', background: idx === 0 ? '#ff4d4f' : idx === 1 ? '#fa8c16' : idx === 2 ? '#faad14' : '#1677ff' }"></div>
              </div>
            </div>
            <div class="dept-rank-value">{{ dept.hours }}h</div>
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

// ─── 映射 ─────────────────────────────────────────────────────────────────────
const otTypeText: Record<string, string> = { WORKDAY: '工作日', WEEKEND: '周末', HOLIDAY: '法定假日' }
const otTypeColor: Record<string, string> = { WORKDAY: 'blue', WEEKEND: 'orange', HOLIDAY: 'red' }
const statusText: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回' }
const statusColor: Record<string, string> = { PENDING: 'orange', APPROVED: 'green', REJECTED: 'red' }

// ─── 状态 ─────────────────────────────────────────────────────────────────────
const viewMode = ref('my')
const filterMonth = ref('2026-04')
const filterStatus = ref('')

// ─── KPI ─────────────────────────────────────────────────────────────────────
const kpiCards = ref([
  { label: '本月加班总时', value: '186', suffix: '小时', color: '#1677ff' },
  { label: '人均加班', value: '23.3', suffix: '小时', color: '#722ed1' },
  { label: '待审批', value: '5', suffix: '条', color: '#fa8c16' },
  { label: 'TOP部门', value: '技术中心', suffix: '', color: '#ff4d4f' },
])

// ─── 我的记录 ─────────────────────────────────────────────────────────────────
const myRecords = ref<any[]>([])
const myTotalHours = computed(() => myRecords.value.reduce((s, r) => s + r.hours, 0))

// ─── 审批列表 ─────────────────────────────────────────────────────────────────
const approvalList = ref<any[]>([])

const filteredApprovals = computed(() => {
  if (!filterStatus.value) return approvalList.value
  return approvalList.value.filter(r => r.status === filterStatus.value)
})

const pendingCount = computed(() => approvalList.value.filter(r => r.status === 'PENDING').length)

// ─── 部门排行 ─────────────────────────────────────────────────────────────────
const deptRanking = ref([
  { name: '技术中心', hours: 68, percent: 100 },
  { name: '产品中心', hours: 42, percent: 62 },
  { name: '运营部', hours: 35, percent: 51 },
  { name: '市场部', hours: 22, percent: 32 },
  { name: '大综合部', hours: 12, percent: 18 },
  { name: '财务中心', hours: 7, percent: 10 },
])

// ─── 操作 ─────────────────────────────────────────────────────────────────────
async function handleApprove(row: any) {
  try {
    await http.put(`/attendance/overtime/${row.id}/approve`, null, { params: { approved: true } })
    toast.success('已通过')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  row.status = 'APPROVED'
}

async function handleReject(row: any) {
  if (!confirm('确认驳回该加班申请？')) return
  try {
    await http.put(`/attendance/overtime/${row.id}/approve`, null, { params: { approved: false } })
    toast.warning('已驳回')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  row.status = 'REJECTED'
}

// ─── 加载 ─────────────────────────────────────────────────────────────────────
async function fetchData() {
  await Promise.all([fetchMyRecords(), fetchApprovalList()])
}

const otTypeMap: Record<number, string> = { 0: 'WORKDAY', 1: 'WEEKEND', 2: 'HOLIDAY' }

function mapMyRecord(r: any) {
  return {
    id: r.id,
    date: r.overtimeDate,
    startTime: r.startTime?.substring(11, 16),
    endTime: r.endTime?.substring(11, 16),
    hours: r.hours,
    otType: otTypeMap[r.overtimeType] ?? 'WORKDAY',
    reason: r.reason || '-',
    status: r.status,
  }
}

function mapApprovalRecord(r: any) {
  return {
    id: r.id,
    empNo: r.emp_no || r.empNo || '-',
    employeeName: r.employee_name || r.employeeName || '-',
    dept: r.dept_name || r.deptName || '-',
    date: r.overtime_date || r.overtimeDate,
    hours: r.hours,
    otType: otTypeMap[r.overtime_type ?? r.overtimeType] ?? 'WORKDAY',
    reason: r.reason || '-',
    status: r.status,
  }
}

async function fetchMyRecords() {
  try {
    const res = await http.get<any[]>('/attendance/overtime/my', { month: filterMonth.value })
    const list = Array.isArray(res) ? res : []
    myRecords.value = list.map(mapMyRecord)
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

async function fetchApprovalList() {
  try {
    const res = await http.get<any[]>('/attendance/overtime/all', { month: filterMonth.value })
    const list = Array.isArray(res) ? res : []
    approvalList.value = list.map(mapApprovalRecord)
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }

.dept-rank-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dept-rank-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dept-rank-index {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  background: #f0f0f0;
  color: #999;
}

.dept-rank-index.rank-top {
  background: #1677ff;
  color: #fff;
}

.dept-rank-name {
  width: 80px;
  font-size: 13px;
  color: #333;
}

.dept-rank-bar-wrap {
  flex: 1;
  display: flex;
  align-items: center;
}

.dept-rank-value {
  width: 50px;
  text-align: right;
  font-weight: 600;
  font-size: 13px;
  color: #333;
}
</style>
