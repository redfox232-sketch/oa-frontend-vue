<template>
  <div class="page-container">
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title">跨域审计</div>
      <p style="font-size: 13px; color: var(--text2); margin: 0">
        跨域审计仪表盘，汇总审计只读、风险评估、薪酬只读及组织健康四大维度数据。点击卡片展开详细信息。
      </p>
    </div>

    <!-- 4 Dashboard Cards -->
    <div class="dashboard-grid">
      <!-- 审计只读 -->
      <div class="dash-card" :class="{ expanded: expanded === 'audit' }" @click="toggleExpand('audit')">
        <div class="dash-card-header">
          <div class="dash-icon" style="background: #e6f4ff; color: #1677ff">&#128269;</div>
          <div>
            <div class="dash-card-title">审计只读</div>
            <div class="dash-card-desc">跨域访问日志与权限审计</div>
          </div>
        </div>
        <div class="dash-card-stats">
          <div class="stat-item">
            <div class="stat-val">{{ auditData.totalLogs }}</div>
            <div class="stat-label">审计日志总数</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #ff4d4f">{{ auditData.anomalies }}</div>
            <div class="stat-label">异常事件</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #52c41a">{{ auditData.complianceRate }}%</div>
            <div class="stat-label">合规率</div>
          </div>
        </div>
        <div v-if="expanded === 'audit'" class="dash-card-detail" @click.stop>
          <table>
            <thead>
              <tr><th>时间</th><th>操作人</th><th>源域</th><th>目标域</th><th>操作</th><th>结果</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in auditData.logs" :key="row.id">
                <td>{{ row.time }}</td><td>{{ row.operator }}</td><td>{{ row.sourceDomain }}</td>
                <td>{{ row.targetDomain }}</td><td>{{ row.action }}</td>
                <td><span :class="row.result === '成功' ? 'badge-green' : 'badge-red'">{{ row.result }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 风险 -->
      <div class="dash-card" :class="{ expanded: expanded === 'risk' }" @click="toggleExpand('risk')">
        <div class="dash-card-header">
          <div class="dash-icon" style="background: #fff2e8; color: #d4380d">&#9888;</div>
          <div>
            <div class="dash-card-title">风险评估</div>
            <div class="dash-card-desc">跨域操作风险识别与分级</div>
          </div>
        </div>
        <div class="dash-card-stats">
          <div class="stat-item">
            <div class="stat-val" style="color: #ff4d4f">{{ riskData.high }}</div>
            <div class="stat-label">高风险</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #faad14">{{ riskData.medium }}</div>
            <div class="stat-label">中风险</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #52c41a">{{ riskData.low }}</div>
            <div class="stat-label">低风险</div>
          </div>
        </div>
        <div v-if="expanded === 'risk'" class="dash-card-detail" @click.stop>
          <table>
            <thead>
              <tr><th>风险ID</th><th>风险类型</th><th>等级</th><th>涉及域</th><th>发现时间</th><th>状态</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in riskData.items" :key="row.id">
                <td>{{ row.id }}</td><td>{{ row.type }}</td>
                <td><span :class="riskBadge[row.level]">{{ row.level }}</span></td>
                <td>{{ row.domain }}</td><td>{{ row.foundAt }}</td>
                <td><span :class="row.status === '已处理' ? 'badge-green' : 'badge-gold'">{{ row.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 薪酬只读 -->
      <div class="dash-card" :class="{ expanded: expanded === 'payroll' }" @click="toggleExpand('payroll')">
        <div class="dash-card-header">
          <div class="dash-icon" style="background: #f9f0ff; color: #722ed1">&#128176;</div>
          <div>
            <div class="dash-card-title">薪酬只读</div>
            <div class="dash-card-desc">跨域薪酬数据访问审计</div>
          </div>
        </div>
        <div class="dash-card-stats">
          <div class="stat-item">
            <div class="stat-val">{{ payrollData.accessCount }}</div>
            <div class="stat-label">访问次数</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #ff4d4f">{{ payrollData.violations }}</div>
            <div class="stat-label">违规访问</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ payrollData.authorizedUsers }}</div>
            <div class="stat-label">授权用户</div>
          </div>
        </div>
        <div v-if="expanded === 'payroll'" class="dash-card-detail" @click.stop>
          <table>
            <thead>
              <tr><th>时间</th><th>访问者</th><th>目标员工</th><th>数据范围</th><th>授权类型</th><th>是否违规</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in payrollData.records" :key="row.id">
                <td>{{ row.time }}</td><td>{{ row.accessor }}</td><td>{{ row.target }}</td>
                <td>{{ row.scope }}</td><td>{{ row.authType }}</td>
                <td><span :class="row.violation ? 'badge-red' : 'badge-green'">{{ row.violation ? '是' : '否' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 组织健康 -->
      <div class="dash-card" :class="{ expanded: expanded === 'orgHealth' }" @click="toggleExpand('orgHealth')">
        <div class="dash-card-header">
          <div class="dash-icon" style="background: #f6ffed; color: #389e0d">&#127973;</div>
          <div>
            <div class="dash-card-title">组织健康</div>
            <div class="dash-card-desc">跨域组织架构健康度指标</div>
          </div>
        </div>
        <div class="dash-card-stats">
          <div class="stat-item">
            <div class="stat-val" style="color: #52c41a">{{ orgHealthData.score }}</div>
            <div class="stat-label">健康评分</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ orgHealthData.crossDomainTeams }}</div>
            <div class="stat-label">跨域团队</div>
          </div>
          <div class="stat-item">
            <div class="stat-val" style="color: #faad14">{{ orgHealthData.warnings }}</div>
            <div class="stat-label">告警项</div>
          </div>
        </div>
        <div v-if="expanded === 'orgHealth'" class="dash-card-detail" @click.stop>
          <table>
            <thead>
              <tr><th>指标</th><th>当前值</th><th>基准值</th><th>趋势</th><th>状态</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in orgHealthData.metrics" :key="row.name">
                <td>{{ row.name }}</td><td>{{ row.value }}</td><td>{{ row.baseline }}</td>
                <td>{{ row.trend }}</td>
                <td><span :class="row.ok ? 'badge-green' : 'badge-red'">{{ row.ok ? '正常' : '异常' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const expanded = ref<string | null>(null)
const loading = ref(false)

const riskBadge: Record<string, string> = { '高': 'badge-red', '中': 'badge-gold', '低': 'badge-green' }

function toggleExpand(key: string) { expanded.value = expanded.value === key ? null : key }

const auditData = reactive({
  totalLogs: 1247, anomalies: 8, complianceRate: 99.4,
  logs: [
    { id: 1, time: '2026-04-18 09:15', operator: '星火', sourceDomain: '技术域', targetDomain: '财务域', action: '查询薪酬汇总', result: '成功' },
    { id: 2, time: '2026-04-18 08:50', operator: '飞羽', sourceDomain: '产品域', targetDomain: '人事域', action: '导出花名册', result: '拒绝' },
    { id: 3, time: '2026-04-17 17:30', operator: '暮光', sourceDomain: '管理域', targetDomain: '技术域', action: '查看代码仓库', result: '成功' },
    { id: 4, time: '2026-04-17 15:20', operator: '朝霞', sourceDomain: '运营域', targetDomain: '财务域', action: '查询预算', result: '成功' },
  ],
})

const riskData = reactive({
  high: 2, medium: 5, low: 12,
  items: [
    { id: 'R-001', type: '越权访问', level: '高', domain: '财务域 -> 人事域', foundAt: '2026-04-18 08:00', status: '处理中' },
    { id: 'R-002', type: '批量导出', level: '高', domain: '技术域 -> 全域', foundAt: '2026-04-17 22:30', status: '已处理' },
    { id: 'R-003', type: '异常频率', level: '中', domain: '产品域 -> 财务域', foundAt: '2026-04-17 14:00', status: '处理中' },
    { id: 'R-004', type: '非工作时段', level: '中', domain: '运营域 -> 人事域', foundAt: '2026-04-16 03:15', status: '已处理' },
  ],
})

const payrollData = reactive({
  accessCount: 386, violations: 3, authorizedUsers: 24,
  records: [
    { id: 1, time: '2026-04-18 10:00', accessor: 'HRBP-碧落', target: '技术中心全员', scope: '月度薪酬汇总', authType: 'HRBP授权', violation: false },
    { id: 2, time: '2026-04-18 09:30', accessor: '星火', target: 'L005暮光', scope: '个人薪资明细', authType: '无授权', violation: true },
    { id: 3, time: '2026-04-17 16:45', accessor: 'L6-清风', target: '运营部全员', scope: '奖金分布', authType: 'L6授权', violation: false },
    { id: 4, time: '2026-04-17 11:20', accessor: 'HRBP-朝霞', target: '产品中心全员', scope: '调薪记录', authType: 'HRBP授权', violation: false },
  ],
})

const orgHealthData = reactive({
  score: 87, crossDomainTeams: 14, warnings: 3,
  metrics: [
    { name: '跨域协作效率', value: '92%', baseline: '85%', trend: '↑ +3%', ok: true },
    { name: '权限合规率', value: '99.4%', baseline: '99%', trend: '→ 持平', ok: true },
    { name: '跨域人员流动率', value: '18%', baseline: '15%', trend: '↑ +5%', ok: false },
    { name: '域间沟通频次', value: '2.3次/天', baseline: '2次/天', trend: '↑ +15%', ok: true },
    { name: '数据隔离完整性', value: '96%', baseline: '98%', trend: '↓ -2%', ok: false },
  ],
})

async function fetchAllData() {
  loading.value = true
  try {
    const [audit, risk, payroll, health] = await Promise.allSettled([
      http.get('/cross-domain/audit-readonly'),
      http.get('/cross-domain/risk'),
      http.get('/cross-domain/payroll-readonly'),
      http.get('/cross-domain/org-health'),
    ])
    if (audit.status === 'fulfilled' && audit.value) Object.assign(auditData, audit.value)
    if (risk.status === 'fulfilled' && risk.value) Object.assign(riskData, risk.value)
    if (payroll.status === 'fulfilled' && payroll.value) Object.assign(payrollData, payroll.value)
    if (health.status === 'fulfilled' && health.value) Object.assign(orgHealthData, health.value)
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
  finally { loading.value = false }
}

onMounted(fetchAllData)
</script>

<style scoped>
.page-container { padding: 0; }

.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.dash-card {
  background: var(--bg2, #fff); border: 1px solid var(--border);
  border-radius: var(--radius-md, 8px); padding: 16px; cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s;
}
.dash-card:hover { border-color: var(--primary, #1677ff); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); }
.dash-card.expanded { grid-column: 1 / -1; cursor: default; border-color: var(--primary, #1677ff); }

.dash-card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.dash-icon {
  width: 40px; height: 40px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 20px; flex-shrink: 0;
}
.dash-card-title { font-weight: 600; font-size: 15px; }
.dash-card-desc { font-size: 12px; color: var(--text2, #999); margin-top: 2px; }

.dash-card-stats { display: flex; gap: 16px; }
.stat-item { flex: 1; text-align: center; }
.stat-val { font-size: 22px; font-weight: 700; }
.stat-label { font-size: 12px; color: var(--text2, #999); margin-top: 2px; }

.dash-card-detail {
  margin-top: 16px; padding-top: 16px;
  border-top: 1px solid var(--border); cursor: default;
  overflow-x: auto;
}

@media (max-width: 768px) {
  .dashboard-grid { grid-template-columns: 1fr; }
}
</style>
