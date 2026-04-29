<template>
  <div class="page-container">
    <div class="card" style="padding:12px 16px">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
        <div class="form-group">
          <label>月份</label>
          <input type="month" v-model="searchForm.month" style="width:140px" />
        </div>
        <div class="form-group">
          <label>部门</label>
          <select v-model="searchForm.deptId" style="width:140px">
            <option value="">全部部门</option>
            <option :value="1">技术部</option>
            <option :value="2">产品部</option>
            <option :value="3">运营部</option>
            <option :value="4">财务部</option>
          </select>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="fetchData">查询</button>
          <button class="btn btn-sm">导出报表</button>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;margin:16px 0">
      <div class="card">
        <div class="card-title">本月每日出勤趋势</div>
        <v-chart :option="lineOption" style="height:280px" autoresize />
      </div>
      <div class="card">
        <div class="card-title">本月考勤分布</div>
        <v-chart :option="pieOption" style="height:280px" autoresize />
      </div>
    </div>

    <!-- 部门汇总表 -->
    <div class="card">
      <div class="card-title">部门考勤汇总</div>
      <table>
        <thead>
          <tr>
            <th>部门</th>
            <th>应出勤人次</th>
            <th>实际出勤</th>
            <th>迟到次数</th>
            <th>早退次数</th>
            <th>缺勤次数</th>
            <th>请假天数</th>
            <th style="width:160px">出勤率</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in summaryData" :key="record.deptName">
            <td>{{ record.deptName }}</td>
            <td>{{ record.shouldCount }}</td>
            <td>{{ record.actualCount }}</td>
            <td>{{ record.lateCount }}</td>
            <td>{{ record.earlyCount }}</td>
            <td>{{ record.absentCount }}</td>
            <td>{{ record.leaveCount }}</td>
            <td>
              <div class="progress-bar">
                <div
                  class="progress-fill"
                  :style="{
                    width: record.rate + '%',
                    background: record.rate >= 95 ? '#52c41a' : record.rate >= 85 ? '#faad14' : '#ff4d4f'
                  }"
                ></div>
              </div>
              <div style="font-size:11px;color:var(--text2);margin-top:2px;text-align:right">{{ record.rate }}%</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 个人明细 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">个人考勤明细</div>
      <table>
        <thead>
          <tr>
            <th style="width:90px">工号</th>
            <th style="width:90px">姓名</th>
            <th>部门</th>
            <th style="width:100px">应出勤天</th>
            <th style="width:100px">实出勤天</th>
            <th style="width:70px">迟到</th>
            <th style="width:70px">早退</th>
            <th style="width:70px">缺勤</th>
            <th style="width:70px">请假</th>
            <th style="width:90px">出勤率</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in detailData" :key="record.id">
            <td>{{ record.empNo }}</td>
            <td>{{ record.name }}</td>
            <td>{{ record.dept }}</td>
            <td>{{ record.shouldDays }}</td>
            <td>{{ record.actualDays }}</td>
            <td>{{ record.late }}</td>
            <td>{{ record.early }}</td>
            <td>{{ record.absent }}</td>
            <td>{{ record.leave }}</td>
            <td>
              <span :style="{ color: record.attendRate >= 95 ? '#52c41a' : record.attendRate >= 80 ? '#faad14' : '#ff4d4f' }">
                {{ record.attendRate }}%
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent])

const searchForm = reactive({ month: '2026-04', deptId: '' as any })

const lineOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['应出勤', '实到', '迟到'] },
  grid: { left: 40, right: 20, top: 30, bottom: 30 },
  xAxis: { type: 'category', data: Array.from({ length: 30 }, (_, i) => `${i + 1}日`) },
  yAxis: { type: 'value', name: '人数' },
  series: [
    { name: '应出勤', type: 'line', smooth: true, data: Array.from({ length: 30 }, () => 128), lineStyle: { color: '#1677ff' }, itemStyle: { color: '#1677ff' } },
    { name: '实到', type: 'line', smooth: true, data: Array.from({ length: 30 }, () => Math.floor(115 + Math.random() * 10)), lineStyle: { color: '#52c41a' }, itemStyle: { color: '#52c41a' }, areaStyle: { opacity: 0.1 } },
    { name: '迟到', type: 'line', smooth: true, data: Array.from({ length: 30 }, () => Math.floor(3 + Math.random() * 8)), lineStyle: { color: '#faad14' }, itemStyle: { color: '#faad14' } },
  ],
})

const pieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
  legend: { orient: 'vertical', right: 10, top: 'center' },
  series: [{
    type: 'pie', radius: ['40%', '70%'], center: ['40%', '50%'],
    data: [
      { value: 2856, name: '正常', itemStyle: { color: '#52c41a' } },
      { value: 124, name: '迟到', itemStyle: { color: '#faad14' } },
      { value: 48, name: '早退', itemStyle: { color: '#ff7a00' } },
      { value: 32, name: '缺勤', itemStyle: { color: '#ff4d4f' } },
      { value: 180, name: '请假', itemStyle: { color: '#1677ff' } },
    ],
    label: { show: false },
  }],
})

const summaryData = ref([
  { deptName: '技术部', shouldCount: 620, actualCount: 604, lateCount: 12, earlyCount: 4, absentCount: 2, leaveCount: 14, rate: 97 },
  { deptName: '产品部', shouldCount: 300, actualCount: 285, lateCount: 18, earlyCount: 6, absentCount: 5, leaveCount: 10, rate: 95 },
  { deptName: '运营部', shouldCount: 480, actualCount: 451, lateCount: 22, earlyCount: 11, absentCount: 8, leaveCount: 21, rate: 94 },
  { deptName: '财务部', shouldCount: 200, actualCount: 192, lateCount: 5, earlyCount: 2, absentCount: 1, leaveCount: 7, rate: 96 },
])

const detailData = ref([
  { id: 1, empNo: 'L001', name: '张三', dept: '技术部', shouldDays: 22, actualDays: 22, late: 0, early: 0, absent: 0, leave: 0, attendRate: 100 },
  { id: 2, empNo: 'L002', name: '李四', dept: '产品部', shouldDays: 22, actualDays: 20, late: 3, early: 1, absent: 1, leave: 1, attendRate: 91 },
  { id: 3, empNo: 'L003', name: '王五', dept: '运营部', shouldDays: 22, actualDays: 21, late: 1, early: 0, absent: 0, leave: 1, attendRate: 95 },
  { id: 4, empNo: 'L004', name: '赵六', dept: '财务部', shouldDays: 22, actualDays: 22, late: 0, early: 0, absent: 0, leave: 0, attendRate: 100 },
])

function fetchData() {}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
</style>
