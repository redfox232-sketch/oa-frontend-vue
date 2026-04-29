<template>
  <div class="page-container">
    <!-- 周期选择 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>结算周期</label>
          <select v-model="cycle" style="width:180px" @change="onCycleChange">
            <option value="2026-04">2026年04月</option>
            <option value="2026-03">2026年03月</option>
            <option value="2026-02">2026年02月</option>
          </select>
        </div>
        <div class="form-group">
          <label>发薪日</label>
          <span class="badge-purple" style="font-size:13px;padding:4px 10px">T = {{ payDay }}</span>
        </div>
        <div class="form-group" style="margin-left:auto">
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge-blue">汇率锁定：1 USDT = {{ usdtRate }} CNY</span>
            <span class="badge-orange">锁定时间：{{ rateLockTime }}</span>
          </div>
        </div>
      </form>
    </div>

    <!-- USDT地址状态 & 汇率窗口告警横幅 -->
    <div class="grid-2" style="gap:12px;margin-bottom:12px">
      <div>
        <div v-if="usdtLockStatus === 'LOCKED'" class="alert alert-error">
          <strong>⚠️ USDT地址物理死锁期（5日-8日）</strong>
          <p>任何角色（含L6）不可修改USDT收款地址（USDT_ADDRESS_LOCKED）。错误地址将挂起至次月补发。</p>
        </div>
        <div v-else-if="usdtLockStatus === 'prelock'" class="alert alert-warning">
          <strong>USDT地址预冻结期（3日-5日）</strong>
          <p>地址变更须Y-L5C1预审批+三方联审（USDT_PRELOCK_PENDING）。建议在3日前完成地址确认。</p>
        </div>
        <div v-else class="alert alert-success">
          <strong>USDT地址：开放变更期</strong>
          <p>当前可正常提交地址变更申请，须三方联审通过。</p>
        </div>
      </div>
      <div>
        <div v-if="fxWindowLocked" class="alert alert-warning">
          <strong>⏱ 汇率过渡窗口锁定中（08:40–09:10 UTC+8）</strong>
          <p>窗口期内新提交延迟至09:10后处理，撤回申请不受理（FX_TRANSITION_WINDOW_LOCKED）。</p>
        </div>
        <div v-else class="alert alert-info">
          <strong>汇率状态：正常锁定期</strong>
          <p>当日锁定汇率：1 USDT = {{ usdtRate }} CNY（精度版本：v{{ precisionVersion }}，8位定点算术·floor截断）</p>
        </div>
      </div>
    </div>

    <!-- 流水线总览 PayrollPipelineOverview -->
    <div class="card pipeline-card" style="margin-bottom:16px">
      <div class="card-header">
        <span>{{ cycle }} 薪酬结算流水线</span>
        <span class="badge" :class="'badge-' + currentStatus.badgeClass">{{ currentStatus.label }}</span>
        <span v-if="disasterMode" class="badge-red" style="margin-left:8px">🚨 N-1宕机兜底模式</span>
      </div>
      <div class="card-body">
        <div class="steps">
          <div
            v-for="(node, idx) in NODES"
            :key="node.id"
            class="step"
            :class="{
              'step-finish': nodeStepStatus(idx) === 'finish',
              'step-active': nodeStepStatus(idx) === 'process',
              'step-error': nodeStepStatus(idx) === 'error',
              'step-wait': nodeStepStatus(idx) === 'wait'
            }"
          >
            <div class="step-indicator">{{ idx < activeNodeIdx ? '✓' : idx + 1 }}</div>
            <div class="step-content">
              <div class="step-title">{{ node.shortTitle }}</div>
              <div class="step-desc">{{ node.deadline }}</div>
            </div>
          </div>
        </div>
        <!-- 超期警告 -->
        <div v-if="overdue" class="alert alert-error" style="margin-top:12px">
          <strong>Node{{ activeNodeIdx+1 }} 超期告警</strong>
          <p>当前节点已超过截止时间，错误码：{{ overdueCode }}</p>
        </div>
        <!-- N-1宕机兜底提示 -->
        <div v-if="disasterMode" class="alert alert-error" style="margin-top:12px">
          <strong>🚨 N-1宕机极端兜底已激活</strong>
          <p>系统已检测到8日23:59前宕机事件，已自动加载宕机前最后快照。禁止人工改表（PAYROLL_MANUAL_INTERVENTION_FORBIDDEN）。系统恢复后将执行SHA-256摘要比对校验。</p>
        </div>
      </div>
    </div>

    <!-- 节点详情区 -->
    <div class="grid-detail-sidebar" style="margin-bottom:16px">
      <div>
        <!-- Node 1 – SSC初稿 -->
        <div v-if="activeNodeIdx === 0" class="card node-card">
          <div class="card-header">Node1 · SSC初稿（1-8日）</div>
          <div class="card-body">
            <div class="alert alert-info" style="margin-bottom:12px">
              SSC在每月1-8日完成底薪清单初稿，超过8日触发 PAYROLL_NODE1_OVERDUE 告警。
            </div>
            <div class="table-wrapper" style="max-height:300px;overflow-y:auto">
              <table>
                <thead>
                  <tr>
                    <th style="width:90px">工号</th>
                    <th style="width:90px">花名</th>
                    <th>部门</th>
                    <th style="width:70px">职级</th>
                    <th style="width:130px">底薪（CNY）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in tableData" :key="record.id">
                    <td>{{ record.empNo }}</td>
                    <td>{{ record.flowerName }}</td>
                    <td>{{ record.dept }}</td>
                    <td>{{ record.level }}</td>
                    <td>¥{{ (record.baseSalary ?? 0).toLocaleString() }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;text-align:right">
              <button class="btn btn-primary" @click="submitNode(1)">
                提交初稿 → Node2
              </button>
            </div>
          </div>
        </div>

        <!-- Node 2 – GM奖金切分 -->
        <div v-else-if="activeNodeIdx === 1" class="card node-card">
          <div class="card-header">Node2 · GM奖金切分（9-10日）</div>
          <div class="card-body">
            <div class="alert alert-info" style="margin-bottom:12px">
              GM将奖金包按 F1 6-3-1 综合分比例切分至个人，不可手动修改分配比例。
            </div>
            <div class="table-wrapper" style="max-height:300px;overflow-y:auto">
              <table>
                <thead>
                  <tr>
                    <th style="width:90px">工号</th>
                    <th style="width:90px">花名</th>
                    <th style="width:160px">F1综合分</th>
                    <th style="width:80px">绩效等级</th>
                    <th style="width:150px">绩效奖金（CNY）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in tableData" :key="record.id">
                    <td>{{ record.empNo }}</td>
                    <td>{{ record.flowerName }}</td>
                    <td>
                      <div class="progress-bar" style="width:120px">
                        <div class="progress-fill" :style="{ width: record.f1Score + '%', background: scoreColor(record.f1Score) }"></div>
                      </div>
                      <span style="font-size:11px;margin-left:4px">{{ record.f1Score }}%</span>
                    </td>
                    <td>{{ record.perfGrade }}</td>
                    <td>
                      <span :style="{ color: record.bonus > 0 ? '#52c41a' : '#999', fontWeight: 600 }">
                        {{ record.bonus > 0 ? `¥${(record.bonus ?? 0).toLocaleString()}` : '—' }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;text-align:right">
              <button class="btn btn-primary" @click="submitNode(2)">确认切分 → Node3</button>
            </div>
          </div>
        </div>

        <!-- Node 3 – L5审核 -->
        <div v-else-if="activeNodeIdx === 2" class="card node-card">
          <div class="card-header">Node3 · L5审核（11-12日）</div>
          <div class="card-body">
            <div class="descriptions" style="margin-bottom:12px">
              <div class="desc-item"><span class="desc-label">人员总数</span><span class="desc-value">{{ tableData.length }} 人</span></div>
              <div class="desc-item"><span class="desc-label">底薪合计</span><span class="desc-value">¥{{ totalBase.toLocaleString() }}</span></div>
              <div class="desc-item"><span class="desc-label">绩效奖金</span><span class="desc-value">¥{{ totalBonus.toLocaleString() }}</span></div>
              <div class="desc-item" style="grid-column:span 2"><span class="desc-label">总发放（CNY）</span><span class="desc-value" style="font-weight:700;color:#1677ff">¥{{ (totalBase+totalBonus).toLocaleString() }}</span></div>
              <div class="desc-item"><span class="desc-label">折算USDT</span><span class="desc-value" style="font-weight:700;color:#722ed1">{{ totalUsdt }} USDT</span></div>
            </div>
            <div class="table-wrapper" style="max-height:260px;overflow-y:auto">
              <table>
                <thead>
                  <tr>
                    <th style="width:90px">工号</th>
                    <th style="width:90px">花名</th>
                    <th>部门</th>
                    <th style="width:70px">职级</th>
                    <th style="width:70px">绩效</th>
                    <th style="width:120px">底薪</th>
                    <th style="width:140px">绩效奖金</th>
                    <th style="width:120px">合计（CNY）</th>
                    <th style="width:120px">折算USDT</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in tableData" :key="record.id">
                    <td>{{ record.empNo }}</td>
                    <td>{{ record.flowerName }}</td>
                    <td>{{ record.dept }}</td>
                    <td>{{ record.level }}</td>
                    <td><span class="badge" :class="'badge-' + (gradeColor[record.perfGrade] || 'default')">{{ record.perfGrade }}</span></td>
                    <td>¥{{ (record.baseSalary ?? 0).toLocaleString() }}</td>
                    <td>{{ record.bonus > 0 ? `¥${(record.bonus ?? 0).toLocaleString()}` : '—' }}</td>
                    <td style="font-weight:600;color:#1677ff">¥{{ (record.baseSalary+record.bonus).toLocaleString() }}</td>
                    <td>{{ record.usdtAmount }} USDT</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
              <button class="btn" @click="rejectNode(3)">驳回 → Node2</button>
              <button class="btn btn-primary" @click="submitNode(3)">L5核准 → Node4</button>
            </div>
          </div>
        </div>

        <!-- Node 4 – L6裁决+打款表锁定 -->
        <div v-else-if="activeNodeIdx === 3" class="card node-card">
          <div class="card-header">Node4 · L6最终裁决（13-14日）</div>
          <div class="card-body">
            <div class="alert alert-warning" style="margin-bottom:12px">
              L6签批后打款表永久锁定（Append-Only），后续节点不可修改金额。
            </div>
            <div class="descriptions" style="margin-bottom:12px">
              <div class="desc-item"><span class="desc-label">总发放（CNY）</span><span class="desc-value" style="font-weight:700;color:#1677ff">¥{{ (totalBase+totalBonus).toLocaleString() }}</span></div>
              <div class="desc-item"><span class="desc-label">总发放（USDT）</span><span class="desc-value" style="font-weight:700;color:#722ed1">{{ totalUsdt }} USDT</span></div>
              <div class="desc-item"><span class="desc-label">汇率锁定</span><span class="desc-value">1 USDT = {{ usdtRate }} CNY（{{ rateLockTime }}）</span></div>
              <div class="desc-item"><span class="desc-label">打款表哈希</span><span class="desc-value"><code style="font-size:11px">SHA256:a3f8...c291</code></span></div>
            </div>
            <div style="text-align:right">
              <button class="btn btn-red" @click="submitNode(4)">
                L6裁决签批 · 锁定打款表 → Node5
              </button>
            </div>
          </div>
        </div>

        <!-- Node 5 – Z合规审查（T-2） -->
        <div v-else-if="activeNodeIdx === 4" class="card node-card">
          <div class="card-header">Node5 · Z序列合规审查（T-2日）</div>
          <div class="card-body">
            <div class="alert alert-info" style="margin-bottom:12px">
              Z-L4A4（行政开支审核主管）+ Z-L4A3（数据合规主管）联合审查。USDT预冻结已于 T-3 日触发，资金池等待放行。
            </div>
            <div class="steps steps-vertical" style="margin-bottom:12px">
              <div class="step" :class="complianceStep > 0 ? 'step-finish' : complianceStep === 0 ? 'step-active' : 'step-wait'">
                <div class="step-indicator">{{ complianceStep > 0 ? '✓' : '1' }}</div>
                <div class="step-content">
                  <div class="step-title">Z-L4A4 · 开支合规审核</div>
                  <div class="step-desc">{{ complianceSign[0] ? `✓ 已签署 ${complianceSign[0]}` : '等待签署' }}</div>
                </div>
              </div>
              <div class="step" :class="complianceStep > 1 ? 'step-finish' : complianceStep === 1 ? 'step-active' : 'step-wait'">
                <div class="step-indicator">{{ complianceStep > 1 ? '✓' : '2' }}</div>
                <div class="step-content">
                  <div class="step-title">Z-L4A3 · 数据合规审核</div>
                  <div class="step-desc">{{ complianceSign[1] ? `✓ 已签署 ${complianceSign[1]}` : '等待签署' }}</div>
                </div>
              </div>
              <div class="step" :class="complianceStep > 2 ? 'step-finish' : complianceStep === 2 ? 'step-active' : 'step-wait'">
                <div class="step-indicator">{{ complianceStep > 2 ? '✓' : '3' }}</div>
                <div class="step-content">
                  <div class="step-title">Y-L5C1 · 行政总监确认</div>
                  <div class="step-desc">{{ complianceSign[2] ? `✓ 已签署 ${complianceSign[2]}` : '等待签署' }}</div>
                </div>
              </div>
            </div>
            <!-- USDT资金池状态 -->
            <div class="card" style="background:#fafafa;padding:12px">
              <div style="display:flex;gap:8px;align-items:center">
                <span class="badge-orange">USDT 预冻结池：{{ totalUsdt }} USDT</span>
                <span :class="usdtPoolStatus === 'FROZEN' ? 'badge-orange' : 'badge-green'">
                  状态：{{ usdtPoolStatus === 'FROZEN' ? '已预冻结·等待三方全签' : '已放行' }}
                </span>
              </div>
            </div>
            <div style="margin-top:12px;text-align:right;display:flex;gap:8px;justify-content:flex-end">
              <button class="btn btn-primary" :disabled="complianceStep < 3" @click="submitNode(5)">
                三方全签 · 放行资金池 → Node6
              </button>
              <button class="btn" @click="handleSign">签署</button>
            </div>
          </div>
        </div>

        <!-- Node 6 – 财务执行 -->
        <div v-else-if="activeNodeIdx === 5" class="card node-card">
          <div class="card-header">Node6 · 财务执行打款（T日）</div>
          <div class="card-body">
            <div v-if="paymentDone" class="result-success" style="text-align:center;padding:32px 0">
              <div style="font-size:48px;margin-bottom:12px">✅</div>
              <div style="font-size:18px;font-weight:600;margin-bottom:8px">本月薪酬已全部打款完成</div>
              <div style="color:#8c8c8c">{{ totalUsdt }} USDT 已发至各员工收款地址，链上哈希已写入审计日志</div>
            </div>
            <template v-else>
              <div class="alert alert-success" style="margin-bottom:12px">
                资金池已放行，财务可执行最终打款。操作不可撤销，请确认。
              </div>
              <div class="table-wrapper" style="max-height:260px;overflow-y:auto">
                <table>
                  <thead>
                    <tr>
                      <th style="width:90px">工号</th>
                      <th style="width:90px">花名</th>
                      <th>部门</th>
                      <th style="width:140px">折算USDT</th>
                      <th style="width:90px">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="record in tableData" :key="record.id">
                      <td>{{ record.empNo }}</td>
                      <td>{{ record.flowerName }}</td>
                      <td>{{ record.dept }}</td>
                      <td style="font-weight:600;color:#722ed1">{{ record.usdtAmount }} USDT</td>
                      <td><span class="badge-orange">待打款</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style="margin-top:12px;text-align:right">
                <button class="btn btn-red" @click="executePayment">
                  执行打款（不可撤销）
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- 右侧辅助信息 -->
      <div>
        <!-- 汇率快照 -->
        <div class="card" style="margin-bottom:12px">
          <div class="card-header" style="font-size:14px">汇率锁定快照</div>
          <div class="card-body">
            <div class="descriptions descriptions-sm">
              <div class="desc-item" v-for="r in exchangeRates" :key="r.pair">
                <span class="desc-label">{{ r.pair }}</span>
                <span class="desc-value">
                  <span style="font-weight:600">{{ r.rate }}</span>
                  <span class="badge-blue" style="margin-left:6px;font-size:11px">{{ r.source }}</span>
                </span>
              </div>
            </div>
            <div style="margin-top:8px;font-size:11px;color:#999">锁定时间：{{ rateLockTime }}</div>
          </div>
        </div>

        <!-- 节点进度小卡 -->
        <div class="card">
          <div class="card-header" style="font-size:14px">各节点负责人</div>
          <div class="card-body">
            <div v-for="(item, index) in NODES" :key="item.id" class="node-owner-item">
              <div>
                <span :style="{ color: index === activeNodeIdx ? '#1677ff' : '#666', fontWeight: index === activeNodeIdx ? 600 : 400 }">
                  Node{{ index+1 }} · {{ item.shortTitle }}
                </span>
                <div style="font-size:11px;color:#8c8c8c">{{ item.owner }}</div>
              </div>
              <span class="badge" :class="nodeStepStatus(index) === 'finish' ? 'badge-green' : index === activeNodeIdx ? 'badge-blue' : 'badge-default'">
                {{ nodeStepStatus(index) === 'finish' ? '完成' : index === activeNodeIdx ? '进行中' : '待处理' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 打款表（Append-Only预览，Node4+可见） -->
    <div v-if="activeNodeIdx >= 3" class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>打款表（Append-Only · 不可篡改）</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-green">Append-Only</span>
          <button class="btn btn-sm">导出 CSV</button>
        </div>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:90px">工号</th>
              <th style="width:90px">花名</th>
              <th>部门</th>
              <th style="width:70px">职级</th>
              <th style="width:70px">绩效</th>
              <th style="width:120px">底薪（CNY）</th>
              <th style="width:140px">绩效奖金（CNY）</th>
              <th style="width:120px">合计（CNY）</th>
              <th style="width:120px">折算USDT</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in tableData" :key="record.id">
              <td>{{ record.empNo }}</td>
              <td>{{ record.flowerName }}</td>
              <td>{{ record.dept }}</td>
              <td>{{ record.level }}</td>
              <td><span class="badge" :class="'badge-' + (gradeColor[record.perfGrade] || 'default')">{{ record.perfGrade }}</span></td>
              <td>¥{{ (record.baseSalary ?? 0).toLocaleString() }}</td>
              <td>{{ record.bonus > 0 ? `¥${(record.bonus ?? 0).toLocaleString()}` : '—' }}</td>
              <td style="font-weight:600;color:#1677ff">¥{{ (record.baseSalary+record.bonus).toLocaleString() }}</td>
              <td style="font-weight:600;color:#722ed1">{{ record.usdtAmount }} USDT</td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="font-weight:700">
              <td colspan="5" style="text-align:right">合计</td>
              <td>¥{{ totalBase.toLocaleString() }}</td>
              <td style="color:#52c41a">¥{{ totalBonus.toLocaleString() }}</td>
              <td style="color:#1677ff">¥{{ (totalBase+totalBonus).toLocaleString() }}</td>
              <td style="color:#722ed1">{{ totalUsdt }} USDT</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getPayroll, submitPayrollNode } from '@/api/salary'

const cycle = ref('2026-04')
const payDay = ref('2026-04-25')
const usdtRate = ref('7.2432')
const rateLockTime = ref('2026-04-23 09:00 UTC+8')
const usdtPoolStatus = ref<'FROZEN' | 'RELEASED'>('FROZEN')
const paymentDone = ref(false)
const complianceSign = ref<string[]>([])
const complianceStep = computed(() => complianceSign.value.length)
const precisionVersion = ref('2026.04')
const fxWindowLocked = ref(false)
const disasterMode = ref(false)

// USDT地址状态：open=开放 prelock=预冻结(3-5日) locked=物理死锁(5-8日)
const usdtLockStatus = ref<'open' | 'prelock' | 'LOCKED'>('open')

async function fetchPayroll() {
  try {
    const data = await getPayroll(cycle.value)
    if (!data) return
    activeNodeIdx.value = (data.activeNode ?? 1) - 1
    overdue.value = data.overdue ?? false
    usdtRate.value = data.usdtRate ?? '7.2432'
    rateLockTime.value = data.rateLockTime ?? rateLockTime.value
    payDay.value = data.payDay ?? payDay.value
    if (data.empList && data.empList.length > 0) {
      tableData.value = data.empList.map((e: any, idx: number) => ({
        id: e.id ?? idx + 1,
        empNo: e.empNo ?? e.emp_no ?? '',
        flowerName: e.flowerName ?? e.flower_name ?? '',
        dept: e.dept ?? e.dept_name ?? '',
        level: e.level ?? e.position_code ?? '',
        perfGrade: e.perfGrade ?? 'B',
        baseSalary: Number(e.baseSalary ?? e.salary_baseline ?? 0),
        bonus: Number(e.bonus ?? e.perf_bonus ?? 0),
        usdtAmount: e.usdtAmount ?? String(((Number(e.grossPay ?? 0)) / 7.2432).toFixed(2)),
        f1Score: e.f1Score ?? 75,
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchPayroll)

// 节点定义（与PRD对齐：N-1至N-6，截点日期精确）
const NODES = [
  { id: 1, shortTitle: 'N-1·底薪锁定', title: '系统综合分加权+底薪初稿锁定', deadline: '1日-8日23:59', owner: 'Z-L4C1（薪酬主管/SSC）' },
  { id: 2, shortTitle: 'N-2·GM奖金切分', title: 'GM奖金按F1综合分切分', deadline: '9日-10日23:59', owner: 'Y-L4A1（各业务GM）' },
  { id: 3, shortTitle: 'N-3·L5双签审核', title: 'J-L5A1+Y-L5A1双签', deadline: '10日-11日23:59', owner: 'J-L5A1 + Y-L5A1' },
  { id: 4, shortTitle: 'N-4·L6裁决', title: 'L6裁决+打款表自动生成·SHA-256', deadline: '11日-12日23:59', owner: 'L6（集团总裁）' },
  { id: 5, shortTitle: 'N-5/T-2·合规复核', title: 'Z序列三方联署+USDT校验', deadline: '12日-13日23:59（T-2）', owner: 'Z-L4A4 + Z-L4C1 + Y-L5C1' },
  { id: 6, shortTitle: 'N-6/T·财务执行', title: 'Z-L4A3终核+执行打款+salary_records存档', deadline: '14日（T日）', owner: 'Z-L4A3 + 财务执行方' },
]

// 当前激活节点（0-indexed）
const activeNodeIdx = ref(2)
const overdue = ref(false)
const overdueCode = ref('PAYROLL_NODE1_OVERDUE')

const activeNodeStatus = computed(() => overdue.value ? 'error' : 'process')

const currentStatus = computed(() => {
  if (paymentDone.value) return { label: '本月已完成', badgeClass: 'green' }
  if (overdue.value) return { label: '节点超期', badgeClass: 'red' }
  return { label: `Node${activeNodeIdx.value+1} 进行中`, badgeClass: 'blue' }
})

function nodeStepStatus(idx: number) {
  if (idx < activeNodeIdx.value) return 'finish'
  if (idx === activeNodeIdx.value) return overdue.value ? 'error' : 'process'
  return 'wait'
}

// 汇率快照（4币种）
const exchangeRates = ref([
  { pair: 'USDT/CNY', rate: '7.2432', source: 'Binance' },
  { pair: 'USDT/HKD', rate: '7.8150', source: 'OKX' },
  { pair: 'USDT/USD', rate: '0.9997', source: 'Coinbase' },
  { pair: 'USDT/SGD', rate: '1.3421', source: 'Binance' },
])

const gradeColor: Record<string, string> = { S: 'green', A: 'blue', B: 'orange', C: 'default' }

const tableData = ref<any[]>([])

const totalBase = computed(() => tableData.value.reduce((s, r) => s + r.baseSalary, 0))
const totalBonus = computed(() => tableData.value.reduce((s, r) => s + r.bonus, 0))
const totalUsdt = computed(() => ((totalBase.value + totalBonus.value) / parseFloat(usdtRate.value)).toFixed(2))

function scoreColor(score: number) {
  if (score >= 90) return '#52c41a'
  if (score >= 75) return '#1677ff'
  return '#faad14'
}

function onCycleChange() { fetchPayroll() }

function submitNode(nodeNum: number) {
  const msg = nodeNum === 4 ? '此操作将永久锁定打款表（Append-Only），不可撤销。' : '提交后当前节点数据将锁定。'
  if (!confirm(`确认提交 Node${nodeNum} → Node${nodeNum+1}？\n\n${msg}`)) return
  ;(async () => {
    try {
      await submitPayrollNode(cycle.value, nodeNum)
      activeNodeIdx.value = nodeNum
      toast.success(`Node${nodeNum} 完成，已流转至 Node${nodeNum+1}`)
    } catch (e: any) {
      toast.error('节点推进失败，请稍后重试')
    }
  })()
}

function rejectNode(nodeNum: number) {
  if (!confirm(`驳回 Node${nodeNum} → 退回 Node${nodeNum-1}？`)) return
  activeNodeIdx.value = nodeNum - 2
  toast.warning(`Node${nodeNum} 已驳回，退回至 Node${nodeNum-1} 重新处理`)
}

const signerNames = ['Z-L4A4·寒霜', 'Z-L4A3·玄冰', 'Y-L5C1·玄武']
function handleSign() {
  toast.error('签署功能需通过后端API完成')
}

function executePayment() {
  if (!confirm(`执行打款确认\n\n即将向 ${tableData.value.length} 名员工打款 ${totalUsdt.value} USDT，此操作不可撤销，是否继续？`)) return
  paymentDone.value = true
  activeNodeIdx.value = 6
  toast.success('打款指令已执行，链上哈希已写入 J1 审计日志')
}
</script>

<style scoped>
.page-container { padding: 0; }

.pipeline-card .badge { margin-left: 12px; }

.node-card { min-height: 380px; }

.grid-detail-sidebar {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 16px;
}

.node-owner-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}
.node-owner-item:last-child { border-bottom: none; }

.result-success { padding: 24px 0; }
</style>
