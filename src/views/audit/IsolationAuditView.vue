<template>
  <div class="page-container">
    <!-- 禁止导出警告 -->
    <div class="alert alert-warning" style="margin-bottom:16px">
      <strong>根据E1-ISOLATE规定，本审计记录禁止导出（AUDIT_FIELD_MASKED）</strong>
    </div>

    <!-- 顶部说明卡片 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-body">
        <div style="margin-bottom:12px">
          <span style="font-size:16px;font-weight:600">B表数据隔离审计（E1-ISOLATE）</span>
          <span style="color:#888;margin-left:12px;font-size:13px">J序列用户访问报销模块时，系统自动过滤B表派驻员工数据。本页面记录所有隔离事件，供管理员审计。</span>
        </div>
        <div class="alert alert-info">
          <strong>隔离规则说明</strong>
          <div style="font-size:12px;margin-top:4px">J序列员工（J-序列工号）访问报销（EXPENSE）模块时，系统依据 E1-ISOLATE 策略自动过滤 B表派驻员工相关数据。被过滤的字段将以 [MASKED] 占位符替代，访问行为实时写入本审计日志。ACCESS_DENIED 表示被完全拦截的越权访问尝试。</div>
        </div>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card"><div class="kpi"><div class="kpi-label">近7日隔离事件数</div><div class="kpi-value" style="color:#faad14">{{ stats.totalIsolations }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">涉及J序列用户数</div><div class="kpi-value" style="color:#1890ff">{{ stats.jSeriesUsers }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">涉及B表员工数</div><div class="kpi-value" style="color:#722ed1">{{ stats.bTableEmployees }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">未授权访问拦截数</div><div class="kpi-value" style="color:#ff4d4f">{{ stats.accessDenied }}</div></div></div>
    </div>

    <!-- 搜索栏 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-body">
        <form class="form-inline">
          <div class="form-group">
            <label>时间范围</label>
            <input type="date" v-model="searchForm.dateFrom" style="width:160px" />
            <span style="margin:0 4px">~</span>
            <input type="date" v-model="searchForm.dateTo" style="width:160px" />
          </div>
          <div class="form-group">
            <label>J序列工号</label>
            <input v-model="searchForm.actorEid" placeholder="如 J-L3B1" style="width:140px" />
          </div>
          <div class="form-group">
            <label>操作类型</label>
            <select v-model="searchForm.operationType" style="width:160px">
              <option value="">全部</option>
              <option value="DATA_ACCESS">DATA_ACCESS</option>
              <option value="FILTER_APPLIED">FILTER_APPLIED</option>
              <option value="ACCESS_DENIED">ACCESS_DENIED</option>
            </select>
          </div>
          <div class="form-group" style="display:flex;gap:8px">
            <button type="button" class="btn btn-primary" @click="fetchAuditLogs">查询</button>
            <button type="button" class="btn" @click="resetSearch">重置</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 主表格 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>隔离审计日志</span>
        <span class="badge-purple">E1-ISOLATE &middot; EXPENSE模块</span>
      </div>
      <div class="card-body">
        <div v-if="loading" class="loading-text">加载中...</div>
        <table v-else class="table">
          <thead>
            <tr>
              <th style="width:80px">事件ID</th>
              <th style="width:160px">操作时间</th>
              <th style="width:110px">J序列用户</th>
              <th style="width:100px">角色码</th>
              <th style="width:110px">访问模块</th>
              <th style="width:120px">隔离结果</th>
              <th>操作详情</th>
              <th style="width:130px">哈希值</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in auditList" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.eventTime }}</td>
              <td>{{ record.actorEid }}</td>
              <td>{{ record.actorRoleCode }}</td>
              <td>{{ record.targetModule }}</td>
              <td><span :class="'badge-' + opTypeBadge[record.operationType]">{{ record.operationType }}</span></td>
              <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="record.details">{{ record.details }}</td>
              <td><code style="font-size:11px">{{ record.hash ? record.hash.substring(0, 8) + '...' : '-' }}</code></td>
            </tr>
          </tbody>
        </table>
        <div class="table-footer">共 {{ auditList.length }} 条</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const loading = ref(false)
const auditList = ref<any[]>([])

const searchForm = reactive({
  dateFrom: '',
  dateTo: '',
  actorEid: '',
  operationType: '',
})

const stats = reactive({
  totalIsolations: 0,
  jSeriesUsers: 0,
  bTableEmployees: 0,
  accessDenied: 0,
})

const opTypeBadge: Record<string, string> = {
  FILTER_APPLIED: 'blue',
  DATA_ACCESS: 'green',
  ACCESS_DENIED: 'red',
}

async function fetchAuditLogs() {
  loading.value = true
  try {
    const params: Record<string, any> = { targetModule: 'EXPENSE', page: 1, size: 20 }
    if (searchForm.actorEid) params.actorEid = searchForm.actorEid
    if (searchForm.operationType) params.operationType = searchForm.operationType
    if (searchForm.dateFrom) params.startTime = searchForm.dateFrom
    if (searchForm.dateTo) params.endTime = searchForm.dateTo

    const res = await http.get<any>('/api/j1/audit/query', params)
    const records = (res as any)?.records || (res as any)?.data || res
    auditList.value = Array.isArray(records) ? records : []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function fetchStats() {
  try {
    const res = await http.get<any>('/api/j1/audit/stats', { days: 7 })
    const data = res as any
    stats.totalIsolations = data?.totalCount ?? 0
    stats.jSeriesUsers = data?.jSeriesUsers ?? 0
    stats.bTableEmployees = data?.bTableEmployees ?? 0
    stats.accessDenied = data?.byType?.find((t: any) => t.operationType === 'ACCESS_DENIED')?.cnt ?? 0
  } catch (e: any) {
    toast.error(`加载统计失败: ${e?.message || e}`)
  }
}

function resetSearch() {
  searchForm.dateFrom = ''
  searchForm.dateTo = ''
  searchForm.actorEid = ''
  searchForm.operationType = ''
  fetchAuditLogs()
}

onMounted(() => {
  fetchAuditLogs()
  fetchStats()
})
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
.table-footer { font-size: 12px; color: #999; padding: 8px 0; text-align: right; }
</style>
