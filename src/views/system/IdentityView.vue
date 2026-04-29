<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">身份验证管理</div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:80px">员工</th>
            <th style="width:120px">验证类型</th>
            <th style="width:90px">验证状态</th>
            <th style="width:160px">最后验证时间</th>
            <th style="width:120px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employee }}</td>
            <td>
              <span :class="typeBadge(row.verifyType)">{{ row.verifyTypeLabel }}</span>
            </td>
            <td>
              <span :class="statusBadge(row.status)">{{ row.statusLabel }}</span>
            </td>
            <td>{{ row.lastVerifyTime }}</td>
            <td>
              <button
                class="btn btn-primary btn-sm"
                :disabled="row.status === 'VERIFIED'"
                @click="handleVerify(row)"
              >
                验证
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getIdentityList, verifyIdentity } from '@/api/security'
import { toast } from '@/utils/toast'

interface IdentityRow {
  id: number
  employee: string
  verifyType: 'FACE' | 'ID_CARD' | 'MANUAL'
  verifyTypeLabel: string
  status: 'VERIFIED' | 'PENDING' | 'EXPIRED'
  statusLabel: string
  lastVerifyTime: string
}

/* ---- 数据 ---- */
const list = ref<IdentityRow[]>([])

const typeBadge = (type: string) => {
  const map: Record<string, string> = { FACE: 'badge-blue', ID_CARD: 'badge-purple', MANUAL: 'badge-orange' }
  return map[type] || 'badge-gray'
}

const statusBadge = (status: string) => {
  const map: Record<string, string> = { VERIFIED: 'badge-green', PENDING: 'badge-orange', EXPIRED: 'badge-red' }
  return map[status] || 'badge-gray'
}

const handleVerify = async (row: IdentityRow) => {
  try {
    await verifyIdentity(String(row.id))
    toast.success('验证成功')
  } catch (e: any) {
    toast.error(`验证失败: ${e?.message || e}`)
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getIdentityList()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>
