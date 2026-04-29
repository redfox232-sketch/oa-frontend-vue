<template>
  <div class="page-container">
    <!-- KPI -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card"><div class="kpi"><div class="kpi-label">CLEAR 安全</div><div class="kpi-value" style="color:#52c41a">{{ clearCount }} <span style="font-size:12px">项</span></div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">WATCH 观察</div><div class="kpi-value" style="color:#faad14">{{ watchCount }} <span style="font-size:12px">项</span></div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">ALERT 告警</div><div class="kpi-value" style="color:#ff4d4f">{{ alertCount }} <span style="font-size:12px">项</span></div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">监控维度</div><div class="kpi-value" style="color:#13c2c2">{{ swans.length }} <span style="font-size:12px">项</span></div></div></div>
    </div>

    <div class="alert alert-warning" style="margin-bottom:16px">
      <strong>T-12 六大黑天鹅雷达 &middot; L5及以上专属</strong>
      <div style="font-size:12px;margin-top:4px">极高影响 &middot; 低概率灾难性事件监控 &middot; Z-L5A1主持 &middot; 任何状态变化实时推送L6</div>
    </div>

    <!-- 黑天鹅卡片 -->
    <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
      <div class="card" v-for="swan in swans" :key="swan.id" :style="borderStyle(swan.status)" style="margin-bottom:0">
        <div class="card-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
            <div>
              <span style="font-size:18px;margin-right:8px">{{ swan.icon }}</span>
              <span style="font-weight:600;font-size:14px">{{ swan.name }}</span>
              <div style="font-size:10px;color:#999;margin-top:2px;letter-spacing:1px">{{ swan.id }}</div>
            </div>
            <span :class="'badge-' + statusBadge[swan.status]">{{ swan.status }}</span>
          </div>
          <p style="font-size:12px;color:#666;line-height:1.7;margin-bottom:8px">{{ swan.desc }}</p>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">
            <div class="val-box" :style="{ borderColor: statusBorder[swan.status] }">
              <span style="font-size:11px">{{ swan.val }}</span>
            </div>
            <div class="val-box">
              <span style="font-size:11px;color:#999">{{ swan.threshold }}</span>
            </div>
          </div>
          <button v-if="swan.status === 'WATCH'" class="btn btn-sm" style="margin-top:8px" @click="viewDetail(swan)">
            查看详情
          </button>
        </div>
      </div>
    </div>

    <!-- 应急响应流程 -->
    <div class="card" style="margin-top:16px">
      <div class="card-header">黑天鹅应急响应流程</div>
      <div class="card-body">
        <div class="steps">
          <div class="step">
            <div class="step-marker">1</div>
            <div class="step-content">
              <div class="step-title">CLEAR &rarr; WATCH</div>
              <div class="step-desc">系统检测异常，推送 Z-L5A1 + L6 预警，响应时限 2h 确认</div>
            </div>
          </div>
          <div class="step">
            <div class="step-marker">2</div>
            <div class="step-content">
              <div class="step-title">WATCH &rarr; ALERT</div>
              <div class="step-desc">超过阈值，L6 强制接管，响应时限 30min</div>
            </div>
          </div>
          <div class="step">
            <div class="step-marker">3</div>
            <div class="step-content">
              <div class="step-title">ALERT 处置</div>
              <div class="step-desc">L6三人平权委员会全员通知，必要时启动外部合规委员会，J1全量审计封存</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>{{ currentSwan?.name }} 详情</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentSwan">
          <table class="descriptions">
            <tr><th>当前状态</th><td><span :class="'badge-' + statusBadge[currentSwan.status]">{{ currentSwan.status }}</span></td></tr>
            <tr><th>当前值</th><td>{{ currentSwan.val }}</td></tr>
            <tr><th>触发阈值</th><td>{{ currentSwan.threshold }}</td></tr>
            <tr><th>描述</th><td>{{ currentSwan.desc }}</td></tr>
          </table>
          <div class="alert alert-warning" style="margin-top:12px">WATCH 状态需 L5 每日确认，超过阈值自动升级为 ALERT 并推送 L6</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

interface Swan {
  id: string
  icon: string
  name: string
  desc: string
  status: 'CLEAR' | 'WATCH' | 'ALERT'
  val: string
  threshold: string
}

const swans = ref<Swan[]>([
  { id: 'BS-01', icon: '\u{1F480}', name: '团队雪崩', desc: '当月离职率 > 20%，连续3人以上同一部门离职', status: 'CLEAR', val: '当前: 3.2%', threshold: '\u2265 20% 触发' },
  { id: 'BS-02', icon: '\u{1F9CA}', name: 'USDT全缺位', desc: 'Z-L4A3 + Z-L4A4 + L6 三方同时缺位 > 72h', status: 'WATCH', val: '当前: 1/3在岗', threshold: '3方全缺位72h触发' },
  { id: 'BS-03', icon: '\u{1F4A3}', name: '评分崩塌', desc: '极端分差（|GM-HRBP|\u226560）+ S级超限（>20%）同期爆发', status: 'CLEAR', val: '当前极端分差: 2例', threshold: '\u226560分差+超限同发触发' },
  { id: 'BS-04', icon: '\u{1F512}', name: '哈希链断裂', desc: '审计链完整性校验连续2次失败，疑似系统篡改', status: 'CLEAR', val: '最后校验: 3min前 \u2713', threshold: '连续2次不一致触发' },
  { id: 'BS-05', icon: '\u{1F6A8}', name: '密折爆炸', desc: '24h内密折举报 > 5封，或涉L6成员举报超3封', status: 'CLEAR', val: '本周: 1封', threshold: '>5封/24h 或 涉L6>3封触发' },
  { id: 'BS-06', icon: '\u{1F310}', name: '全集团审批冻结', desc: '因系统故障/合规紧急情况导致全审批流中止', status: 'CLEAR', val: '当前: NORMAL', threshold: 'L6手动触发 / 系统自动触发' },
])

const statusBadge: Record<string, string> = { CLEAR: 'green', WATCH: 'yellow', ALERT: 'red' }
const statusBorder: Record<string, string> = { CLEAR: '#52c41a', WATCH: '#faad14', ALERT: '#ff4d4f' }

const clearCount = computed(() => swans.value.filter(s => s.status === 'CLEAR').length)
const watchCount = computed(() => swans.value.filter(s => s.status === 'WATCH').length)
const alertCount = computed(() => swans.value.filter(s => s.status === 'ALERT').length)

function borderStyle(status: string) {
  const colors: Record<string, string> = { CLEAR: '#52c41a', WATCH: '#faad14', ALERT: '#ff4d4f' }
  return `border-left: 4px solid ${colors[status] || '#d9d9d9'}`
}

const detailVisible = ref(false)
const currentSwan = ref<Swan | null>(null)
function viewDetail(swan: Swan) {
  currentSwan.value = swan
  detailVisible.value = true
}
</script>

<style scoped>
.page-container { padding: 0; }
.val-box {
  padding: 4px 8px;
  background: rgba(0,0,0,.03);
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}
.steps { display: flex; gap: 24px; }
.step { display: flex; gap: 12px; flex: 1; }
.step-marker {
  width: 28px; height: 28px; border-radius: 50%; background: #f0f0f0;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 600; color: #999; flex-shrink: 0;
}
.step-title { font-weight: 600; font-size: 13px; margin-bottom: 4px; }
.step-desc { font-size: 12px; color: #666; line-height: 1.5; }
</style>
