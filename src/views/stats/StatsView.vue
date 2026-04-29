<template>
  <div class="page-container">
    <!-- 过滤 -->
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap" @submit.prevent>
        <div class="form-group" style="margin-bottom:0">
          <label>时间范围</label>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="date" v-model="dateStart" style="width:140px" />
            <span>~</span>
            <input type="date" v-model="dateEnd" style="width:140px" />
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>序列</label>
          <select v-model="seqFilter" style="width:120px">
            <option value="">全部</option>
            <option value="Z">Z 综合</option>
            <option value="Y">Y 编制</option>
            <option value="J">J 敏捷</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>模块</label>
          <select v-model="moduleFilter" style="width:130px">
            <option value="">全部模块</option>
            <option value="perf">绩效（F1/F2/F3）</option>
            <option value="salary">薪酬（G1）</option>
            <option value="hr">人事（D1/D4）</option>
            <option value="audit">审计（J1）</option>
          </select>
        </div>
      </form>
    </div>

    <!-- KPI卡片 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px">
      <div class="card card-hover" v-for="s in kpiCards" :key="s.title" style="padding:16px">
        <div class="kpi">
          <div class="kpi-val" :style="{ color: s.color }">{{ s.value }}<span style="font-size:14px;margin-left:4px">{{ s.suffix }}</span></div>
          <div class="kpi-label">{{ s.title }}</div>
        </div>
        <div style="font-size:12px;color:#999;margin-top:4px">{{ s.desc }}</div>
      </div>
    </div>

    <!-- 图表区 第1行 -->
    <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-bottom:16px">
      <div class="card">
        <div class="card-title">各模块操作量趋势（近30天）</div>
        <v-chart :option="trendOption" style="height:260px" autoresize />
      </div>
      <div class="card">
        <div class="card-title">操作类型分布</div>
        <v-chart :option="opPieOption" style="height:260px" autoresize />
      </div>
    </div>

    <!-- 图表区 第2行 -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
      <div class="card">
        <div class="card-title">各序列绩效完成率</div>
        <v-chart :option="perfBarOption" style="height:240px" autoresize />
      </div>
      <div class="card">
        <div class="card-title">薪酬发放趋势（万CNY）</div>
        <v-chart :option="salaryTrendOption" style="height:240px" autoresize />
      </div>
    </div>

    <!-- 异常告警汇总 -->
    <div class="card">
      <div class="card-title">异常告警汇总（近7天）</div>
      <table>
        <thead>
          <tr>
            <th style="width:80px">等级</th>
            <th style="width:100px">模块</th>
            <th>告警内容</th>
            <th style="width:160px">时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in alertList" :key="record.id">
            <td>
              <span :class="record.level === 'ERROR' ? 'badge-red' : 'badge-gold'">{{ record.level }}</span>
            </td>
            <td>
              <span class="badge-gray">{{ record.module }}</span>
            </td>
            <td>{{ record.message }}</td>
            <td>{{ record.time }}</td>
          </tr>
          <tr v-if="alertList.length === 0">
            <td colspan="4" style="text-align:center;color:#999">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getKpi, getModuleActivity, getModuleTrend } from '@/api/stats'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

const dateStart = ref('')
const dateEnd = ref('')
const seqFilter = ref('')
const moduleFilter = ref('')

const kpiCards = [
  { title: '本月操作总量', value: 12483, suffix: '次', color: '#1677ff', desc: '全模块合计' },
  { title: '活跃用户', value: 3241, suffix: '人', color: '#52c41a', desc: '日均活跃' },
  { title: '审批通过率', value: 94.2, suffix: '%', color: '#faad14', desc: '本月' },
  { title: '异常告警', value: 7, suffix: '条', color: '#ff4d4f', desc: '近7天未处理' },
]

const days = Array.from({ length: 15 }, (_, i) => `4月${i + 1}日`)

const trendOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['绩效', '薪酬', '人事', '审批'], top: 0 },
  grid: { left: 40, right: 20, top: 36, bottom: 20 },
  xAxis: { type: 'category', data: days, boundaryGap: false },
  yAxis: { type: 'value' },
  series: [
    { name: '绩效', type: 'line', smooth: true, data: [120, 132, 101, 134, 90, 0, 0, 230, 210, 180, 200, 156, 190, 220, 210], itemStyle: { color: '#1677ff' } },
    { name: '薪酬', type: 'line', smooth: true, data: [20, 18, 25, 22, 30, 0, 0, 35, 32, 28, 40, 38, 42, 35, 38], itemStyle: { color: '#52c41a' } },
    { name: '人事', type: 'line', smooth: true, data: [80, 75, 90, 85, 0, 0, 0, 92, 88, 78, 85, 80, 95, 88, 82], itemStyle: { color: '#faad14' } },
    { name: '审批', type: 'line', smooth: true, data: [60, 70, 65, 80, 55, 0, 0, 75, 70, 60, 68, 72, 80, 75, 70], itemStyle: { color: '#722ed1' } },
  ],
})

const opPieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}次 ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['50%', '44%'],
    data: [
      { value: 4821, name: '查询', itemStyle: { color: '#1677ff' } },
      { value: 3210, name: '提交', itemStyle: { color: '#52c41a' } },
      { value: 2890, name: '审批', itemStyle: { color: '#faad14' } },
      { value: 1562, name: '导出', itemStyle: { color: '#722ed1' } },
    ],
    label: { show: false },
  }],
})

const perfBarOption = ref({
  tooltip: { trigger: 'axis' },
  grid: { left: 40, right: 20, top: 20, bottom: 20 },
  xAxis: { type: 'category', data: ['Z序列', 'Y序列', 'J序列'] },
  yAxis: { type: 'value', max: 100 },
  series: [{
    type: 'bar', data: [96, 89, 91], barMaxWidth: 60,
    itemStyle: { color: '#1677ff', borderRadius: [4, 4, 0, 0] },
    label: { show: true, position: 'top', formatter: '{c}%' },
  }],
})

const salaryTrendOption = ref({
  tooltip: { trigger: 'axis' },
  grid: { left: 50, right: 20, top: 20, bottom: 20 },
  xAxis: { type: 'category', data: ['2025Q3', '2025Q4', '2026Q1', '2026Q2(预)'], boundaryGap: false },
  yAxis: { type: 'value', name: '万CNY' },
  series: [{
    type: 'line', smooth: true, areaStyle: { opacity: 0.1 },
    data: [2341, 2589, 2841, 3100],
    itemStyle: { color: '#1677ff' },
  }],
})

const alertList = ref([
  { id: 1, level: 'ERROR', module: 'G1薪酬', message: 'PAYROLL_NODE5_OVERDUE：Node5节点超期未处理', time: '2026-04-12 14:23' },
  { id: 2, level: 'WARN', module: 'F1绩效', message: 'F1评估周期截止剩余48小时，仍有12人未提交', time: '2026-04-13 09:00' },
  { id: 3, level: 'ERROR', module: 'J1审计', message: 'AUDIT_SNAPSHOT_BROKEN：权限快照哈希链断裂', time: '2026-04-11 22:15' },
  { id: 4, level: 'WARN', module: 'A1认证', message: 'L6账号连续2次TOTP验证失败（距冻结还差1次）', time: '2026-04-13 08:41' },
])

const alertColumns = [
  { title: '等级', key: 'level', width: 80 },
  { title: '模块', key: 'module', width: 100 },
  { title: '告警内容', dataIndex: 'message' },
  { title: '时间', dataIndex: 'time', width: 160 },
]

async function fetchStats() {
  try {
    const [kpiRes, actRes, trendRes] = await Promise.all([getKpi(), getModuleActivity(), getModuleTrend()])
    if (Array.isArray(kpiRes) && kpiRes.length > 0) {
      kpiCards.splice(0, kpiCards.length, ...kpiRes.map((k: any) => ({
        title: k.title ?? k.label, value: k.value, suffix: k.suffix ?? '', color: k.color ?? '#1677ff', desc: k.desc ?? '',
      })))
    }
    if (Array.isArray(actRes) && actRes.length > 0) {
      alertList.value = actRes.map((a, i) => ({
        id: i + 1, level: a.level, module: a.module, message: a.message, time: new Date().toLocaleString('zh-CN'),
      }))
    }
    if (trendRes && (trendRes as any).days) {
      const t = trendRes as any
      trendOption.value.xAxis.data = t.days
      trendOption.value.series[0].data = t.perf
      trendOption.value.series[1].data = t.salary
      trendOption.value.series[2].data = t.hr
      trendOption.value.series[3].data = t.approval
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchStats)
</script>

<style scoped>
.page-container { padding: 0; }

.card-hover {
  transition: box-shadow 0.2s;
}
.card-hover:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

.kpi-val {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.3;
}
.kpi-label {
  font-size: 13px;
  color: var(--text-secondary, #666);
  margin-top: 2px;
}
</style>
