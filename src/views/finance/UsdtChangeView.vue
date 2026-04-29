<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">USDT地址变更审批</div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:80px">员工</th>
            <th>旧地址</th>
            <th>新地址</th>
            <th style="width:120px">申请原因</th>
            <th style="width:80px">状态</th>
            <th style="width:120px">申请日期</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employee }}</td>
            <td style="font-family:monospace">{{ truncateAddr(row.oldAddress) }}</td>
            <td style="font-family:monospace">{{ truncateAddr(row.newAddress) }}</td>
            <td>{{ row.reason }}</td>
            <td>
              <span :class="statusBadge(row.status)">{{ row.status }}</span>
            </td>
            <td>{{ row.applyDate }}</td>
            <td>
              <template v-if="row.status === 'PENDING'">
                <button class="btn btn-green btn-sm" @click="handleApprove(row)">审批</button>
                <button class="btn btn-red btn-sm" style="margin-left:6px" @click="handleReject(row)">驳回</button>
              </template>
              <span v-else style="color:#999">已处理</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getUsdtChanges, approveUsdtChange, rejectUsdtChange } from '@/api/finance'
import { toast } from '@/utils/toast'

interface ChangeRow {
  id: number
  employee: string
  oldAddress: string
  newAddress: string
  reason: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  applyDate: string
}

/* ---- 数据 ---- */
const list = ref<ChangeRow[]>([])

const truncateAddr = (addr: string) => {
  if (!addr || addr.length < 14) return addr
  return addr.slice(0, 8) + '...' + addr.slice(-6)
}

const statusBadge = (status: string) => {
  const map: Record<string, string> = { PENDING: 'badge-orange', APPROVED: 'badge-green', REJECTED: 'badge-red' }
  return map[status] || 'badge-gray'
}

const handleApprove = async (row: ChangeRow) => {
  try {
    await approveUsdtChange(row.id)
    toast.success('审批通过')
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}

const handleReject = async (row: ChangeRow) => {
  try {
    await rejectUsdtChange(row.id, '信息不符')
    toast.success('已驳回')
  } catch (e: any) {
    toast.error(`驳回失败: ${e?.message || e}`)
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getUsdtChanges()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>
