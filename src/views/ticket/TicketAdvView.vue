<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <span class="card-title">高级工单</span>
      <p style="color:#999;font-size:13px;margin-top:4px"><!-- TODO: 后端待建 -->带 SLA 跟踪的高级工单管理</p>
    </div>

    <!-- 筛选区 -->
    <div class="card" style="margin-bottom:16px">
      <form class="filter-form" @submit.prevent="fetchList">
        <div class="form-group">
          <label>类型</label>
          <select v-model="filters.type">
            <option value="">全部</option>
            <option value="IT">IT</option>
            <option value="HR">HR</option>
            <option value="财务">财务</option>
            <option value="行政">行政</option>
          </select>
        </div>
        <div class="form-group">
          <label>优先级</label>
          <select v-model="filters.priority">
            <option value="">全部</option>
            <option value="紧急">紧急</option>
            <option value="高">高</option>
            <option value="中">中</option>
            <option value="低">低</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="filters.status">
            <option value="">全部</option>
            <option value="待处理">待处理</option>
            <option value="处理中">处理中</option>
            <option value="已关闭">已关闭</option>
            <option value="逾期">逾期</option>
          </select>
        </div>
        <div class="form-group">
          <label>开始日期</label>
          <input type="date" v-model="filters.startDate" />
        </div>
        <div class="form-group">
          <label>结束日期</label>
          <input type="date" v-model="filters.endDate" />
        </div>
        <div class="form-group" style="align-self:flex-end">
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" type="submit">查询</button>
            <button class="btn" type="button" @click="resetFilters">重置</button>
          </div>
        </div>
      </form>
    </div>

    <!-- 表格 -->
    <div class="card">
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
            <th>处理人</th>
            <th>SLA剩余</th>
            <th>评分</th>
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
            <td>{{ row.handler || '—' }}</td>
            <td>
              <span :style="{ color: row.slaRemaining.startsWith('-') ? '#ff4d4f' : '#52c41a', fontWeight: '600' }">
                {{ row.slaRemaining }}
              </span>
            </td>
            <td>{{ row.rating ? row.rating + '/5' : '—' }}</td>
            <td>{{ row.createdAt }}</td>
            <td>
              <a @click="toast.info(`查看工单 ${row.ticketNo}`)">详情</a>
            </td>
          </tr>
          <tr v-if="filteredData.length === 0">
            <td colspan="11" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTickets } from '@/api/advanced'

const loading = ref(false)

const typeBadge: Record<string, string> = { IT: 'blue', HR: 'green', 财务: 'gold', 行政: 'default' }
const priorityBadge: Record<string, string> = { 紧急: 'red', 高: 'gold', 中: 'blue', 低: 'default' }
const statusBadge: Record<string, string> = { 待处理: 'gold', 处理中: 'blue', 已关闭: 'green', 逾期: 'red' }

const filters = reactive({ type: '', priority: '', status: '', startDate: '', endDate: '' })

interface AdvTicketRow {
  id: number
  ticketNo: string
  title: string
  type: string
  priority: string
  status: string
  submitter: string
  handler: string
  slaRemaining: string
  rating: number | null
  createdAt: string
}

const tableData = ref<AdvTicketRow[]>([])

const filteredData = computed(() => {
  return tableData.value.filter(r => {
    if (filters.type && r.type !== filters.type) return false
    if (filters.priority && r.priority !== filters.priority) return false
    if (filters.status && r.status !== filters.status) return false
    if (filters.startDate && r.createdAt < filters.startDate) return false
    if (filters.endDate && r.createdAt > filters.endDate) return false
    return true
  })
})

function resetFilters() {
  Object.assign(filters, { type: '', priority: '', status: '', startDate: '', endDate: '' })
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getTickets()
    tableData.value = res as unknown as AdvTicketRow[]
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.filter-form { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
</style>
