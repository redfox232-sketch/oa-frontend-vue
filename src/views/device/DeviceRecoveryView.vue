<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">设备回收</span>
        <button class="btn btn-sm" @click="fetchList">刷新</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>工单ID</th>
            <th>员工</th>
            <th>设备类型</th>
            <th>设备序列号</th>
            <th>发起日期</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.ticketId }}</td>
            <td>{{ row.employee }}</td>
            <td>{{ row.deviceType }}</td>
            <td>{{ row.serialNumber }}</td>
            <td>{{ row.createdAt }}</td>
            <td>
              <span :class="'badge-' + statusMap[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <button
                v-if="row.status === 'PENDING'"
                class="btn btn-green btn-sm"
                @click="handleConfirm(row)"
              >确认回收</button>
              <span v-else style="color:#999">已处理</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listRecoveryTickets, confirmRecoveryTicket } from '@/api/hr'

const loading = ref(false)

const statusMap: Record<string, string> = { PENDING: 'gold', CONFIRMED: 'green', CANCELLED: 'default' }
const statusText: Record<string, string> = { PENDING: '待回收', CONFIRMED: '已回收', CANCELLED: '已取消' }

interface RecoveryRow {
  id: number
  ticketId: string
  employee: string
  deviceType: string
  serialNumber: string
  createdAt: string
  status: string
}

const tableData = ref<RecoveryRow[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await listRecoveryTickets()
    tableData.value = res as unknown as RecoveryRow[]
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleConfirm(row: RecoveryRow) {
  if (!confirm(`确认回收 ${row.employee} 的 ${row.deviceType}（${row.serialNumber}）？`)) return
  try {
    await confirmRecoveryTicket(row.id)
    toast.success('回收确认成功')
    row.status = 'CONFIRMED'
  } catch {
    toast.error('操作失败')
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
