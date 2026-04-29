<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="card-title" style="margin:0">审计链验证</div>
        <span :class="chainValid ? 'badge-green' : 'badge-red'">
          {{ chainValid ? 'VALID' : 'BROKEN' }}
        </span>
        <div style="margin-left:auto">
          <button class="btn btn-primary" :disabled="verifying" @click="handleVerify">
            {{ verifying ? '验证中...' : '验证审计链' }}
          </button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:12px">审计区块列表</div>
      <table>
        <thead>
          <tr>
            <th style="width:80px">区块ID</th>
            <th>哈希值</th>
            <th style="width:100px">操作类型</th>
            <th style="width:80px">操作人</th>
            <th style="width:160px">时间戳</th>
            <th>上一哈希</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.blockId">
            <td>{{ row.blockId }}</td>
            <td style="font-family:monospace">{{ truncateHash(row.hash) }}</td>
            <td>{{ row.opType }}</td>
            <td>{{ row.operator }}</td>
            <td>{{ row.timestamp }}</td>
            <td style="font-family:monospace">{{ truncateHash(row.prevHash) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getAuditChain, verifyAuditChain } from '@/api/security'
import { toast } from '@/utils/toast'

interface AuditBlock {
  blockId: number
  hash: string
  opType: string
  operator: string
  timestamp: string
  prevHash: string
}

const chainValid = ref(true)
const verifying = ref(false)

/* ---- 数据 ---- */
const list = ref<AuditBlock[]>([])

const truncateHash = (hash: string) => {
  if (!hash || hash.length < 16) return hash
  return hash.slice(0, 10) + '...' + hash.slice(-8)
}

const handleVerify = async () => {
  verifying.value = true
  try {
    await verifyAuditChain()
    chainValid.value = true
    toast.success('审计链验证通过')
  } catch (e: any) {
    chainValid.value = false
    toast.error(`验证失败: ${e?.message || e}`)
  } finally {
    verifying.value = false
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getAuditChain()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>
