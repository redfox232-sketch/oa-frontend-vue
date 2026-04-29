<template>
  <div class="page-container">
    <!-- 统计汇总 -->
    <div class="stats-grid" style="margin-bottom:12px">
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">总人数</div>
          <div class="kpi-value" style="color:#1677ff">{{ rosterStats.total }}</div>
          <div class="kpi-suffix">人</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">在职</div>
          <div class="kpi-value" style="color:#52c41a">{{ rosterStats.active }}</div>
          <div class="kpi-suffix">人</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">试用期</div>
          <div class="kpi-value" style="color:#faad14">{{ rosterStats.probation }}</div>
          <div class="kpi-suffix">人</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="kpi">
          <div class="kpi-title">本月入职</div>
          <div class="kpi-value" style="color:#722ed1">{{ rosterStats.newHires }}</div>
          <div class="kpi-suffix">人</div>
        </div>
      </div>
    </div>

    <!-- 搜索区 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <form class="form-inline" @submit.prevent="handleSearch">
        <div class="form-group">
          <label>花名/工号</label>
          <input v-model="search.keyword" placeholder="输入关键词" style="width:160px" />
        </div>
        <div class="form-group">
          <label>部门</label>
          <input v-model="search.dept" placeholder="部门名称" style="width:140px" />
        </div>
        <div class="form-group">
          <label>职级</label>
          <select v-model="search.level" style="width:120px">
            <option value="">全部</option>
            <option value="L3">L3</option>
            <option value="L4">L4</option>
            <option value="L5">L5</option>
            <option value="L6">L6</option>
          </select>
        </div>
        <div class="form-group">
          <label>序列</label>
          <select v-model="search.sequence" style="width:100px">
            <option value="">全部</option>
            <option value="Z">Z序列</option>
            <option value="Y">Y序列</option>
            <option value="J">J序列</option>
          </select>
        </div>
        <div class="form-group">
          <label>入职日期</label>
          <input type="date" v-model="search.entryFrom" style="width:140px" />
          <span style="margin:0 4px">~</span>
          <input type="date" v-model="search.entryTo" style="width:140px" />
        </div>
        <div class="form-group">
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" type="submit">搜索</button>
            <button class="btn" type="button" @click="resetSearch">重置</button>
          </div>
        </div>
      </form>
    </div>

    <!-- 视图切换 -->
    <div class="card">
      <div class="tabs" style="margin-bottom:12px">
        <button :class="['tab', viewMode === 'table' ? 'tab-active' : '']" @click="viewMode = 'table'">列表视图</button>
        <button :class="['tab', viewMode === 'timeline' ? 'tab-active' : '']" @click="viewMode = 'timeline'">时间线</button>
      </div>

      <!-- 列表视图 -->
      <template v-if="viewMode === 'table'">
        <div v-if="loading" class="loading-text">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width:90px">工号</th>
              <th style="width:80px">花名</th>
              <th>部门</th>
              <th style="width:60px">序列</th>
              <th style="width:60px">职级</th>
              <th style="width:100px">入职日期</th>
              <th style="width:80px">状态</th>
              <th style="width:80px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in tableData" :key="row.empNo">
              <td style="font-family:monospace;font-weight:600">{{ row.empNo }}</td>
              <td>{{ row.flowerName }}</td>
              <td>{{ row.dept }}</td>
              <td><span :class="'badge-' + seqBadge[row.sequence]">{{ row.sequence }}</span></td>
              <td>{{ row.level }}</td>
              <td>{{ row.entryDate }}</td>
              <td><span :class="'status-dot status-' + statusDot[row.status]"></span>{{ statusLabel[row.status] }}</td>
              <td><a style="cursor:pointer;color:var(--primary)" @click="showCard(row)">查看</a></td>
            </tr>
            <tr v-if="tableData.length === 0">
              <td colspan="8" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </template>

      <!-- 时间线视图 -->
      <template v-if="viewMode === 'timeline'">
        <div v-if="loading" class="loading-text">加载中...</div>
        <div v-else class="timeline">
          <div v-for="event in timelineData" :key="event.id" class="timeline-item">
            <div class="timeline-dot" :style="{ background: eventColor[event.type] || '#1677ff' }"></div>
            <div class="timeline-content">
              <div style="font-weight:600">{{ event.title }}</div>
              <div style="font-size:12px;color:#666;margin-top:2px">{{ event.description }}</div>
              <div style="font-size:11px;color:#999;margin-top:4px">{{ event.date }}</div>
            </div>
          </div>
          <div v-if="timelineData.length === 0" class="empty-state" style="padding:40px">暂无时间线数据</div>
        </div>
      </template>
    </div>

    <!-- 员工卡片弹窗 -->
    <div v-if="cardVisible" class="modal-overlay" @click.self="cardVisible = false">
      <div class="modal-panel" style="width:440px">
        <div class="modal-title">
          员工信息卡
          <span style="cursor:pointer;font-size:18px" @click="cardVisible = false">&times;</span>
        </div>
        <div v-if="cardData" class="employee-card">
          <div class="card-avatar">{{ cardData.flowerName.charAt(0) }}</div>
          <div class="card-info">
            <div style="font-size:18px;font-weight:700">{{ cardData.flowerName }}</div>
            <div style="color:#666;font-size:13px;margin-top:2px">{{ cardData.empNo }}</div>
          </div>
        </div>
        <div v-if="cardData" class="descriptions" style="margin-top:16px">
          <div class="desc-item"><div class="desc-label">部门</div><div class="desc-value">{{ cardData.dept }}</div></div>
          <div class="desc-item"><div class="desc-label">序列</div><div class="desc-value"><span :class="'badge-' + seqBadge[cardData.sequence]">{{ cardData.sequence }}序列</span></div></div>
          <div class="desc-item"><div class="desc-label">职级</div><div class="desc-value">{{ cardData.level }}</div></div>
          <div class="desc-item"><div class="desc-label">入职日期</div><div class="desc-value">{{ cardData.entryDate }}</div></div>
          <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value"><span :class="'status-dot status-' + statusDot[cardData.status]"></span>{{ statusLabel[cardData.status] }}</div></div>
          <div class="desc-item"><div class="desc-label">邮箱</div><div class="desc-value">{{ cardData.email || '—' }}</div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface Employee {
  empNo: string; flowerName: string; dept: string; sequence: string
  level: string; entryDate: string; status: number; email?: string
}
interface TimelineEvent { id: number; title: string; description: string; date: string; type: string }

const loading = ref(false)
const viewMode = ref<'table' | 'timeline'>('table')
const cardVisible = ref(false)
const cardData = ref<Employee | null>(null)
const tableData = ref<Employee[]>([])
const timelineData = ref<TimelineEvent[]>([])
const rosterStats = reactive({ total: 0, active: 0, probation: 0, newHires: 0 })

const search = reactive({ keyword: '', dept: '', level: '', sequence: '', entryFrom: '', entryTo: '' })
const seqBadge: Record<string, string> = { Z: 'blue', Y: 'gold', J: 'green' }
const statusDot: Record<number, string> = { 0: 'success', 1: 'warning', 2: 'processing', 3: 'default' }
const statusLabel: Record<number, string> = { 0: '在职', 1: '冻结', 2: '待入职', 3: '已离职' }
const eventColor: Record<string, string> = { entry: '#52c41a', transfer: '#1677ff', promotion: '#722ed1', leave: '#ff4d4f' }


async function fetchData() {
  loading.value = true
  try {
    const params: Record<string, unknown> = {}
    if (search.keyword) params.keyword = search.keyword
    if (search.dept) params.dept = search.dept
    if (search.level) params.level = search.level
    if (search.sequence) params.sequence = search.sequence
    if (search.entryFrom) params.entryFrom = search.entryFrom
    if (search.entryTo) params.entryTo = search.entryTo
    const res = await http.get<Employee[]>('/roster-adv/search', params)
    tableData.value = res
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

async function fetchStats() {
  try {
    const res = await http.get<typeof rosterStats>('/roster-adv/stats')
    Object.assign(rosterStats, res)
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

async function fetchTimeline() {
  try {
    const res = await http.get<TimelineEvent[]>('/roster-adv/timeline')
    timelineData.value = res
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
}

async function showCard(emp: Employee) {
  cardVisible.value = true
  try {
    const res = await http.get<Employee>('/roster-adv/card', { empNo: emp.empNo })
    cardData.value = res
  } catch (e: any) { cardData.value = emp }
}

function handleSearch() { fetchData() }
function resetSearch() {
  Object.assign(search, { keyword: '', dept: '', level: '', sequence: '', entryFrom: '', entryTo: '' })
  fetchData()
}

onMounted(() => { fetchData(); fetchStats(); fetchTimeline() })
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.stat-card { text-align: center; }
.kpi-title { font-size: 13px; color: #666; margin-bottom: 4px; }
.kpi-value { font-size: 28px; font-weight: 600; line-height: 1.2; }
.kpi-suffix { font-size: 13px; color: #999; }
.form-inline { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.tabs { display: flex; border-bottom: 1px solid #e8e8e8; }
.tab { padding: 8px 16px; background: none; border: none; border-bottom: 2px solid transparent; cursor: pointer; font-size: 14px; color: #666; }
.tab:hover { color: #1677ff; }
.tab-active { color: #1677ff; border-bottom-color: #1677ff; font-weight: 600; }
.status-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
.status-success { background: #52c41a; }
.status-warning { background: #faad14; }
.status-processing { background: #1677ff; }
.status-default { background: #d9d9d9; }
.timeline { display: flex; flex-direction: column; gap: 0; }
.timeline-item { display: flex; gap: 12px; padding: 12px 0; position: relative; }
.timeline-item:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 28px; bottom: 0; width: 2px; background: #e8e8e8; }
.timeline-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
.timeline-content { flex: 1; }
.employee-card { display: flex; align-items: center; gap: 16px; padding: 16px; background: var(--bg2, #fafafa); border-radius: 8px; }
.card-avatar { width: 56px; height: 56px; border-radius: 50%; background: var(--primary, #1677ff); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; }
.card-info { flex: 1; }
</style>
