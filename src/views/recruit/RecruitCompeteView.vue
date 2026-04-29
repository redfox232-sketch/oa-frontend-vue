<template>
  <div class="page-container">
    <!-- 待后端API建成后对接 -->

    <!-- KPI行 -->
    <div class="kpi-row" style="grid-template-columns: repeat(4, 1fr); margin-bottom:16px">
      <div class="kpi">
        <div class="kpi-val" style="color:#1890ff">{{ kpi.totalCandidates }}</div>
        <div class="kpi-label">总候选人</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#52c41a">{{ kpi.interviewPassRate }}</div>
        <div class="kpi-label">面试通过率</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#faad14">{{ kpi.avgHireCycle }}</div>
        <div class="kpi-label">平均招聘周期</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#722ed1">{{ kpi.offerAcceptRate }}</div>
        <div class="kpi-label">Offer接受率</div>
      </div>
    </div>

    <!-- 竞争分析表格 -->
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">招聘竞争分析</div>
      <table>
        <thead>
          <tr>
            <th>岗位</th>
            <th style="width:70px">需求数</th>
            <th style="width:70px">简历数</th>
            <th style="width:70px">面试数</th>
            <th style="width:70px">录用数</th>
            <th style="width:80px">竞争比</th>
            <th style="width:80px">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.position">
            <td>{{ row.position }}</td>
            <td>{{ row.demand }}</td>
            <td>{{ row.resumes }}</td>
            <td>{{ row.interviews }}</td>
            <td>{{ row.hires }}</td>
            <td>
              <span :style="{ fontWeight: 600, color: row.ratio > 50 ? '#ff4d4f' : row.ratio > 20 ? '#faad14' : '#52c41a' }">
                1:{{ row.ratio }}
              </span>
            </td>
            <td>
              <span :class="statusBadge(row.status)">{{ row.statusLabel }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
// 后端待建，当前使用静态数据
import { ref } from 'vue'

interface CompeteRow {
  position: string
  demand: number
  resumes: number
  interviews: number
  hires: number
  ratio: number
  status: 'OPEN' | 'FILLED' | 'URGENT' | 'CLOSED'
  statusLabel: string
}

/* ---- KPI ---- */
const kpi = ref({
  totalCandidates: 328,
  interviewPassRate: '42.6%',
  avgHireCycle: '23天',
  offerAcceptRate: '78.3%',
})

/* ---- 数据 ---- */
const list = ref<CompeteRow[]>([
  { position: '高级前端工程师', demand: 2, resumes: 86, interviews: 12, hires: 1, ratio: 43, status: 'OPEN', statusLabel: '招聘中' },
  { position: '后端架构师', demand: 1, resumes: 52, interviews: 8, hires: 0, ratio: 52, status: 'URGENT', statusLabel: '紧急' },
  { position: '产品经理', demand: 1, resumes: 34, interviews: 6, hires: 1, ratio: 34, status: 'FILLED', statusLabel: '已满编' },
  { position: 'HRBP', demand: 1, resumes: 28, interviews: 5, hires: 0, ratio: 28, status: 'OPEN', statusLabel: '招聘中' },
  { position: '数据分析师', demand: 2, resumes: 45, interviews: 10, hires: 2, ratio: 22, status: 'CLOSED', statusLabel: '已关闭' },
])

const statusBadge = (status: string) => {
  const map: Record<string, string> = { OPEN: 'badge-blue', FILLED: 'badge-green', URGENT: 'badge-red', CLOSED: 'badge-gray' }
  return map[status] || 'badge-gray'
}
</script>
