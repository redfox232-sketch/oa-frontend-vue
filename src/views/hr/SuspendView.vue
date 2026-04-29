<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">停职管理</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="handleCreate">发起停职</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>ID</th>
            <th>员工</th>
            <th>部门</th>
            <th>停职原因</th>
            <th>发起人</th>
            <th>开始日期</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employee }}</td>
            <td>{{ row.dept }}</td>
            <td>{{ row.reason }}</td>
            <td>{{ row.initiator }}</td>
            <td>{{ row.startDate }}</td>
            <td>
              <span :class="'badge-' + (row.status === 'ACTIVE' ? 'red' : 'green')">
                {{ row.status === 'ACTIVE' ? '停职中' : '已解除' }}
              </span>
            </td>
            <td>
              <button
                v-if="row.status === 'ACTIVE'"
                class="btn btn-green btn-sm"
                @click="handleLift(row)"
              >解除停职</button>
              <span v-else style="color:#999">—</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="8" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getSuspendList, createSuspend, liftSuspend } from '@/api/advanced'

const loading = ref(false)

interface SuspendRow {
  id: number
  employee: string
  dept: string
  reason: string
  initiator: string
  startDate: string
  status: string
}

const tableData = ref<SuspendRow[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await getSuspendList() as any
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list as SuspendRow[]
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleCreate() {
  try {
    await createSuspend({})
    toast.success('停职发起成功')
    fetchList()
  } catch {
    toast.info('功能待后端实现')
  }
}

async function handleLift(row: SuspendRow) {
  if (!confirm(`确定解除 ${row.employee} 的停职？`)) return
  try {
    await liftSuspend(row.id)
    toast.success('停职已解除')
    row.status = 'LIFTED'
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
