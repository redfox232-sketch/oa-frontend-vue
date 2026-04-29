<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">评估周期</label>
          <select v-model="cycle" style="width:180px">
            <option value="2026Q1">2026年Q1</option>
            <option value="2025Q4">2025年Q4</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">部门</label>
          <select v-model="deptFilter" style="width:140px">
            <option value="">全部</option>
            <option value="tech">技术中心</option>
            <option value="product">产品中心</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">等级</label>
          <select v-model="gradeFilter" style="width:100px">
            <option value="">全部</option>
            <option value="S">S</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="F">F</option>
          </select>
        </div>
        <button class="btn btn-primary">查询</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 2fr;gap:16px;margin-bottom:16px">
      <div class="card">
        <div class="card-title">综合分分布</div>
        <v-chart :option="pieOption" style="height:220px" autoresize />
      </div>
      <div class="card">
        <div class="card-title">综合分区间分布</div>
        <v-chart :option="barOption" style="height:220px" autoresize />
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>综合分结果明细</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-green">Day 8 已锁定</span>
          <button class="btn btn-sm">导出</button>
        </div>
      </div>
      <div style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th style="width:90px">花名</th>
              <th>部门</th>
              <th style="width:110px">业务维</th>
              <th style="width:110px">组织维</th>
              <th style="width:110px">底线维</th>
              <th style="width:90px">综合分</th>
              <th style="width:70px">等级</th>
              <th style="width:90px">锁定状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in pagedData" :key="record.id">
              <td>{{ record.flowerName }}</td>
              <td>{{ record.dept }}</td>
              <td>
                <span title="业务维×0.6">{{ record.bizScore }} <small style="color:#999">×0.6</small></span>
              </td>
              <td>
                <span title="组织维×0.3">{{ record.orgScore }} <small style="color:#999">×0.3</small></span>
              </td>
              <td>
                <span title="底线维×0.1">{{ record.adminScore }} <small style="color:#999">×0.1</small></span>
              </td>
              <td><span style="font-weight:700;font-size:15px">{{ record.finalScore }}</span></td>
              <td>
                <span :class="'badge-' + gradeColorMap[record.grade]" style="font-weight:700;font-size:13px">{{ record.grade }}</span>
              </td>
              <td><span class="badge-green">已锁定</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- 分页 -->
      <div class="pagination">
        <span class="page-info">共 {{ resultData.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button v-for="p in totalPages" :key="p" :class="{ active: currentPage === p }" @click="currentPage = p">{{ p }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart, BarChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, PieChart, BarChart, TooltipComponent, LegendComponent, GridComponent])

const cycle = ref('2026Q1')
const deptFilter = ref('')
const gradeFilter = ref('')
const currentPage = ref(1)
const pageSize = 10
const gradeColorMap: Record<string, string> = { S: 'green', A: 'blue', B: 'gold', C: 'gray', F: 'red' }

const pieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['50%', '45%'],
    data: [{ value: 6, name: 'S', itemStyle: { color: '#52c41a' } }, { value: 3, name: 'A', itemStyle: { color: '#1677ff' } }, { value: 1, name: 'B', itemStyle: { color: '#faad14' } }],
    label: { show: true, formatter: '{b}: {d}%' },
  }],
})

const barOption = ref({
  tooltip: { trigger: 'axis' },
  grid: { left: 50, right: 20, top: 20, bottom: 30 },
  xAxis: { type: 'category', data: ['60-70', '70-75', '75-80', '80-85', '85-90', '90-95', '95-100'] },
  yAxis: { type: 'value', name: '人数' },
  series: [{ type: 'bar', data: [1, 0, 1, 2, 3, 2, 1], itemStyle: { color: '#1677ff', borderRadius: [4, 4, 0, 0] }, label: { show: true, position: 'top' } }],
})

const resultData = ref([
  { id: 1, flowerName: '晨光', dept: '技术中心', bizScore: 92, orgScore: 88, adminScore: 96, finalScore: 91.0, grade: 'S' },
  { id: 2, flowerName: '破晓', dept: '产品中心', bizScore: 85, orgScore: 82, adminScore: 90, finalScore: 84.6, grade: 'A' },
  { id: 3, flowerName: '星辰', dept: '运营序列', bizScore: 78, orgScore: 75, adminScore: 88, finalScore: 77.7, grade: 'A' },
  { id: 4, flowerName: '黎明', dept: '行政综合', bizScore: 94, orgScore: 91, adminScore: 95, finalScore: 93.1, grade: 'S' },
  { id: 5, flowerName: '朝霞', dept: '市场部', bizScore: 62, orgScore: 58, adminScore: 72, finalScore: 61.0, grade: 'B' },
])

const totalPages = computed(() => Math.max(1, Math.ceil(resultData.value.length / pageSize)))
const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return resultData.value.slice(start, start + pageSize)
})
</script>

<style scoped>
.page-container { padding: 0; }
</style>
