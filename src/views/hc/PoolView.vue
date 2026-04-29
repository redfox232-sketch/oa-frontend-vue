<template>
  <div class="page-container">
    <!-- 总览卡片 -->
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="card stat-card" v-for="c in cards" :key="c.label">
        <div class="kpi">
          <div class="kpi-title">{{ c.label }}</div>
          <div class="kpi-value" :style="{ color: c.color }">{{ c.value }}</div>
          <div class="kpi-suffix-inline">{{ c.suffix }}</div>
        </div>
        <div style="font-size:12px;color:#999;margin-top:4px">{{ c.desc }}</div>
      </div>
    </div>

    <div class="chart-grid" style="margin-bottom:16px">
      <div class="card">
        <div class="card-header"><span class="card-title">各部门编制占用率</span></div>
        <div style="padding:16px">
          <v-chart :option="barOption" style="height:280px" autoresize />
        </div>
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title">编制状态分布</span></div>
        <div style="padding:16px">
          <v-chart :option="pieOption" style="height:280px" autoresize />
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">编制池明细</span>
        <div style="display:flex;gap:8px;align-items:center">
          <select v-model="seqFilter" style="width:120px">
            <option :value="undefined">全部序列</option>
            <option value="Z">Z序列</option>
            <option value="Y">Y序列</option>
            <option value="J">J序列</option>
          </select>
          <button class="btn btn-outline-primary" @click="openHcApply">申请HC</button>
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in filteredData" :key="record.id">
            <td>{{ record.dept }}</td>
            <td>
              <span :class="'badge-' + seqBadge[record.seq]">{{ record.seq }}序列</span>
            </td>
            <td>{{ record.total }}</td>
            <td>{{ record.active }}</td>
            <td>{{ record.pending }}</td>
            <td>{{ record.vacant }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress-bar" style="width:120px">
                  <div class="progress-bar-fill" :style="{
                    width: record.usagePct + '%',
                    background: record.usagePct >= 90 ? '#ff4d4f' : record.usagePct >= 75 ? '#faad14' : '#52c41a'
                  }"></div>
                </div>
                <span style="font-size:12px">{{ record.usagePct }}%</span>
              </div>
            </td>
            <td>
              <span v-if="record.usagePct >= 90" class="status-tag status-error">超编预警</span>
              <span v-else-if="record.usagePct >= 75" class="status-tag status-warning">接近上限</span>
              <span v-else class="status-tag status-success">正常</span>
            </td>
          </tr>
          <tr v-if="filteredData.length === 0">
            <td :colspan="columns.length" style="text-align:center;color:#999;padding:32px">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <div class="pagination-bar">
        <span>共 {{ filteredData.length }} 条</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getPool } from '@/api/hc'

use([CanvasRenderer, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])
const router = useRouter()
const seqFilter = ref(undefined as undefined | string)

const cards = [
  { label: '总编制数', value: 320, suffix: '个', color: '#1677ff', desc: '全集团核定编制' },
  { label: '已占用', value: 256, suffix: '个', color: '#52c41a', desc: '在职+已批待入职' },
  { label: '空缺坑位', value: 64, suffix: '个', color: '#faad14', desc: '可发起HC申请' },
  { label: '超编预警', value: 3, suffix: '个', color: '#ff4d4f', desc: '部门已超编' },
]

const seqBadge: Record<string, string> = { Z: 'blue', Y: 'gold', J: 'green' }

const barOption = ref({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { data: ['核定编制', '已占用'] },
  grid: { left: 80, right: 20, top: 30, bottom: 20 },
  xAxis: { type: 'value' },
  yAxis: { type: 'category', data: ['J序列业务', 'Y运营序列', 'Y产品序列', 'Z行政序列', 'Z技术序列'] },
  series: [
    { name: '核定编制', type: 'bar', data: [60, 45, 50, 80, 85], itemStyle: { color: '#e6f4ff' }, barWidth: 14 },
    { name: '已占用', type: 'bar', data: [52, 38, 42, 72, 52], itemStyle: { color: '#1677ff' }, barWidth: 14, barGap: '-100%' },
  ],
})

const pieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}个 ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['50%', '45%'],
    data: [
      { value: 256, name: '在职占用', itemStyle: { color: '#52c41a' } },
      { value: 18, name: '待入职预占', itemStyle: { color: '#1677ff' } },
      { value: 46, name: '空缺', itemStyle: { color: '#d9d9d9' } },
    ],
    label: { show: true, formatter: '{b}\n{d}%' },
  }],
})

const columns = [
  { title: '部门', dataIndex: 'dept', key: 'dept' },
  { title: '序列', key: 'seq', width: 90 },
  { title: '核定编制', dataIndex: 'total', key: 'total', width: 90 },
  { title: '在职人数', dataIndex: 'active', key: 'active', width: 90 },
  { title: '待入职', dataIndex: 'pending', key: 'pending', width: 80 },
  { title: '空缺', dataIndex: 'vacant', key: 'vacant', width: 70 },
  { title: '占用率', key: 'usage', width: 160 },
  { title: '状态', key: 'alert', width: 110 },
]

const tableData = ref<any[]>([])

const filteredData = computed(() => {
  if (!seqFilter.value) return tableData.value
  return tableData.value.filter(r => r.seq === seqFilter.value)
})

function openHcApply() { router.push('/hc/apply') }

async function fetchPool() {
  try {
    const res = await getPool(undefined)
    if (Array.isArray(res) && res.length > 0) {
      tableData.value = res.map((r: any) => ({
        id: r.id, dept: r.dept, seq: r.seq,
        total: r.total, active: r.used, pending: r.pending,
        vacant: r.remaining, usagePct: r.usagePct,
      }))
    }
  } catch (e: any) {
      console.error('加载失败:', e)
  }
}

onMounted(fetchPool)
</script>

<style scoped>
.page-container {
  padding: 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  padding: 16px;
}

.kpi-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
}

.kpi-value {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
}

.kpi-suffix-inline {
  font-size: 13px;
  color: #999;
}

.chart-grid {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 16px;
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  display: inline-block;
}

.progress-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s;
}

.status-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status-error {
  background: #fff2f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
}

.status-warning {
  background: #fffbe6;
  color: #faad14;
  border: 1px solid #ffe58f;
}

.status-success {
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.btn-outline-primary {
  background: transparent;
  color: #1677ff;
  border: 1px solid #1677ff;
  padding: 4px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.btn-outline-primary:hover {
  background: #e6f4ff;
}

.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  font-size: 13px;
  color: #666;
}
</style>
