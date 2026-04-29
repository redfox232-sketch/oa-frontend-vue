<template>
  <div class="page-container">
    <!-- KPI 行 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px">
      <div class="card kpi">
        <div class="kpi-val">{{ stats.issued }}</div>
        <div class="kpi-label">已发放</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#52c41a">{{ stats.valid }}</div>
        <div class="kpi-label">有效</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#faad14">{{ stats.expired }}</div>
        <div class="kpi-label">过期</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#ff4d4f">{{ stats.revoked }}</div>
        <div class="kpi-label">作废</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">电子工牌</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="handleIssue">签发工牌</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>EID号</th>
            <th>员工</th>
            <th>部门</th>
            <th>签发日期</th>
            <th>有效期至</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td><code>{{ row.eidNo }}</code></td>
            <td>{{ row.employee }}</td>
            <td>{{ row.dept }}</td>
            <td>{{ row.issuedAt }}</td>
            <td>{{ row.validUntil }}</td>
            <td>
              <span :class="'badge-' + statusMap[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <button
                v-if="row.status === 'VALID'"
                class="btn btn-red btn-sm"
                @click="handleRevoke(row)"
              >作废</button>
              <span v-else style="color:#999">—</span>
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
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getEidList, issueEid, revokeEid } from '@/api/ops'

const loading = ref(false)

const statusMap: Record<string, string> = { VALID: 'green', EXPIRED: 'gold', REVOKED: 'red' }
const statusText: Record<string, string> = { VALID: '有效', EXPIRED: '过期', REVOKED: '作废' }

interface EidRow {
  id: number
  eidNo: string
  employee: string
  dept: string
  issuedAt: string
  validUntil: string
  status: string
}

const tableData = ref<EidRow[]>([])

const stats = computed(() => {
  const issued = tableData.value.length
  const valid = tableData.value.filter(r => r.status === 'VALID').length
  const expired = tableData.value.filter(r => r.status === 'EXPIRED').length
  const revoked = tableData.value.filter(r => r.status === 'REVOKED').length
  return { issued, valid, expired, revoked }
})

async function fetchList() {
  loading.value = true
  try {
    const res = await getEidList()
    tableData.value = Array.isArray(res) ? (res as EidRow[]) : ((res as any)?.records ?? [])
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleIssue() {
  try {
    await issueEid({})
    toast.success('签发成功')
    fetchList()
  } catch {
    toast.info('签发功能待后端实现')
  }
}

async function handleRevoke(row: EidRow) {
  if (!confirm(`确定作废 ${row.employee} 的工牌 ${row.eidNo}？`)) return
  try {
    await revokeEid(row.id)
    toast.success('工牌已作废')
    row.status = 'REVOKED'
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
.kpi { text-align: center; padding: 20px; }
.kpi-val { font-size: 28px; font-weight: 700; color: #1677ff; }
.kpi-label { font-size: 13px; color: #999; margin-top: 4px; }
</style>
