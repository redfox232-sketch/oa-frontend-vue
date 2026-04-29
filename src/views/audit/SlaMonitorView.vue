<template>
  <div class="page-container">
    <!-- KPI -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card"><div class="kpi"><div class="kpi-label">整体按时率</div><div class="kpi-value" style="color:#52c41a">{{ avgRate }}%</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">当前逾期工单</div><div class="kpi-value" style="color:#ff4d4f">{{ totalOverdue }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">低于90%预警模块</div><div class="kpi-value" style="color:#faad14">{{ watchModules }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">低于80%熔断风险</div><div class="kpi-value" style="color:#ff4d4f">{{ alertModules }}</div></div></div>
    </div>

    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>T-17 SLA违规预警与系统健康度大盘 &middot; L4/Z-L4C3专属</strong>
      <div style="font-size:12px;margin-top:4px">F-51 工单SLA规则：常规24h / 紧急4h / L6特批72h &middot; F-52 超时率>20% 列入大综合部专项关注</div>
    </div>

    <!-- F-52 告警 -->
    <div v-if="hasF52Alert" class="alert alert-error" style="margin-bottom:16px">
      <strong>F-52 告警：超时率 > 20% 专项处置</strong>
      <div style="font-size:12px;margin-top:4px">清退双签模块本月超时率 33.3% > 20% 阈值，已列入大综合部专项关注。Z-L5A1 必须在 48h 内提交整改说明。</div>
    </div>

    <!-- 模块 SLA 表格 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">各模块 SLA 详情</div>
      <div class="card-body">
        <table class="table">
          <thead>
            <tr>
              <th style="width:120px">模块</th>
              <th style="width:100px">SLA基准</th>
              <th style="width:80px;text-align:center">本月工单</th>
              <th style="width:70px;text-align:center">按时</th>
              <th style="width:70px;text-align:center">逾期</th>
              <th style="width:200px">按时率</th>
              <th style="width:90px">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in modules" :key="record.name">
              <td>{{ record.name }}</td>
              <td>{{ record.sla }}</td>
              <td style="text-align:center">{{ record.total }}</td>
              <td style="text-align:center">{{ record.ontime }}</td>
              <td style="text-align:center"><span :style="{ color: record.overdue > 0 ? '#ff4d4f' : '#52c41a' }">{{ record.overdue }}</span></td>
              <td>
                <div style="display:flex;align-items:center;gap:8px">
                  <div style="width:100px;height:6px;background:#f0f0f0;border-radius:3px;overflow:hidden">
                    <div :style="{ width: record.rate + '%', height: '100%', background: progressColor(record.rate), borderRadius: '3px' }"></div>
                  </div>
                  <span :style="{ color: progressColor(record.rate), fontSize: '12px' }">{{ record.rate }}%</span>
                </div>
              </td>
              <td>
                <span :class="record.rate >= 95 ? 'badge-green' : record.rate >= 80 ? 'badge-yellow' : 'badge-red'">
                  {{ record.rate >= 95 ? 'NORMAL' : record.rate >= 80 ? 'WATCH' : 'ALERT' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
      <!-- 逾期工单明细 -->
      <div class="card" style="border-left:4px solid #ff4d4f">
        <div class="card-header">逾期工单明细</div>
        <div class="card-body">
          <div v-for="item in overdueItems" :key="item.id" style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f0f0f0;font-size:12px">
            <code style="font-size:11px">{{ item.id }}</code>
            <span style="flex:1;margin:0 8px;color:#666">{{ item.desc }}</span>
            <span :class="item.urgency === 'red' ? 'badge-red' : 'badge-yellow'">逾期{{ item.over }}</span>
          </div>
          <button class="btn btn-red btn-sm" style="margin-top:12px" @click="forceRoute">强制路由 (Z-L4C3)</button>
        </div>
      </div>

      <!-- 系统健康度 -->
      <div class="card" style="border-left:4px solid #52c41a">
        <div class="card-header">系统健康度</div>
        <div class="card-body">
          <table class="descriptions">
            <tr><th>TG Bot 可用率</th><td><span class="badge-green">99.97%</span></td></tr>
            <tr><th>TOTP 验证成功率</th><td><span class="badge-green">98.2%</span></td></tr>
            <tr><th>API P99 延迟</th><td><span class="badge-green">143ms</span></td></tr>
            <tr><th>哈希链状态</th><td><span class="badge-green">INTACT</span></td></tr>
            <tr><th>USDT 联审状态</th><td><span class="badge-green">3/3 在岗</span></td></tr>
            <tr><th>nonce存储</th><td><span class="badge-green">Redis 正常</span></td></tr>
            <tr><th>J1审计链长度</th><td><span style="color:#13c2c2">3,248,597 条</span></td></tr>
          </table>
          <button class="btn btn-sm" style="margin-top:12px" @click="genReport">生成月度报告</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'

interface SlaModule {
  name: string
  total: number
  ontime: number
  overdue: number
  sla: string
  rate: number
}

const modules = ref<SlaModule[]>([
  { name: '审批中枢', total: 142, ontime: 138, overdue: 4, sla: '24h', rate: 97.2 },
  { name: 'HC招聘流程', total: 28, ontime: 25, overdue: 3, sla: '72h', rate: 89.3 },
  { name: '薪酬结算T-2', total: 11, ontime: 11, overdue: 0, sla: '8日23:59', rate: 100 },
  { name: '清退双签', total: 3, ontime: 2, overdue: 1, sla: '24h', rate: 66.7 },
  { name: 'USDT联审', total: 7, ontime: 7, overdue: 0, sla: '24h', rate: 100 },
  { name: 'L6特批工单', total: 5, ontime: 4, overdue: 1, sla: '72h', rate: 80 },
])

const overdueItems = [
  { id: 'TRM-2026-0411', desc: '清退双签 · Z-L5A1确认', over: '18h', urgency: 'red' },
  { id: 'HC-2026-0409', desc: 'HC申请 · L5A1审批', over: '6h', urgency: 'yellow' },
  { id: 'HC-2026-0408', desc: 'HC申请 · HRBP派单', over: '2h', urgency: 'yellow' },
  { id: 'L6SP-2026-0407', desc: 'L6特批 · 奖金包调整', over: '1h', urgency: 'yellow' },
  { id: 'HC-2026-0406', desc: 'HC超编申请 · L6仲裁', over: '30min', urgency: 'yellow' },
]

const avgRate = computed(() => parseFloat((modules.value.reduce((a, m) => a + m.rate, 0) / modules.value.length).toFixed(1)))
const totalOverdue = computed(() => modules.value.reduce((a, m) => a + m.overdue, 0))
const watchModules = computed(() => modules.value.filter(m => m.rate < 90).length)
const alertModules = computed(() => modules.value.filter(m => m.rate < 80).length)
const hasF52Alert = computed(() => modules.value.some(m => (1 - m.ontime / m.total) * 100 > 20))

function progressColor(rate: number) {
  if (rate >= 95) return '#52c41a'
  if (rate >= 80) return '#faad14'
  return '#ff4d4f'
}
function forceRoute() {
  toast.success('已将全部逾期工单推送至 Z-L4C3 强制路由，30min内响应，J1审计记录')
}
function genReport() {
  toast.info(`本月SLA整体按时率: ${avgRate.value}% · 最差模块: 清退双签 66.7% · F-52检查: 清退模块超时率>20% → 已列入专项关注`)
}
</script>

<style scoped>
.page-container { padding: 0; }
</style>
