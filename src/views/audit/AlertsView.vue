<template>
  <div class="page-container">
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card" style="cursor:pointer" v-for="c in alertCards" :key="c.label" @click="filterByType(c.type)">
        <div class="kpi">
          <div class="kpi-label">{{ c.label }}</div>
          <div class="kpi-value" :style="{ color: c.color }">{{ c.value }}</div>
        </div>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1.4fr 1fr;gap:16px;margin-bottom:16px">
      <div class="card">
        <div class="card-header">近7日告警趋势</div>
        <div class="card-body"><v-chart :option="lineOption" style="height:220px" autoresize /></div>
      </div>
      <div class="card">
        <div class="card-header">告警类型分布</div>
        <div class="card-body"><v-chart :option="pieOption" style="height:220px" autoresize /></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>告警监控列表</span>
        <select v-model="severityFilter" style="width:120px">
          <option value="">全部级别</option>
          <option value="CRITICAL">严重</option>
          <option value="HIGH">高</option>
          <option value="MEDIUM">中</option>
        </select>
      </div>
      <div class="card-body">
        <table class="table">
          <thead>
            <tr>
              <th style="width:160px">告警时间</th>
              <th style="width:80px">级别</th>
              <th style="width:110px">类型</th>
              <th>描述</th>
              <th style="width:90px">涉及人员</th>
              <th style="width:90px">状态</th>
              <th style="width:110px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in alertData" :key="record.id">
              <td>{{ record.alertTime }}</td>
              <td><span :class="'badge-' + sevBadge[record.severity]">{{ sevText[record.severity] }}</span></td>
              <td><span :class="'badge-' + typeBadge[record.alertType]">{{ typeText[record.alertType] }}</span></td>
              <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.description }}</td>
              <td>{{ record.target }}</td>
              <td>
                <span :class="record.status === 'OPEN' ? 'badge-red' : record.status === 'INVESTIGATING' ? 'badge-blue' : 'badge-gray'">
                  {{ statusText[record.status] }}
                </span>
              </td>
              <td style="display:flex;gap:8px">
                <a href="javascript:;" @click="viewAlert(record)">详情</a>
                <a href="javascript:;" v-if="record.status === 'OPEN'" style="color:#faad14" @click="handleAlert(record)">处理</a>
                <a href="javascript:;" v-if="record.status === 'INVESTIGATING'" style="color:#52c41a" @click="confirmClose(record)">关闭</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 告警详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header">
          <span>告警详情</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailAlert">
          <table class="descriptions" style="margin-bottom:16px">
            <tr><th>告警时间</th><td colspan="3">{{ detailAlert.alertTime }}</td></tr>
            <tr>
              <th>级别</th>
              <td><span :class="'badge-' + sevBadge[detailAlert.severity]">{{ sevText[detailAlert.severity] }}</span></td>
              <th>类型</th>
              <td><span :class="'badge-' + typeBadge[detailAlert.alertType]">{{ typeText[detailAlert.alertType] }}</span></td>
            </tr>
            <tr>
              <th>涉及人员</th>
              <td>{{ detailAlert.target }}</td>
              <th>状态</th>
              <td>
                <span :class="detailAlert.status==='OPEN'?'badge-red':detailAlert.status==='INVESTIGATING'?'badge-blue':'badge-gray'">
                  {{ statusText[detailAlert.status] }}
                </span>
              </td>
            </tr>
            <tr><th>告警描述</th><td colspan="3">{{ detailAlert.description }}</td></tr>
          </table>
          <div class="divider"></div>
          <strong style="display:block;margin:12px 0 8px">处理记录</strong>
          <div class="timeline">
            <div class="timeline-item timeline-red">告警触发 &middot; {{ detailAlert.alertTime }} &middot; 系统自动检测</div>
            <div v-if="detailAlert.status!=='OPEN'" class="timeline-item timeline-orange">接受处理 &middot; 调查中 &middot; 安全团队</div>
            <div v-if="detailAlert.status==='CLOSED'" class="timeline-item timeline-green">告警关闭 &middot; 已处理完毕</div>
          </div>
          <div v-if="detailAlert.status==='OPEN'" style="text-align:right;margin-top:16px">
            <button class="btn btn-primary" @click="handleAlert(detailAlert); detailVisible=false">接受处理</button>
          </div>
          <div v-if="detailAlert.status==='INVESTIGATING'" style="text-align:right;margin-top:16px">
            <button class="btn" style="color:#52c41a" @click="confirmCloseDetail">关闭告警</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getAlerts, resolveAlert, getAlertTrend } from '@/api/audit'

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

const severityFilter = ref('')
const detailVisible = ref(false)
const detailAlert = ref<any>(null)

const alertCards = [
  { label: '严重告警', value: 2, color: '#ff4d4f', type: 'CRITICAL' },
  { label: '高危告警', value: 5, color: '#fa8c16', type: 'HIGH' },
  { label: '中危告警', value: 8, color: '#faad14', type: 'MEDIUM' },
  { label: '今日已处理', value: 12, color: '#52c41a', type: '' },
]

const sevBadge: Record<string, string> = { CRITICAL: 'red', HIGH: 'orange', MEDIUM: 'yellow' }
const sevText: Record<string, string> = { CRITICAL: '严重', HIGH: '高', MEDIUM: '中' }
const typeBadge: Record<string, string> = { HASH_BREAK: 'red', UNAUTH_ACCESS: 'orange', ABNORMAL_EXPORT: 'purple', CROSS_REGION: 'blue', DBA_TOUCH: 'red' }
const typeText: Record<string, string> = { HASH_BREAK: '哈希链断裂', UNAUTH_ACCESS: '非授权访问', ABNORMAL_EXPORT: '异常导出', CROSS_REGION: '跨地区登录', DBA_TOUCH: 'DBA直接接触' }
const statusText: Record<string, string> = { OPEN: '待处理', INVESTIGATING: '调查中', CLOSED: '已关闭' }

const lineOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['严重', '高危', '中危'] },
  grid: { left: 40, right: 20, top: 30, bottom: 20 },
  xAxis: { type: 'category', data: ['4/7', '4/8', '4/9', '4/10', '4/11', '4/12', '4/13'] },
  yAxis: { type: 'value', name: '告警数' },
  series: [
    { name: '严重', type: 'line', data: [0, 1, 0, 0, 1, 0, 2], itemStyle: { color: '#ff4d4f' }, smooth: true },
    { name: '高危', type: 'line', data: [2, 3, 1, 4, 2, 3, 5], itemStyle: { color: '#fa8c16' }, smooth: true },
    { name: '中危', type: 'line', data: [5, 4, 7, 3, 6, 5, 8], itemStyle: { color: '#faad14' }, smooth: true },
  ],
})

const pieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}次 ({d}%)' },
  legend: { bottom: 0, type: 'scroll' },
  series: [{
    type: 'pie', radius: ['35%', '60%'], center: ['50%', '44%'],
    data: [
      { value: 2, name: '哈希链断裂', itemStyle: { color: '#ff4d4f' } },
      { value: 8, name: '非授权访问', itemStyle: { color: '#fa8c16' } },
      { value: 5, name: '异常导出', itemStyle: { color: '#722ed1' } },
      { value: 6, name: '跨地区登录', itemStyle: { color: '#1677ff' } },
      { value: 3, name: 'DBA接触', itemStyle: { color: '#eb2f96' } },
    ],
    label: { show: false },
  }],
})

const alertData = ref<any[]>([])

function filterByType(type: string) { severityFilter.value = type || '' }
function viewAlert(record: any) { detailAlert.value = record; detailVisible.value = true }
async function handleAlert(record: any) {
  record.status = 'INVESTIGATING'
  toast.success('已接受处理，进入调查中')
}
function confirmClose(record: any) {
  if (confirm('确认关闭该告警？')) { closeAlert(record) }
}
function confirmCloseDetail() {
  if (confirm('确认关闭该告警？')) { closeAlert(detailAlert.value); detailVisible.value = false }
}
async function closeAlert(record: any) {
  try {
    await resolveAlert(record.id, '已处理关闭')
    record.status = 'CLOSED'
    toast.success('告警已关闭')
  } catch (e: any) {
    toast.error(`关闭失败: ${e?.message || e}`)
  }
}

async function fetchAlerts() {
  try {
    const res = await getAlerts({ page: 1, size: 20, severity: severityFilter.value || undefined })
    if (res && (res as any).records?.length > 0) {
      alertData.value = (res as any).records
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

async function fetchAlertTrend() {
  try {
    const res = await getAlertTrend()
    if (res && (res as any).dates) {
      lineOption.value.xAxis.data = (res as any).dates
      lineOption.value.series[0].data = (res as any).critical
      lineOption.value.series[1].data = (res as any).high
      lineOption.value.series[2].data = (res as any).medium
    }
  } catch (e: any) {
    toast.error(`加载趋势失败: ${e?.message || e}`)
  }
}

onMounted(() => { fetchAlerts(); fetchAlertTrend() })
</script>

<style scoped>
.page-container { padding: 0; }
.timeline { padding-left: 16px; border-left: 2px solid #f0f0f0; }
.timeline-item { padding: 6px 0 6px 12px; font-size: 13px; position: relative; }
.timeline-item::before { content: ''; position: absolute; left: -21px; top: 12px; width: 8px; height: 8px; border-radius: 50%; }
.timeline-red::before { background: #ff4d4f; }
.timeline-orange::before { background: #faad14; }
.timeline-green::before { background: #52c41a; }
</style>
