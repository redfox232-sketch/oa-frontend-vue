<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">USDT双签管理</div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:80px">员工</th>
            <th style="width:120px">金额(USDT)</th>
            <th>钱包地址</th>
            <th style="width:100px">签名1</th>
            <th style="width:100px">签名2</th>
            <th style="width:120px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employee }}</td>
            <td>{{ (row.amount || 0).toLocaleString() }}</td>
            <td style="font-family:monospace">{{ truncateAddr(row.walletAddress || '') }}</td>
            <td>
              <span :class="row.sign1 === 'SIGNED' ? 'badge-green' : 'badge-gold'">
                {{ row.sign1 }}
              </span>
            </td>
            <td>
              <span :class="row.sign2 === 'SIGNED' ? 'badge-green' : 'badge-gold'">
                {{ row.sign2 }}
              </span>
            </td>
            <td>
              <button
                class="btn btn-primary btn-sm"
                :disabled="row.sign1 === 'SIGNED' && row.sign2 === 'SIGNED'"
                @click="handleSign(row)"
              >
                签署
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
import { getUsdtDualSignList, signUsdt } from '@/api/finance'
import { toast } from '@/utils/toast'

interface DualSignRow {
  id: number
  employee: string
  amount: number
  walletAddress: string
  sign1: 'SIGNED' | 'PENDING'
  sign2: 'SIGNED' | 'PENDING'
}

/* ---- 数据 ---- */
const list = ref<DualSignRow[]>([])

const truncateAddr = (addr: string) => {
  if (!addr || addr.length < 14) return addr
  return addr.slice(0, 8) + '...' + addr.slice(-6)
}

const handleSign = async (row: DualSignRow) => {
  const role = row.sign1 === 'PENDING' ? 'SIGNER_1' : 'SIGNER_2'
  try {
    await signUsdt(row.id, role)
    toast.success('签署成功')
  } catch (e: any) {
    toast.error(`签署失败: ${e?.message || e}`)
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getUsdtDualSignList()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>
