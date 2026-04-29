<template>
  <div class="page-container">
    <div class="grid-exchange" style="gap:16px">
      <div>
        <div class="card rate-card" style="margin-bottom:16px">
          <div class="card-header">当日汇率</div>
          <div class="card-body">
            <div class="rate-display">
              <div class="rate-main">
                <span class="rate-label">1 USDT</span>
                <span class="rate-eq">=</span>
                <span class="rate-value">7.2432</span>
                <span class="rate-unit">CNY</span>
              </div>
              <div class="rate-meta">
                <span class="badge-blue">每日 09:00 UTC+8 锁定</span>
                <span style="margin-left:8px;color:#999;font-size:12px">2026-04-13 09:00:00</span>
              </div>
            </div>
            <div style="border-top:1px solid var(--border);margin:16px 0"></div>
            <div class="descriptions descriptions-sm">
              <div class="desc-item">
                <span class="desc-label">锁定状态</span>
                <span class="desc-value" style="color:#52c41a">已锁定（不可修改）</span>
              </div>
              <div class="desc-item">
                <span class="desc-label">适用范围</span>
                <span class="desc-value">本日提交的所有报销单</span>
              </div>
              <div class="desc-item">
                <span class="desc-label">撤回重提规则</span>
                <span class="desc-value">撤回后重提按重提时刻汇率计算</span>
              </div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">汇率规则说明</div>
          <div class="card-body">
            <details class="collapse-item">
              <summary>报销汇率适用规则</summary>
              <p>报销单按<b>提交时刻</b>汇率计算；撤回后重提使用<b>重提时刻</b>汇率。</p>
            </details>
            <details class="collapse-item">
              <summary>打款汇率锁定规则</summary>
              <p>打款表汇率在<b>N-6节点生成时</b>锁定，后续不受汇率波动影响。</p>
            </details>
            <details class="collapse-item">
              <summary>汇率异常处理</summary>
              <p>若汇率获取失败，系统顺延至下一个工作日09:00锁定，并触发L5预警。</p>
            </details>
          </div>
        </div>
      </div>
      <div>
        <div class="card">
          <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
            <span>历史汇率记录</span>
            <button class="btn btn-sm">导出</button>
          </div>
          <div class="card-body">
            <v-chart :option="lineOption" style="height:200px;margin-bottom:16px" autoresize />
            <table>
              <thead>
                <tr>
                  <th style="width:110px">日期</th>
                  <th style="width:130px">1 USDT (CNY)</th>
                  <th style="width:90px">较前日</th>
                  <th style="width:100px">数据来源</th>
                  <th>锁定时间</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in rateData" :key="record.date">
                  <td>{{ record.date }}</td>
                  <td>{{ record.rate }}</td>
                  <td>
                    <span :style="{ color: record.change > 0 ? '#ff4d4f' : record.change < 0 ? '#52c41a' : '#999' }">
                      {{ record.change > 0 ? '+' : '' }}{{ record.change.toFixed(4) }}
                    </span>
                  </td>
                  <td><span class="badge-default">{{ record.source }}</span></td>
                  <td>{{ record.lockedAt }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getExchangeHistory } from '@/api/salary'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

const rateData = ref<{ date: string; rate: number; change: number; source: string; lockedAt: string }[]>([])

const lineOption = ref({
  tooltip: { trigger: 'axis' },
  grid: { left: 50, right: 20, top: 10, bottom: 20 },
  xAxis: { type: 'category', data: [] as string[], boundaryGap: false },
  yAxis: { type: 'value', min: 7.20, max: 7.26, name: 'CNY' },
  series: [{
    type: 'line', data: [] as number[], smooth: true,
    itemStyle: { color: '#722ed1' }, areaStyle: { opacity: 0.1 }, lineStyle: { width: 2 },
  }],
})

async function fetchRates() {
  try {
    const res = await getExchangeHistory(7)
    if (Array.isArray(res) && res.length > 0) {
      rateData.value = res.map(r => ({ date: r.date, rate: r.rate, change: r.change, source: r.source, lockedAt: '09:00:00' }))
      lineOption.value.xAxis.data = rateData.value.map(r => (r.date as string).slice(5)).reverse()
      lineOption.value.series[0].data = rateData.value.map(r => r.rate).reverse()
    }
  } catch {
    rateData.value = [
      { date: '2026-04-14', rate: 7.2432, change:  0.0018, source: 'OKX', lockedAt: '2026-04-14 09:00:00' },
      { date: '2026-04-13', rate: 7.2414, change: -0.0031, source: 'OKX', lockedAt: '2026-04-13 09:00:00' },
      { date: '2026-04-12', rate: 7.2445, change:  0.0012, source: 'OKX', lockedAt: '2026-04-12 09:00:00' },
      { date: '2026-04-11', rate: 7.2433, change: -0.0008, source: 'OKX', lockedAt: '2026-04-11 09:00:00' },
      { date: '2026-04-10', rate: 7.2441, change:  0.0025, source: 'OKX', lockedAt: '2026-04-10 09:00:00' },
      { date: '2026-04-09', rate: 7.2416, change: -0.0019, source: 'OKX', lockedAt: '2026-04-09 09:00:00' },
      { date: '2026-04-08', rate: 7.2435, change:  0.0011, source: 'OKX', lockedAt: '2026-04-08 09:00:00' },
    ]
    lineOption.value.xAxis.data = rateData.value.map(r => r.date.slice(5)).reverse()
    lineOption.value.series[0].data = rateData.value.map(r => r.rate).reverse()
  }
}

onMounted(fetchRates)
</script>

<style scoped>
.page-container { padding: 0; }

.grid-exchange {
  display: grid;
  grid-template-columns: 380px 1fr;
}

.rate-card .rate-display {
  text-align: center; padding: 16px 0;
}
.rate-card .rate-main {
  font-size: 28px; display: flex; align-items: baseline; justify-content: center; gap: 12px;
}
.rate-card .rate-label { color: #722ed1; font-weight: 700; }
.rate-card .rate-eq { color: #999; }
.rate-card .rate-value { font-size: 42px; font-weight: 800; color: #1677ff; }
.rate-card .rate-unit { color: #666; }
.rate-card .rate-meta { margin-top: 12px; }

.collapse-item { margin-bottom: 8px; }
.collapse-item summary {
  cursor: pointer; padding: 8px 0; font-weight: 500;
  border-bottom: 1px solid var(--border);
}
.collapse-item p { padding: 8px 0; color: #666; }
</style>
