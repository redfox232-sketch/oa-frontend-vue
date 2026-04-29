<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">跨区域调动</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="handleApply">发起调动</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>ID</th>
            <th>员工</th>
            <th>原区域</th>
            <th>目标区域</th>
            <th>原部门</th>
            <th>目标部门</th>
            <th>调动原因</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employee }}</td>
            <td>{{ row.fromRegion }}</td>
            <td>{{ row.toRegion }}</td>
            <td>{{ row.fromDept }}</td>
            <td>{{ row.toDept }}</td>
            <td>{{ row.reason }}</td>
            <td>
              <span :class="'badge-' + statusMap[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <a v-if="row.status === 'PENDING'" @click="toast.info('审批功能开发中')">审批</a>
              <span v-else style="color:#999">—</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="9" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getCrossRegionList, applyCrossRegion } from '@/api/advanced'

const loading = ref(false)

const statusMap: Record<string, string> = { PENDING: 'gold', APPROVED: 'green', REJECTED: 'red', COMPLETED: 'blue' }
const statusText: Record<string, string> = { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已驳回', COMPLETED: '已完成' }

interface CrossRegionRow {
  id: number
  employee: string
  fromRegion: string
  toRegion: string
  fromDept: string
  toDept: string
  reason: string
  status: string
}

const tableData = ref<CrossRegionRow[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await getCrossRegionList() as any
    const list = Array.isArray(res) ? res : (res?.records ?? res?.tokens ?? [])
    tableData.value = list as CrossRegionRow[]
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleApply() {
  try {
    await applyCrossRegion({})
    toast.success('调动申请已提交')
    fetchList()
  } catch {
    toast.info('功能待后端实现')
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
</style>
