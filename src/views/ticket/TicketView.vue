<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <span class="card-title">工单系统</span>
      <p style="color:#999;font-size:13px;margin-top:4px"><!-- TODO: 后端待建 -->统一工单管理平台</p>
    </div>

    <!-- KPI 行 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px">
      <div class="card kpi">
        <div class="kpi-val">{{ kpiData.total }}</div>
        <div class="kpi-label">总工单</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#1677ff">{{ kpiData.processing }}</div>
        <div class="kpi-label">处理中</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#52c41a">{{ kpiData.closed }}</div>
        <div class="kpi-label">已关闭</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#ff4d4f">{{ kpiData.overdue }}</div>
        <div class="kpi-label">逾期</div>
      </div>
    </div>

    <div class="card">
      <!-- Tabs -->
      <div class="tabs" style="margin-bottom:16px">
        <div class="tab" :class="{ active: activeTab === 'all' }" @click="activeTab = 'all'">全部</div>
        <div class="tab" :class="{ active: activeTab === 'mine' }" @click="activeTab = 'mine'">我的</div>
        <div class="tab" :class="{ active: activeTab === 'pending' }" @click="activeTab = 'pending'">待处理</div>
      </div>

      <div class="card-header">
        <span></span>
        <button class="btn btn-primary btn-sm" @click="handleCreate">新建工单</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>工单号</th>
            <th>标题</th>
            <th>类型</th>
            <th>优先级</th>
            <th>状态</th>
            <th>提交人</th>
            <th>时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filteredData" :key="row.id">
            <td><code>{{ row.ticketNo }}</code></td>
            <td>{{ row.title }}</td>
            <td><span :class="'badge-' + typeBadge[row.type]">{{ row.type }}</span></td>
            <td><span :class="'badge-' + priorityBadge[row.priority]">{{ row.priority }}</span></td>
            <td><span :class="'badge-' + statusBadge[row.status]">{{ row.status }}</span></td>
            <td>{{ row.submitter }}</td>
            <td>{{ row.createdAt }}</td>
            <td>
              <a @click="toast.info(`查看工单 ${row.ticketNo}`)">查看</a>
            </td>
          </tr>
          <tr v-if="filteredData.length === 0">
            <td colspan="8" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTickets, createTicket } from '@/api/advanced'

const loading = ref(false)
const activeTab = ref('all')

const typeBadge: Record<string, string> = { IT: 'blue', HR: 'green', 财务: 'gold', 行政: 'default' }
const priorityBadge: Record<string, string> = { 紧急: 'red', 高: 'gold', 中: 'blue', 低: 'default' }
const statusBadge: Record<string, string> = { 待处理: 'gold', 处理中: 'blue', 已关闭: 'green', 逾期: 'red' }

interface TicketRow {
  id: number
  ticketNo: string
  title: string
  type: string
  priority: string
  status: string
  submitter: string
  createdAt: string
  isMine: boolean
}

const tableData = ref<TicketRow[]>([])

const kpiData = computed(() => {
  const total = tableData.value.length
  const processing = tableData.value.filter(r => r.status === '处理中').length
  const closed = tableData.value.filter(r => r.status === '已关闭').length
  const overdue = tableData.value.filter(r => r.status === '逾期').length
  return { total, processing, closed, overdue }
})

const filteredData = computed(() => {
  if (activeTab.value === 'mine') return tableData.value.filter(r => r.isMine)
  if (activeTab.value === 'pending') return tableData.value.filter(r => r.status === '待处理')
  return tableData.value
})

async function fetchList() {
  loading.value = true
  try {
    const res = await getTickets() as any
    const list = Array.isArray(res) ? res : (res?.records ?? res?.tickets ?? [])
    tableData.value = list as TicketRow[]
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleCreate() {
  try {
    await createTicket({})
    toast.success('工单创建成功')
    fetchList()
  } catch {
    toast.info('新建工单功能待后端实现')
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.kpi { text-align: center; padding: 20px; }
.kpi-val { font-size: 28px; font-weight: 700; color: #1677ff; }
.kpi-label { font-size: 13px; color: #999; margin-top: 4px; }
.tabs { display: flex; gap: 0; border-bottom: 1px solid #e8e8e8; }
.tab { padding: 8px 20px; cursor: pointer; color: #666; border-bottom: 2px solid transparent; transition: all 0.2s; }
.tab:hover { color: #1677ff; }
.tab.active { color: #1677ff; border-bottom-color: #1677ff; font-weight: 600; }
</style>
