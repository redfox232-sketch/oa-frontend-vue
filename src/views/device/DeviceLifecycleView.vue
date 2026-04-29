<template>
  <div class="page-container">
    <div class="card" style="margin-bottom: 16px">
      <span class="card-title">设备生命周期</span>
      <p style="color:#999;font-size:13px;margin-top:4px"><!-- TODO: 后端待建 -->追踪所有设备从注册到报废的完整生命周期</p>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">设备列表</span>
        <button class="btn btn-primary btn-sm" @click="fetchList">刷新</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>设备ID</th>
            <th>类型</th>
            <th>品牌型号</th>
            <th>持有人</th>
            <th>状态</th>
            <th>注册日期</th>
            <th>最后检查</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.deviceId }}</td>
            <td>{{ row.type }}</td>
            <td>{{ row.brandModel }}</td>
            <td>{{ row.holder }}</td>
            <td>
              <span :class="'badge-' + statusMap[row.status]">{{ row.status }}</span>
            </td>
            <td>{{ row.registeredAt }}</td>
            <td>{{ row.lastCheckAt }}</td>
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
import { getDeviceLifecycle } from '@/api/ops'

const loading = ref(false)

const statusMap: Record<string, string> = {
  ACTIVE: 'green',
  DECOMMISSIONED: 'default',
  LOST: 'red',
}

interface DeviceRow {
  id: number
  deviceId: string
  type: string
  brandModel: string
  holder: string
  status: string
  registeredAt: string
  lastCheckAt: string
}

const tableData = ref<DeviceRow[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await getDeviceLifecycle() as any
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list as DeviceRow[]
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
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
</style>
