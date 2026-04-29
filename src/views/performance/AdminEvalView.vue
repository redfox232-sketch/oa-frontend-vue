<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">考核月份</label>
          <input type="month" v-model="month" style="width:140px" />
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">部门</label>
          <select v-model="deptFilter" style="width:140px">
            <option value="">全部</option>
            <option value="tech">技术中心</option>
            <option value="product">产品中心</option>
          </select>
        </div>
        <button class="btn btn-primary" @click="fetchData">查询</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px">
      <div class="card">
        <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
          <span>月度行政考核评分</span>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge-blue">每月1日发起</span>
            <button class="btn btn-sm btn-primary" @click="submitAll" :disabled="submitting">
              {{ submitting ? '提交中...' : '提交本月评分' }}
            </button>
          </div>
        </div>
        <div class="alert alert-info" style="margin-bottom:16px">
          <strong>行政考核规则</strong>
          <div style="font-size:12px;margin-top:4px">直属主管0-100分评分 + 定性评语，由Y-L5C1核准。|直属分 - HRBP分| ≥ 60触发独立复核。</div>
        </div>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th style="width:90px">花名</th>
                <th>部门</th>
                <th style="width:110px">主管评分</th>
                <th style="width:70px">评级</th>
                <th>评语</th>
                <th style="width:100px">红线事件</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in evalData" :key="record.id">
                <td>{{ record.flowerName }}</td>
                <td>{{ record.dept }}</td>
                <td>
                  <input type="number" v-model.number="record.mgrScore" min="0" max="100" style="width:80px" />
                </td>
                <td>
                  <span :class="'badge-' + gradeColorMap[calcGrade(record.mgrScore)]">{{ calcGrade(record.mgrScore) }}</span>
                </td>
                <td>
                  <input type="text" v-model="record.mgrComment" placeholder="定性评语" />
                </td>
                <td>
                  <label style="display:flex;align-items:center;gap:4px;margin:0;font-size:13px;color:var(--text3)">
                    <input type="checkbox" v-model="record.redline" /> 触发红线
                  </label>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div class="card-title">考核结果汇总</div>
          <v-chart :option="pieOption" style="height:200px" autoresize />
        </div>
        <div class="card">
          <div class="card-title">分差预警</div>
          <div v-if="alertList.length === 0" class="empty-state">
            <div class="empty-icon">--</div>
            暂无分差异常
          </div>
          <div v-else>
            <div v-for="item in alertList" :key="item.name" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
              <div>
                <div style="font-weight:600;font-size:13px">{{ item.name }}</div>
                <div style="font-size:12px;color:var(--text2)">主管:{{ item.mgrScore }} / HRBP:{{ item.hrScore }} / 差值:{{ Math.abs(item.mgrScore - item.hrScore) }}</div>
              </div>
              <span class="badge-red">需复核</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { toast } from '@/utils/toast'
import dayjs from 'dayjs'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent])

const month = ref(dayjs().format('YYYY-MM'))
const deptFilter = ref('')
const submitting = ref(false)
const gradeColorMap: Record<string, string> = { S: 'green', A: 'blue', B: 'gold', C: 'gray', F: 'red' }

function calcGrade(score: number): string {
  if (score >= 90) return 'S'
  if (score >= 75) return 'A'
  if (score >= 60) return 'B'
  if (score >= 40) return 'C'
  return 'F'
}

const evalData = ref([
  { id: 1, flowerName: '晨光', dept: '技术中心', mgrScore: 92, mgrComment: '', redline: false },
  { id: 2, flowerName: '破晓', dept: '产品中心', mgrScore: 85, mgrComment: '', redline: false },
  { id: 3, flowerName: '星辰', dept: '运营序列', mgrScore: 78, mgrComment: '', redline: false },
  { id: 4, flowerName: '黎明', dept: '行政综合', mgrScore: 91, mgrComment: '', redline: false },
  { id: 5, flowerName: '朝霞', dept: '市场部', mgrScore: 55, mgrComment: '', redline: true },
])

const alertList = ref<any[]>([])
const pieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}人' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['35%', '60%'], center: ['50%', '44%'],
    data: [{ value: 3, name: 'S', itemStyle: { color: '#52c41a' } }, { value: 1, name: 'A', itemStyle: { color: '#1677ff' } }, { value: 1, name: 'B', itemStyle: { color: '#faad14' } }],
    label: { formatter: '{b}: {d}%' },
  }],
})

function fetchData() {}
function submitAll() { submitting.value = true; setTimeout(() => { submitting.value = false; toast.success('本月行政考核评分已提交，等待Y-L5C1核准') }, 900) }
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-info { background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-border); }
</style>
