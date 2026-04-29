<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">TOTP恢复申请</div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:80px">申请人</th>
            <th style="width:80px">工号</th>
            <th style="width:140px">申请原因</th>
            <th style="width:140px">申请时间</th>
            <th style="width:90px">身份验证</th>
            <th style="width:80px">状态</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.applicant }}</td>
            <td>{{ row.empNo }}</td>
            <td>{{ row.reason }}</td>
            <td>{{ row.applyTime }}</td>
            <td>
              <span :class="row.identityVerified ? 'badge-green' : 'badge-red'">
                {{ row.identityVerified ? '已验证' : '未验证' }}
              </span>
            </td>
            <td>
              <span :class="statusBadge(row.status)">{{ row.statusLabel }}</span>
            </td>
            <td>
              <template v-if="row.status === 'PENDING'">
                <button class="btn btn-green btn-sm" @click="handleApprove(row)">通过</button>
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
import { getTotpRecoveryRequests, approveTotpRecovery, rejectTotpRecovery } from '@/api/security'
import { toast } from '@/utils/toast'

interface RecoveryRow {
  id: number
  applicant: string
  empNo: string
  reason: string
  applyTime: string
  identityVerified: boolean
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  statusLabel: string
}

/* ---- 数据 ---- */
const list = ref<RecoveryRow[]>([])

const statusBadge = (status: string) => {
  const map: Record<string, string> = { PENDING: 'badge-orange', APPROVED: 'badge-green', REJECTED: 'badge-red' }
  return map[status] || 'badge-gray'
}

const handleApprove = async (row: RecoveryRow) => {
  try {
    await approveTotpRecovery(String(row.id))
    toast.success('已通过')
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}

const handleReject = async (row: RecoveryRow) => {
  try {
    await rejectTotpRecovery(String(row.id))
    toast.success('已驳回')
  } catch (e: any) {
    toast.error(`驳回失败: ${e?.message || e}`)
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getTotpRecoveryRequests()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>
