<template>
  <!-- #36 J1月度审计报告 -->
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <span style="font-weight:600;font-size:15px">月度审计报告</span>
          <span style="margin-left:12px;color:#999;font-size:12px">每月1日 00:05 自动生成，Z-L5A1确认后归档</span>
        </div>
        <button class="btn" @click="fetchReports" :disabled="loading">{{ loading ? '加载中...' : '刷新' }}</button>
      </div>
    </div>

    <div v-if="loading" class="loading-text">加载中...</div>
    <table v-else-if="reportList.length > 0" class="table">
      <thead>
        <tr>
          <th style="width:120px">报告月份</th>
          <th style="width:140px">状态</th>
          <th style="width:110px">高风险操作</th>
          <th style="width:110px">角色码变更</th>
          <th style="width:100px">告警条数</th>
          <th style="width:120px">确认人</th>
          <th style="width:170px">生成时间</th>
          <th style="width:140px">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="record in reportList" :key="record.id">
          <td>{{ record.report_month }}</td>
          <td>
            <span :class="record.status === 'CONFIRMED' ? 'badge-green' : 'badge-yellow'">
              {{ record.status === 'CONFIRMED' ? '已确认' : '待Z-L5A1确认' }}
            </span>
          </td>
          <td>
            <span :class="record.high_risk_count > 10 ? 'badge-red' : record.high_risk_count > 5 ? 'badge-orange' : 'badge-green'">
              {{ record.high_risk_count }}
            </span>
          </td>
          <td>{{ record.role_change_count }}</td>
          <td>
            <span :class="record.alert_count > 0 ? 'badge-orange' : 'badge-green'">{{ record.alert_count }}</span>
          </td>
          <td>{{ record.confirmer_eid || '—' }}</td>
          <td>{{ record.generated_at }}</td>
          <td style="display:flex;gap:8px">
            <a href="javascript:;" style="color:#1677ff" @click="viewDetail(record)">详情</a>
            <button
              v-if="record.status === 'GENERATED'"
              class="btn btn-sm btn-primary"
              @click="confirmReport(record)"
              :disabled="confirming === record.id"
            >
              {{ confirming === record.id ? '确认中...' : '确认归档' }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-else style="text-align:center;padding:60px;color:#999">暂无月度审计报告</div>

    <!-- 报告详情侧面板 -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>月度审计报告详情</span>
          <button class="btn-close" @click="showDetail = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailRecord">
          <table class="descriptions">
            <tr><th>报告月份</th><td>{{ detailRecord.report_month }}</td></tr>
            <tr><th>状态</th><td>
              <span :class="detailRecord.status === 'CONFIRMED' ? 'badge-green' : 'badge-yellow'">
                {{ detailRecord.status === 'CONFIRMED' ? '已确认' : '待确认' }}
              </span>
            </td></tr>
            <tr><th>高风险操作数</th><td>{{ detailRecord.high_risk_count }} 条</td></tr>
            <tr><th>角色码变更</th><td>{{ detailRecord.role_change_count }} 次</td></tr>
            <tr><th>告警条数</th><td>{{ detailRecord.alert_count }} 条</td></tr>
            <tr><th>确认人</th><td>{{ detailRecord.confirmer_eid || '—' }}</td></tr>
            <tr><th>确认时间</th><td>{{ detailRecord.confirmed_at || '—' }}</td></tr>
            <tr><th>生成时间</th><td>{{ detailRecord.generated_at }}</td></tr>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const loading  = ref(false)
const confirming = ref<number | null>(null)
const reportList = ref<any[]>([])
const showDetail = ref(false)
const detailRecord = ref<any>(null)

async function fetchReports() {
  loading.value = true
  try {
    reportList.value = [
      { id: 1, report_month: '2026-03', status: 'CONFIRMED', high_risk_count: 3,  role_change_count: 1, alert_count: 0, confirmer_eid: 'Z-2025-00001', confirmed_at: '2026-04-01 00:35:00', generated_at: '2026-04-01 00:05:01' },
      { id: 2, report_month: '2026-04', status: 'GENERATED', high_risk_count: 12, role_change_count: 3, alert_count: 2, confirmer_eid: null, confirmed_at: null, generated_at: '2026-05-01 00:05:01' },
    ]
  } finally {
    loading.value = false
  }
}

async function confirmReport(record: any) {
  confirming.value = record.id
  try {
    await http.put(`/api/j1/workflow/report/${record.id}/confirm`)
    toast.success(`报告 ${record.report_month} 已确认归档`)
    fetchReports()
  } catch (e: any) {
    toast.error('确认失败：' + (e?.message ?? ''))
  } finally {
    confirming.value = null
  }
}

function viewDetail(record: any) {
  detailRecord.value = record
  showDetail.value = true
}

onMounted(fetchReports)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
</style>
