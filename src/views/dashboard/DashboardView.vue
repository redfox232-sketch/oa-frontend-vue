<template>
  <div class="dashboard">
    <!-- 欢迎信息 -->
    <div class="welcome-card" :style="{ background: bannerGradient }">
      <div class="welcome-text">
        <h2>{{ greeting }}，{{ authStore.userInfo?.flowerName || authStore.userInfo?.username || '管理员' }}</h2>
        <p>今天是 {{ today }} · 祝您工作愉快</p>
        <p style="margin:0;font-size:12px;opacity:0.8">
          {{ authStore.positionCode }} &nbsp;·&nbsp; 序列：{{ seqType }}
        </p>
      </div>
      <div class="welcome-meta">
        ⏰ 最后登录：2026-04-10 08:58
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-row">
      <div class="stat-col" v-for="stat in stats" :key="stat.title">
        <div class="card stat-card">
          <div class="stat-inner">
            <div>
              <div class="stat-title">{{ stat.title }}</div>
              <div class="stat-value" :style="{ color: stat.color }">{{ stat.value }}<span class="stat-suffix">{{ stat.suffix }}</span></div>
              <div class="stat-desc">{{ stat.desc }}</div>
            </div>
            <div class="stat-icon" :style="{ background: stat.color + '18', color: stat.color }">
              {{ stat.iconChar }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="chart-row">
      <div class="chart-col-16">
        <div class="card">
          <div class="card-title">本月考勤趋势</div>
          <v-chart :option="attendanceOption" style="height: 260px" autoresize />
        </div>
      </div>
      <div class="chart-col-8">
        <div class="card">
          <div class="card-title">审批类型分布</div>
          <v-chart :option="approvalPieOption" style="height: 260px" autoresize />
        </div>
      </div>
    </div>

    <!-- 第二行图表 -->
    <div class="chart-row">
      <div class="chart-col-10">
        <div class="card">
          <div class="card-title">各部门人员分布</div>
          <v-chart :option="deptBarOption" style="height: 240px" autoresize />
        </div>
      </div>
      <div class="chart-col-14">
        <!-- 待办事项 + 公告 -->
        <div class="inner-row">
          <div class="inner-col-12">
            <div class="card" style="height: 100%">
              <div class="card-title">
                <span>待处理审批</span>
                <a class="card-extra" @click="goApproval">全部查看</a>
              </div>
              <div v-if="loadingApprovals" style="color:#999;font-size:13px;padding:12px">加载中...</div>
              <div v-else>
                <div class="list-item" v-for="item in pendingApprovals" :key="item.taskId">
                  <div>
                    <span :class="'badge-' + mapTagColor(item.tagColor)" style="margin-right:6px">{{ item.bizType ?? '审批' }}</span>
                    {{ item.title }}
                  </div>
                  <div class="list-item-desc">{{ item.applicantName }} · {{ item.createTime }}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="inner-col-12">
            <div class="card" style="height: 100%">
              <div class="card-title">
                <span>最新公告</span>
                <a class="card-extra">全部公告</a>
              </div>
              <div class="list-item" v-for="item in notices" :key="item.title">
                <div class="notice-item">
                  <a class="notice-link">{{ item.title }}</a>
                  <span class="notice-time">{{ item.time }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- L5+ 序列大盘 / L6 全域穿透 -->
    <div v-if="gradeLevel >= 5" class="chart-row">
      <div :class="gradeLevel >= 6 ? 'chart-col-12' : 'chart-col-16'">
        <div class="card">
          <div class="card-title">{{ gradeLevel >= 6 ? '全域绩效分布（Z/Y/J三序列）' : '序列绩效分布' }}</div>
          <v-chart :option="perfDistOption" style="height: 240px" autoresize />
        </div>
      </div>
      <div :class="gradeLevel >= 6 ? 'chart-col-12' : 'chart-col-8'">
        <div class="card">
          <div class="card-title">{{ gradeLevel >= 6 ? '薪酬总量看板' : '奖金包分配进度' }}</div>
          <table class="desc-table">
            <tbody>
              <template v-if="gradeLevel >= 6">
                <tr><td class="desc-label">CNY总额</td><td>¥ 28,413,200</td></tr>
                <tr><td class="desc-label">USDT等值</td><td>392,381 USDT</td></tr>
                <tr><td class="desc-label">发薪日</td><td>T = 2026-04-25</td></tr>
                <tr><td class="desc-label">当前节点</td><td><span class="badge-blue">Node3 · L5审核</span></td></tr>
              </template>
              <template v-else>
                <tr><td class="desc-label">奖金包总额</td><td>¥ 1,860,000</td></tr>
                <tr><td class="desc-label">已分配</td><td>¥ 1,240,000 (66.7%)</td></tr>
                <tr><td class="desc-label">剩余分配</td><td>¥ 620,000</td></tr>
                <tr><td class="desc-label">截止日期</td><td>2026-04-15</td></tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { useAuthStore } from '@/store/auth'
import { getTodoTasks } from '@/api/workflow'
import { getMyNotifications } from '@/api/notice'
import type { TodoTask } from '@/api/workflow'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])
dayjs.locale('zh-cn')

const router = useRouter()
const authStore = useAuthStore()

const today = dayjs().format('YYYY年MM月DD日 dddd')
const loadingApprovals = ref(false)

const greeting = computed(() => {
  const h = dayjs().hour()
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
})

// 从 positionCode 解析层级（Y-L4A1 → 4，L6 → 6）
const gradeLevel = computed(() => {
  const code = authStore.positionCode ?? ''
  if (code === 'L6') return 6
  const m = code.match(/L(\d)/)
  return m ? parseInt(m[1]) : 1
})
const seqType = computed(() => {
  const code = authStore.positionCode ?? ''
  if (code.startsWith('Z')) return 'Z'
  if (code.startsWith('J')) return 'J'
  if (code === 'L6') return 'L6'
  return 'Y'
})

// 欢迎banner主题色
const bannerGradient = computed(() => {
  if (seqType.value === 'Z') return 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)'
  if (seqType.value === 'J') return 'linear-gradient(135deg, #c2410c 0%, #f97316 100%)'
  if (seqType.value === 'L6') return 'linear-gradient(135deg, #991b1b 0%, #ef4444 100%)'
  return 'linear-gradient(135deg, #1677ff 0%, #4096ff 100%)'
})

// icon字符映射（替代 ant-design icons）
const iconChars: Record<string, string> = {
  alert: '⚠', calendar: '📅', check: '✓', gift: '🎁',
  team: '👥', trophy: '🏆', dollar: '💰', eye: '👁',
}

// 按角色等级展示不同统计卡片
const stats = computed(() => {
  if (gradeLevel.value >= 6) {
    return [
      { title: '全域员工总数', value: 5238, suffix: '人', color: '#ef4444', desc: 'Z/Y/J三序列', iconChar: iconChars.team },
      { title: '本月薪酬总额', value: '2,841', suffix: '万', color: '#722ed1', desc: 'USDT等值', iconChar: iconChars.dollar },
      { title: '待裁决审批', value: 3, suffix: '件', color: '#ff4d4f', desc: 'L6专属操作', iconChar: iconChars.alert },
      { title: '穿透看板', value: 12, suffix: '个序列', color: '#1677ff', desc: '实时可见', iconChar: iconChars.eye },
    ]
  }
  if (gradeLevel.value >= 5) {
    return [
      { title: '序列员工数', value: 312, suffix: '人', color: '#f59e0b', desc: '本序列在职', iconChar: iconChars.team },
      { title: '奖金包余额', value: '186', suffix: '万', color: '#52c41a', desc: '待分配', iconChar: iconChars.trophy },
      { title: '待审批', value: 14, suffix: '件', color: '#ff4d4f', desc: '需要您处理', iconChar: iconChars.alert },
      { title: 'F1评估完成率', value: 87, suffix: '%', color: '#1677ff', desc: '本季度', iconChar: iconChars.check },
    ]
  }
  if (gradeLevel.value >= 3) {
    return [
      { title: '团队成员', value: 28, suffix: '人', color: '#f59e0b', desc: '直属下属', iconChar: iconChars.team },
      { title: '待处理审批', value: 7, suffix: '件', color: '#ff4d4f', desc: '需要您处理', iconChar: iconChars.alert },
      { title: '本月绩效评估', value: '已提交', suffix: '', color: '#52c41a', desc: '本季度完成', iconChar: iconChars.check },
      { title: '本月考勤率', value: 96, suffix: '%', color: '#1677ff', desc: '团队考勤', iconChar: iconChars.calendar },
    ]
  }
  // L1-L2：个人视角
  return [
    { title: '待审批', value: 2, suffix: '件', color: '#ff4d4f', desc: '我的申请', iconChar: iconChars.alert },
    { title: '本月请假', value: 3, suffix: '天', color: '#faad14', desc: '已使用假期', iconChar: iconChars.calendar },
    { title: '本月考勤', value: 18, suffix: '天', color: '#52c41a', desc: '正常出勤', iconChar: iconChars.check },
    { title: '年假余额', value: 8.5, suffix: '天', color: '#1677ff', desc: '剩余可用', iconChar: iconChars.gift },
  ]
})

const pendingApprovals = ref<(TodoTask & { tagColor: string; time: string })[]>([])

const bizTypeColor: Record<string, string> = { LEAVE: 'blue', EXPENSE: 'purple', TRIP: 'cyan', OVERTIME: 'orange' }

function mapTagColor(color: string): string {
  const map: Record<string, string> = { green: 'green', blue: 'blue', red: 'red', orange: 'gold', cyan: 'blue', purple: 'purple' }
  return map[color] || 'gray'
}

const notices = ref<{ title: string; time: string }[]>([])

// 本月考勤趋势图
const attendanceOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['正常出勤', '迟到', '请假'], top: 0 },
  grid: { left: 40, right: 20, top: 30, bottom: 20 },
  xAxis: { type: 'category', data: Array.from({ length: 10 }, (_, i) => `${i + 1}日`), boundaryGap: false },
  yAxis: { type: 'value', name: '人数' },
  series: [
    { name: '正常出勤', type: 'line', smooth: true, data: [120, 118, 122, 115, 0, 0, 119, 123, 121, 118], itemStyle: { color: '#52c41a' }, areaStyle: { opacity: 0.08 } },
    { name: '迟到', type: 'line', smooth: true, data: [5, 8, 3, 10, 0, 0, 6, 4, 7, 9], itemStyle: { color: '#faad14' } },
    { name: '请假', type: 'line', smooth: true, data: [3, 2, 5, 3, 0, 0, 3, 1, 2, 4], itemStyle: { color: '#1677ff' } },
  ],
})

// 审批类型分布饼图
const approvalPieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}件 ({d}%)' },
  legend: { orient: 'vertical', right: 0, top: 'middle' },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['40%', '50%'],
    data: [
      { value: 28, name: '请假', itemStyle: { color: '#1677ff' } },
      { value: 19, name: '报销', itemStyle: { color: '#722ed1' } },
      { value: 11, name: '加班', itemStyle: { color: '#faad14' } },
      { value: 6, name: '出差', itemStyle: { color: '#13c2c2' } },
      { value: 4, name: '其他', itemStyle: { color: '#8c8c8c' } },
    ],
    label: { show: false },
    emphasis: { itemStyle: { shadowBlur: 8, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.3)' } },
  }],
})

// 部门人员分布横向柱状图
const deptBarOption = ref({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { left: 80, right: 20, top: 10, bottom: 20 },
  xAxis: { type: 'value', name: '人数' },
  yAxis: { type: 'category', data: ['财务部', '人力资源部', '运营部', '市场部', '产品中心', '技术中心'] },
  series: [{
    type: 'bar', barMaxWidth: 20,
    data: [15, 12, 38, 22, 42, 98],
    itemStyle: { color: '#1677ff', borderRadius: [0, 4, 4, 0] },
    label: { show: true, position: 'right', formatter: '{c}人' },
  }],
})

// 绩效分布图（L5+使用）
const perfDistOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { data: ['S优秀', 'A良好', 'B待改进'], top: 0 },
  grid: { left: 60, right: 20, top: 30, bottom: 20 },
  xAxis: { type: 'category', data: gradeLevel.value >= 6 ? ['Z序列', 'Y序列', 'J序列'] : ['技术中心', '产品中心', '运营序列', '行政综合'] },
  yAxis: { type: 'value', name: '人数' },
  series: [
    { name: 'S优秀', type: 'bar', stack: 'total', data: gradeLevel.value >= 6 ? [62, 185, 94] : [18, 14, 22, 8], itemStyle: { color: '#52c41a' } },
    { name: 'A良好', type: 'bar', stack: 'total', data: gradeLevel.value >= 6 ? [31, 92, 47] : [9, 7, 11, 4], itemStyle: { color: '#1677ff' } },
    { name: 'B待改进', type: 'bar', stack: 'total', data: gradeLevel.value >= 6 ? [10, 31, 16] : [3, 2, 4, 1], itemStyle: { color: '#faad14' } },
  ],
}))

function goApproval() { router.push('/workflow/approvals') }

onMounted(async () => {
  try {
    const tasks = await getTodoTasks()
    pendingApprovals.value = tasks.slice(0, 5).map(t => ({
      ...t,
      tagColor: bizTypeColor[t.bizType ?? ''] ?? 'blue',
      time: dayjs(t.createTime).fromNow?.() ?? t.createTime,
    }))
  } catch { /* 静默降级 */ }

  try {
    const result = await getMyNotifications({ page: 1, size: 5 })
    notices.value = result.records.map(n => ({
      title: n.title,
      time: dayjs(n.createdAt).format('MM月DD日'),
    }))
  } catch { /* 静默降级 */ }
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.welcome-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 28px;
  border-radius: 8px;
  margin-bottom: 16px;
  color: #fff;
}

.welcome-card h2 {
  color: #fff;
  margin: 0 0 6px;
  font-size: 20px;
}

.welcome-card p {
  margin: 0;
  opacity: 0.85;
  font-size: 13px;
}

.welcome-meta {
  opacity: 0.75;
  font-size: 12px;
}

.card {
  background: var(--card-bg, #fff);
  border: 1px solid var(--border, #f0f0f0);
  border-radius: 8px;
  padding: 16px 20px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-extra {
  font-size: 13px;
  font-weight: 400;
  color: #1677ff;
  cursor: pointer;
}

.stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.stat-card {
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.stat-card:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.stat-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
}

.stat-suffix {
  font-size: 14px;
  margin-left: 4px;
  font-weight: 400;
}

.stat-desc {
  font-size: 12px;
  color: #999;
  margin-top: 6px;
}

.stat-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.chart-row {
  display: grid;
  grid-template-columns: repeat(24, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.chart-col-8 {
  grid-column: span 8;
}

.chart-col-10 {
  grid-column: span 10;
}

.chart-col-12 {
  grid-column: span 12;
}

.chart-col-14 {
  grid-column: span 14;
}

.chart-col-16 {
  grid-column: span 16;
}

.inner-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  height: 100%;
}

.inner-col-12 {
  min-height: 0;
}

.list-item {
  padding: 8px 0;
  border-bottom: 1px solid var(--border, #f0f0f0);
  font-size: 13px;
}

.list-item:last-child {
  border-bottom: none;
}

.list-item-desc {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.notice-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.notice-link {
  color: #1677ff;
  cursor: pointer;
}

.notice-link:hover {
  text-decoration: underline;
}

.notice-time {
  color: #999;
  font-size: 11px;
  white-space: nowrap;
  margin-left: 8px;
}

/* badge colors */
.badge-green {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.badge-blue {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #e6f4ff;
  color: #1677ff;
  border: 1px solid #91caff;
}

.badge-red {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #fff2f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
}

.badge-gold {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #fffbe6;
  color: #faad14;
  border: 1px solid #ffe58f;
}

.badge-purple {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #f9f0ff;
  color: #722ed1;
  border: 1px solid #d3adf7;
}

.badge-gray {
  display: inline-block;
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 4px;
  background: #fafafa;
  color: #8c8c8c;
  border: 1px solid #d9d9d9;
}

/* descriptions table */
.desc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.desc-table td {
  padding: 8px 12px;
  border: 1px solid var(--border, #f0f0f0);
}

.desc-label {
  background: var(--bg-secondary, #fafafa);
  color: #666;
  font-weight: 500;
  width: 120px;
}
</style>
