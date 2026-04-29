<template>
  <div class="page-container">
    <!-- 告警横幅 -->
    <div v-if="demotionHoldCount > 0" class="alert alert-error" style="margin-bottom:10px">
      <strong>{{ demotionHoldCount }} 个降级工单处于 DEMOTION_HOLD</strong>
      <div style="font-size:12px;margin-top:4px">分差告警（≥60分）已触发，相关降级工单已自动追加DEMOTION_HOLD（423），审查结论落盘前不可人工解锁（DEMOTION_HOLD_ACTIVE）。</div>
    </div>
    <div v-if="conflictOfInterestCount > 0" class="alert alert-warning" style="margin-bottom:10px">
      <strong>{{ conflictOfInterestCount }} 个降级存在利益冲突预警</strong>
      <div style="font-size:12px;margin-top:4px">降级员工的首个绩效周期内，直属主管和HRBP均未变更，触发防报复审查。需Y-L5A1+L6双签确认（DEMOTION_CONFLICT_OF_INTEREST）。</div>
    </div>
    <div v-if="demotionLockedCount > 0" class="alert alert-warning" style="margin-bottom:10px">
      <strong>{{ demotionLockedCount }} 人处于 DEMOTION_LOCKED 冷冻期</strong>
      <div style="font-size:12px;margin-top:4px">员工18个月内累计降级已达2次上限，冻结6个月（423 DEMOTION_LOCKED），需Y-L5A1+L6双签解锁。</div>
    </div>

    <!-- 搜索区 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">考核周期</label>
          <select v-model="currentCycle" style="width:180px" @change="fetchData">
            <option value="2026Q1">2026年第一季度</option>
            <option value="2025Q4">2025年第四季度</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">职级序列</label>
          <select v-model="trackFilter" style="width:120px">
            <option value="">全部</option>
            <option value="P">P序列（专业 P1-P9）</option>
            <option value="M">M序列（管理 M1-M7）</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">流转状态</label>
          <select v-model="lockFilter" style="width:180px">
            <option value="">全部状态</option>
            <option value="IDLE">IDLE（无活跃流转）</option>
            <option value="PROMOTION_IN_PROGRESS">晋升进行中</option>
            <option value="DEMOTION_IN_PROGRESS">降级进行中</option>
            <option value="DEMOTION_HOLD">DEMOTION_HOLD</option>
            <option value="DEMOTION_LOCKED">DEMOTION_LOCKED</option>
          </select>
        </div>
        <button class="btn btn-primary" @click="fetchData">查询</button>
      </div>
    </div>

    <!-- 汇总卡 -->
    <div class="kpi-row" style="grid-template-columns:repeat(5,1fr);margin-bottom:12px">
      <div class="kpi" style="cursor:pointer" @click="lockFilter = 'PROMOTION_IN_PROGRESS'">
        <div class="kpi-val" style="color:#52c41a">{{ stats.promotionInProgress }}</div>
        <div class="kpi-label">晋升进行中</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="lockFilter = 'DEMOTION_IN_PROGRESS'">
        <div class="kpi-val" style="color:#faad14">{{ stats.demotionInProgress }}</div>
        <div class="kpi-label">降级进行中</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="lockFilter = 'DEMOTION_HOLD'">
        <div class="kpi-val" style="color:#ff4d4f">{{ demotionHoldCount }}</div>
        <div class="kpi-label">DEMOTION_HOLD</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="lockFilter = 'DEMOTION_LOCKED'">
        <div class="kpi-val" style="color:#722ed1">{{ demotionLockedCount }}</div>
        <div class="kpi-label">DEMOTION_LOCKED</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" :style="{ color: nominationPct > 20 ? '#ff4d4f' : nominationPct > 15 ? '#faad14' : '#52c41a' }">{{ nominationPct }}%</div>
        <div class="kpi-label">本期提名率</div>
      </div>
    </div>

    <!-- 图表 -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
      <div class="card">
        <div class="card-title">P/M职级分布（含3档职等）</div>
        <v-chart :option="barOption" style="height:220px" autoresize />
      </div>
      <div class="card">
        <div class="card-title">职级晋升趋势（近4季度）</div>
        <v-chart :option="lineOption" style="height:220px" autoresize />
      </div>
    </div>

    <!-- 员工职级明细表 -->
    <div class="card">
      <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
        <span>员工职级明细 · 流转锁状态</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm btn-primary" @click="openPromote" :disabled="!selectedRow">
            发起晋升
          </button>
          <button class="btn btn-sm btn-red" @click="openDemote" :disabled="!selectedRow">
            发起降级（举证）
          </button>
          <button class="btn btn-sm">导出</button>
        </div>
      </div>

      <div style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th style="width:40px"></th>
              <th style="width:90px">工号</th>
              <th style="width:80px">花名</th>
              <th style="width:100px">部门</th>
              <th style="width:100px">当前职级</th>
              <th style="width:90px">在级时长</th>
              <th style="width:130px">近3期绩效</th>
              <th style="width:170px">流转锁</th>
              <th style="width:100px">晋升资格</th>
              <th style="width:120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in pagedData" :key="record.id"
              :class="{ 'row-selected': selectedRow?.id === record.id }"
              @click="selectedRow = record" style="cursor:pointer">
              <td>
                <input type="radio" :checked="selectedRow?.id === record.id" @change="selectedRow = record" />
              </td>
              <td>{{ record.empNo }}</td>
              <td>{{ record.name }}</td>
              <td>{{ record.dept }}</td>
              <td>
                <span class="level-tag" :class="levelClass(record.track, record.level, record.tier)">
                  {{ record.track }}{{ record.level }}-{{ record.tier }}
                </span>
              </td>
              <td>{{ record.levelDuration }}</td>
              <td>
                <div style="display:flex;gap:4px">
                  <span v-for="(g, i) in record.perfHistory" :key="i"
                    :class="'badge-' + perfBadge[g]" style="font-size:11px">{{ g }}</span>
                </div>
              </td>
              <td>
                <template v-if="record.lockStatus === 'IDLE'">
                  <span class="badge-green">IDLE</span>
                </template>
                <template v-else-if="record.lockStatus === 'PROMOTION_IN_PROGRESS'">
                  <span class="badge-green" style="font-size:11px">晋升进行中</span>
                </template>
                <template v-else-if="record.lockStatus === 'DEMOTION_IN_PROGRESS'">
                  <span class="badge-gold" style="font-size:11px">降级进行中</span>
                </template>
                <template v-else-if="record.lockStatus === 'DEMOTION_HOLD'">
                  <span class="badge-red" style="font-size:11px">DEMOTION_HOLD</span>
                </template>
                <template v-else-if="record.lockStatus === 'DEMOTION_LOCKED'">
                  <span class="badge-purple" style="font-size:11px">LOCKED(18月上限)</span>
                </template>
              </td>
              <td>
                <span v-if="!record.eligible" :title="record.ineligibleReason" class="badge-gray">暂不符合</span>
                <span v-else class="badge-green">可晋升</span>
              </td>
              <td>
                <div style="display:flex;gap:8px">
                  <a @click.stop="viewSopProgress(record)" style="color:#1677ff;cursor:pointer;font-size:12px">流转进度</a>
                  <a @click.stop="viewHistory(record)" style="color:#722ed1;cursor:pointer;font-size:12px">历史</a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- 分页 -->
      <div class="pagination">
        <span class="page-info">共 {{ filteredData.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button v-for="p in totalPages" :key="p" :class="{ active: currentPage === p }" @click="currentPage = p">{{ p }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
      </div>
    </div>

    <!-- 晋升申请弹窗 -->
    <div v-if="promoteVisible" class="modal-overlay" @click.self="promoteVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          <span>发起晋升申请（四条铁律校验）</span>
          <button class="btn btn-sm" @click="promoteVisible = false">&times;</button>
        </div>
        <div class="alert alert-warning" style="margin-bottom:12px">
          <strong>晋升铁律（任一不满足系统拒绝）</strong>
          <div style="font-size:12px;margin-top:4px">1. 先升等再升级（非X-3档不可跨级，P3->P4豁免） 2. 禁止连跳（一次只动1个单位） 3. 虚职检查（晋升必须薪酬同步） 4. grade_transition_lock=IDLE（锁非空返回409 TRANSITION_CONFLICT）</div>
        </div>

        <template v-if="promoteTarget">
          <div class="descriptions" style="margin-bottom:12px;grid-template-columns:1fr 1fr">
            <div class="desc-item">
              <div class="desc-label">员工</div>
              <div class="desc-value">{{ promoteTarget.name }}（{{ promoteTarget.empNo }}）</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">当前职级</div>
              <div class="desc-value">
                <span class="level-tag" :class="levelClass(promoteTarget.track, promoteTarget.level, promoteTarget.tier)">
                  {{ promoteTarget.track }}{{ promoteTarget.level }}-{{ promoteTarget.tier }}
                </span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">近3期绩效</div>
              <div class="desc-value">
                <span v-for="(g, i) in promoteTarget.perfHistory" :key="i" :class="'badge-' + perfBadge[g]" style="margin-right:4px">{{ g }}</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">流转锁</div>
              <div class="desc-value">
                <span :class="promoteTarget.lockStatus === 'IDLE' ? 'badge-green' : 'badge-red'">{{ promoteTarget.lockStatus }}</span>
              </div>
            </div>
          </div>

          <!-- 四条铁律校验结果 -->
          <div class="card" style="margin-bottom:12px">
            <div class="card-title">铁律自动校验</div>
            <div v-for="item in promoteChecks" :key="item.label" style="display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
              <span v-if="item.pass" style="color:#52c41a;font-size:16px;flex-shrink:0">&#10004;</span>
              <span v-else style="color:#ff4d4f;font-size:16px;flex-shrink:0">&#10008;</span>
              <div>
                <div style="font-weight:600;font-size:13px">{{ item.label }}</div>
                <div style="font-size:12px;color:var(--text2)">{{ item.desc }}</div>
              </div>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px">
            <label>目标职级</label>
            <select v-model="promoteForm.targetLevel" style="width:160px">
              <option v-for="l in promoteOptions" :key="l" :value="l">{{ l }}</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>申请说明</label>
            <textarea v-model="promoteForm.reason" rows="3" placeholder="说明晋升依据（AI效能证明、重大贡献等）"></textarea>
          </div>
          <div v-if="nominationPct > 15" class="form-group" style="margin-bottom:12px">
            <label>提名比例说明</label>
            <textarea v-model="promoteForm.nominationReason" rows="2"
              :placeholder="nominationPct > 20 ? '比例已超20%，须专项说明（将路由专项审批）' : '比例15-20%，须书面说明'"></textarea>
            <div style="font-size:12px;color:#ff4d4f;margin-top:4px">
              当前提名率 {{ nominationPct }}%，{{ nominationPct > 20 ? '超20% — 专项审批路由' : '15-20% — 书面说明要求' }}
            </div>
          </div>
        </template>

        <div class="modal-footer">
          <button class="btn" @click="promoteVisible = false">取消</button>
          <button class="btn btn-primary" @click="submitPromote" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交申请' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 降级申请弹窗 -->
    <div v-if="demoteVisible" class="modal-overlay" @click.self="demoteVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          <span>发起降级申请（举证材料必填）</span>
          <button class="btn btn-sm" @click="demoteVisible = false">&times;</button>
        </div>
        <div class="alert alert-error" style="margin-bottom:12px">
          <strong>降级发起铁律</strong>
          <div style="font-size:12px;margin-top:4px">1. 必须提供书面举证（DEMOTION_REQUIRES_CAUSE） 2. 单次最大降1级 3. 员工同意书不可代替举证 4. 公示>=3工作日（DEMOTION_PUBLICATION_PENDING期间不可调薪）</div>
        </div>

        <template v-if="demoteTarget">
          <div class="form-group" style="margin-bottom:12px">
            <label>降级原因</label>
            <div style="display:flex;flex-direction:column;gap:6px">
              <label v-for="opt in demotionCauseOptions" :key="opt.value" style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--text3);margin:0">
                <input type="radio" v-model="demoteForm.cause" :value="opt.value" /> {{ opt.label }}
              </label>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>书面举证 <span class="text-red">*必填</span></label>
            <textarea v-model="demoteForm.evidence" rows="4"
              placeholder="详述触发降级的事实依据，须附具体绩效周期和评分记录"></textarea>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>目标职级</label>
            <select v-model="demoteForm.targetLevel" style="width:160px">
              <option v-for="l in demoteOptions" :key="l" :value="l">{{ l }}</option>
            </select>
            <div style="font-size:12px;color:#ff4d4f;margin-top:4px">最大降1级（JUMP_PROHIBITED）</div>
          </div>
        </template>

        <div class="modal-footer">
          <button class="btn" @click="demoteVisible = false">取消</button>
          <button class="btn btn-red" @click="submitDemote" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交降级举证' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 10工作日SOP进度侧栏 -->
    <div v-if="sopVisible" class="modal-overlay" @click.self="sopVisible = false">
      <div class="drawer-panel">
        <div class="modal-title">
          <span>流转进度 — {{ sopTarget?.name }}</span>
          <button class="btn btn-sm" @click="sopVisible = false">&times;</button>
        </div>
        <template v-if="sopTarget">
          <div :class="sopTarget.lockStatus === 'DEMOTION_HOLD' ? 'alert alert-error' : 'alert alert-info'" style="margin-bottom:16px">
            {{ lockStatusDesc[sopTarget.lockStatus] }}
          </div>

          <div class="steps" style="flex-direction:column;gap:0">
            <div v-for="(s, i) in sopSteps" :key="i" class="step"
              :class="{ done: i < (sopTarget?.sopStep ?? 0), active: i === (sopTarget?.sopStep ?? 0), error: s.errorCondition }">
              <span class="step-number">{{ i + 1 }}</span>
              <div>
                <div style="font-weight:600;font-size:12px">{{ s.title }}</div>
                <div style="font-size:11px;color:var(--text2)">{{ s.getDesc(sopTarget!) }}</div>
              </div>
            </div>
          </div>

          <div style="border-top:1px solid var(--border);margin:16px 0"></div>
          <div class="descriptions" style="grid-template-columns:1fr">
            <div class="desc-item">
              <div class="desc-label">grade_transition_lock</div>
              <div class="desc-value">
                <span :class="sopTarget.lockStatus === 'IDLE' ? 'badge-green' : 'badge-red'">{{ sopTarget.lockStatus }}</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">公示剩余</div>
              <div class="desc-value">
                <span v-if="sopTarget.inPublication" style="color:#faad14">{{ sopTarget.publicationRemain }}</span>
                <span v-else style="color:#ccc">—</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">18月降级次数</div>
              <div class="desc-value">{{ sopTarget.demotionCount18m ?? 0 }} / 2 次</div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 职级历史侧栏 -->
    <div v-if="historyVisible" class="modal-overlay" @click.self="historyVisible = false">
      <div class="drawer-panel">
        <div class="modal-title">
          <span>职级变更历史 — {{ historyTarget }}</span>
          <button class="btn btn-sm" @click="historyVisible = false">&times;</button>
        </div>
        <div class="timeline">
          <div v-for="h in historyList" :key="h.date" class="timeline-item">
            <div class="timeline-dot" :style="{ background: h.color }"></div>
            <div class="timeline-content">
              <div style="font-weight:600">{{ h.from }} -> {{ h.to }}
                <span :class="'badge-' + h.typeBadge" style="margin-left:6px">{{ h.typeLabel }}</span>
              </div>
              <div style="font-size:12px;color:#666;margin-top:2px">{{ h.date }} · {{ h.operator }}</div>
              <div v-if="h.reason" style="font-size:12px;color:#999">{{ h.reason }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent])

type LockStatus = 'IDLE' | 'PROMOTION_IN_PROGRESS' | 'DEMOTION_IN_PROGRESS' | 'DEMOTION_HOLD' | 'DEMOTION_LOCKED'
interface GradeRow {
  id: number; empNo: string; name: string; dept: string
  track: 'P' | 'M'; level: number; tier: 1 | 2 | 3
  levelDuration: string; perfHistory: string[]
  lockStatus: LockStatus; eligible: boolean; ineligibleReason?: string
  sopStep: number; gmName: string; createdAt: string
  inPublication?: boolean; publicationRemain?: string
  demotionCount18m?: number
}

const currentCycle = ref('2026Q1')
const trackFilter = ref('')
const lockFilter = ref('')
const submitting = ref(false)
const selectedRow = ref<GradeRow | null>(null)
const currentPage = ref(1)
const pageSize = 10

const gradeData = ref<GradeRow[]>([
  { id: 1, empNo: 'L001', name: '星火', dept: '技术中心', track: 'P', level: 6, tier: 2, levelDuration: '18个月', perfHistory: ['S', 'A', 'S'], lockStatus: 'IDLE', eligible: true, sopStep: 0, gmName: '—', createdAt: '—' },
  { id: 2, empNo: 'L002', name: '飞羽', dept: '技术中心', track: 'P', level: 5, tier: 3, levelDuration: '12个月', perfHistory: ['A', 'B', 'A'], lockStatus: 'PROMOTION_IN_PROGRESS', eligible: false, ineligibleReason: '晋升进行中（TRANSITION_CONFLICT）', sopStep: 2, gmName: '暮光', createdAt: '2026-04-02', inPublication: false },
  { id: 3, empNo: 'L003', name: '晨曦', dept: '产品中心', track: 'P', level: 4, tier: 1, levelDuration: '6个月', perfHistory: ['B', 'A', 'B'], lockStatus: 'IDLE', eligible: false, ineligibleReason: '在职时长不足（6个月）', sopStep: 0, gmName: '—', createdAt: '—' },
  { id: 4, empNo: 'L004', name: '朝霞', dept: '运营部',   track: 'M', level: 2, tier: 3, levelDuration: '24个月', perfHistory: ['S', 'S', 'A'], lockStatus: 'IDLE', eligible: true, sopStep: 0, gmName: '—', createdAt: '—' },
  { id: 5, empNo: 'L005', name: '暮光', dept: '大综合部', track: 'P', level: 7, tier: 1, levelDuration: '10个月', perfHistory: ['S', 'A', 'S'], lockStatus: 'IDLE', eligible: false, ineligibleReason: '目标P8需24月在级，当前仅10个月', sopStep: 0, gmName: '—', createdAt: '—' },
  { id: 6, empNo: 'L006', name: '浮云', dept: '技术中心', track: 'P', level: 3, tier: 2, levelDuration: '8个月', perfHistory: ['B', 'B', 'B'], lockStatus: 'DEMOTION_IN_PROGRESS', eligible: false, ineligibleReason: '降级工单进行中', sopStep: 3, gmName: '星火', createdAt: '2026-04-05', inPublication: true, publicationRemain: '2工作日', demotionCount18m: 1 },
  { id: 7, empNo: 'L007', name: '织梦', dept: '财务部',   track: 'P', level: 4, tier: 2, levelDuration: '14个月', perfHistory: ['C', 'C', 'D'], lockStatus: 'DEMOTION_HOLD', eligible: false, ineligibleReason: '分差告警挂起', sopStep: 2, gmName: '晨曦', createdAt: '2026-03-20', demotionCount18m: 0 },
  { id: 8, empNo: 'L008', name: '清风', dept: '技术中心', track: 'P', level: 5, tier: 1, levelDuration: '20个月', perfHistory: ['A', 'S', 'A'], lockStatus: 'IDLE', eligible: true, sopStep: 0, gmName: '—', createdAt: '—' },
  { id: 9, empNo: 'L009', name: '碧落', dept: '产品中心', track: 'M', level: 1, tier: 3, levelDuration: '36个月', perfHistory: ['D', 'C', 'D'], lockStatus: 'DEMOTION_LOCKED', eligible: false, ineligibleReason: 'DEMOTION_LOCKED（18月内已降级2次）', sopStep: 0, gmName: '—', createdAt: '—', demotionCount18m: 2 },
])

const filteredData = computed(() => {
  return gradeData.value.filter(r => {
    if (trackFilter.value && r.track !== trackFilter.value) return false
    if (lockFilter.value && r.lockStatus !== lockFilter.value) return false
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredData.value.length / pageSize)))
const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredData.value.slice(start, start + pageSize)
})

const demotionHoldCount = computed(() => gradeData.value.filter(r => r.lockStatus === 'DEMOTION_HOLD').length)
const conflictOfInterestCount = computed(() => 0)
const demotionLockedCount = computed(() => gradeData.value.filter(r => r.lockStatus === 'DEMOTION_LOCKED').length)
const nominationPct = computed(() => {
  const promoting = gradeData.value.filter(r => r.lockStatus === 'PROMOTION_IN_PROGRESS').length
  return gradeData.value.length > 0 ? Math.round(promoting / gradeData.value.length * 100) : 0
})
const stats = computed(() => ({
  promotionInProgress: gradeData.value.filter(r => r.lockStatus === 'PROMOTION_IN_PROGRESS').length,
  demotionInProgress: gradeData.value.filter(r => r.lockStatus === 'DEMOTION_IN_PROGRESS').length,
}))

const perfBadge: Record<string, string> = { S: 'green', A: 'blue', B: 'gold', C: 'gold', D: 'red' }
const lockStatusDesc: Record<string, string> = {
  IDLE: '无活跃流转工单，可发起晋升或降级申请',
  PROMOTION_IN_PROGRESS: '晋升工单进行中（grade_transition_lock=PROMOTION_IN_PROGRESS），不可并发发起其他流转',
  DEMOTION_IN_PROGRESS: '降级工单进行中，公示期内薪资调降被拦截（DEMOTION_PUBLICATION_PENDING）',
  DEMOTION_HOLD: '分差告警（>=60分）已触发，降级工单追加DEMOTION_HOLD，不可人工解锁',
  DEMOTION_LOCKED: '18月内累计降级达2次上限，冻结6月（DEMOTION_LOCKED），需Y-L5A1+L6双签解锁',
}

function levelClass(track: string, level: number, _tier: number) {
  const t = track.toLowerCase()
  if (t === 'p') {
    if (level <= 3) return 'level-pre'
    if (level <= 6) return 'level-core'
    return 'level-expert'
  }
  if (level <= 3) return 'level-m-low'
  if (level <= 5) return 'level-m-mid'
  return 'level-m-high'
}

const sopSteps = [
  { title: 'Day 1 · 申请发起', getDesc: (t: GradeRow) => `发起人：${t.gmName} · ${t.createdAt}`, errorCondition: false },
  { title: 'Day 2-3 · 材料预审', getDesc: (t: GradeRow) => t.sopStep >= 1 ? '预审通过' : '待预审', errorCondition: false },
  { title: 'Day 4-5 · 答辩评审', getDesc: (t: GradeRow) => t.sopStep >= 2 ? '评审通过' : '待答辩', errorCondition: false },
  { title: 'Day 6-7 · 公示期（>=3工作日）', getDesc: (t: GradeRow) => t.sopStep >= 3 ? '公示中/已结束' : '待公示', errorCondition: false },
  { title: 'Day 8-10 · 薪酬联动归档', getDesc: (t: GradeRow) => t.sopStep >= 4 ? '已归档' : '待执行', errorCondition: false },
]

const demotionCauseOptions = [
  { value: 'CONTINUOUS_CD_2', label: '近2次C/D -> 降等' },
  { value: 'CONTINUOUS_CD_3', label: '近3次C/D -> 降级' },
  { value: 'PIP_FAILED', label: 'PIP失败' },
  { value: 'MAJOR_VIOLATION', label: '重大违规' },
]

// ── 晋升 ────────────────────────────────────────────────────────────────────
const promoteVisible = ref(false)
const promoteTarget = ref<GradeRow | null>(null)
const promoteForm = reactive({ targetLevel: '', reason: '', nominationReason: '' })
const promoteOptions = computed(() => {
  if (!promoteTarget.value) return []
  const { track, level, tier } = promoteTarget.value
  const opts: string[] = []
  if (tier < 3) opts.push(`${track}${level}-${tier + 1}`)
  if (tier === 3 || (track === 'P' && level === 3)) {
    if (level < (track === 'P' ? 9 : 7)) opts.push(`${track}${level + 1}-1`)
  }
  return opts
})

const promoteChecks = computed(() => {
  if (!promoteTarget.value) return []
  const { lockStatus, tier, level, track, perfHistory } = promoteTarget.value
  const targetIsGrade = promoteForm.targetLevel.includes('-') && parseInt(promoteForm.targetLevel.split('-')[0].slice(1)) > level
  const isP3toP4 = track === 'P' && level === 3 && targetIsGrade
  return [
    {
      label: 'grade_transition_lock = IDLE',
      desc: lockStatus === 'IDLE' ? 'OK 无活跃流转' : `当前锁状态：${lockStatus}（409 TRANSITION_CONFLICT）`,
      pass: lockStatus === 'IDLE',
    },
    {
      label: '先升等再升级',
      desc: isP3toP4 ? 'OK P3->P4骨干入口豁免通道（仅豁免先升等）' : tier === 3 || !targetIsGrade ? 'OK 已达X-3或仅升等' : `当前${tier}档未达3档，不可跨级（JUMP_PROHIBITED）`,
      pass: isP3toP4 || tier === 3 || !targetIsGrade,
    },
    {
      label: '禁止连跳',
      desc: 'OK 一次只动1个单位',
      pass: true,
    },
    {
      label: '绩效门槛',
      desc: perfHistory.includes('D') ? '近3期含D级，不满足绩效门槛' : perfHistory.filter(g => g === 'B' || g === 'C' || g === 'D').length > 2 ? '绩效不达标' : `OK 近3期：${perfHistory.join('/')}`,
      pass: !perfHistory.includes('D') && perfHistory.filter(g => g === 'B' || g === 'C' || g === 'D').length <= 1,
    },
  ]
})

function openPromote() {
  if (!selectedRow.value) return
  promoteTarget.value = selectedRow.value
  promoteForm.targetLevel = ''
  promoteForm.reason = ''
  promoteVisible.value = true
}

function submitPromote() {
  if (!promoteTarget.value) return
  const failedChecks = promoteChecks.value.filter(c => !c.pass)
  if (failedChecks.length > 0) {
    toast.error('晋升铁律校验未通过：' + failedChecks.map(c => c.label).join('、'))
    return
  }
  if (!promoteForm.targetLevel) { toast.error('请选择目标职级'); return }
  submitting.value = true
  setTimeout(() => {
    promoteTarget.value!.lockStatus = 'PROMOTION_IN_PROGRESS'
    promoteTarget.value!.sopStep = 1
    promoteTarget.value!.eligible = false
    submitting.value = false
    promoteVisible.value = false
    toast.success('晋升申请已提交，10工作日SOP已启动（Day1->Day2-3预审）')
  }, 600)
}

// ── 降级 ────────────────────────────────────────────────────────────────────
const demoteVisible = ref(false)
const demoteTarget = ref<GradeRow | null>(null)
const demoteForm = reactive({ cause: '', evidence: '', targetLevel: '' })
const demoteOptions = computed(() => {
  if (!demoteTarget.value) return []
  const { track, level } = demoteTarget.value
  return level > 1 ? [`${track}${level - 1}-3`] : []
})

function openDemote() {
  if (!selectedRow.value) return
  const r = selectedRow.value
  if (r.lockStatus === 'DEMOTION_LOCKED') {
    toast.error(`该员工18月内已降级2次，冻结期内不可发起（423 DEMOTION_LOCKED）`)
    return
  }
  demoteTarget.value = r
  demoteForm.cause = ''
  demoteForm.evidence = ''
  demoteVisible.value = true
}

function submitDemote() {
  if (!demoteForm.evidence.trim()) { toast.error('书面举证为必填（DEMOTION_REQUIRES_CAUSE）'); return }
  submitting.value = true
  setTimeout(() => {
    demoteTarget.value!.lockStatus = 'DEMOTION_IN_PROGRESS'
    demoteTarget.value!.sopStep = 1
    submitting.value = false
    demoteVisible.value = false
    toast.success('降级举证已提交，将进入3工作日公示期（公示期间薪资调降被拦截）')
  }, 600)
}

// ── 进度 & 历史 ───────────────────────────────────────────────────────────────
const sopVisible = ref(false)
const sopTarget = ref<GradeRow | null>(null)
function viewSopProgress(record: GradeRow) { sopTarget.value = record; sopVisible.value = true }

const historyVisible = ref(false)
const historyTarget = ref('')
const historyList = ref<any[]>([])
function viewHistory(record: GradeRow) {
  historyTarget.value = `${record.name}（${record.empNo}）`
  historyList.value = [
    { date: '2026-01-15', from: `${record.track}${record.level - 1}-3`, to: `${record.track}${record.level}-1`, typeLabel: '晋级', typeBadge: 'green', color: '#52c41a', operator: 'HRBP·清风', reason: '年度绩效S+S，满足四条铁律校验' },
    { date: '2024-07-01', from: `${record.track}${record.level - 1}-2`, to: `${record.track}${record.level - 1}-3`, typeLabel: '升等', typeBadge: 'blue', color: '#1677ff', operator: 'HRBP·碧落', reason: '半年度绩效考核，升等至X-3档' },
    { date: '2023-03-15', from: '—', to: `${record.track}${record.level - 1}-1`, typeLabel: '入职定级', typeBadge: 'gray', color: '#999', operator: 'HR', reason: '入职初始定级' },
  ]
  historyVisible.value = true
}

function fetchData() {}

const barOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['P序列（骨干P4-P6）', 'P序列（专家P7-P9）', 'M序列'] },
  grid: { left: 40, right: 20, top: 36, bottom: 30 },
  xAxis: { type: 'category', data: ['P1-3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'M1-3', 'M4-7'] },
  yAxis: { type: 'value', name: '人数' },
  series: [
    { name: 'P序列（骨干P4-P6）', type: 'bar', data: [45, 38, 28, 20, 0, 0, 0, 0, 0], itemStyle: { color: '#1677ff' } },
    { name: 'P序列（专家P7-P9）', type: 'bar', data: [0, 0, 0, 0, 10, 4, 1, 0, 0], itemStyle: { color: '#722ed1' } },
    { name: 'M序列', type: 'bar', data: [0, 0, 0, 0, 0, 0, 0, 22, 8], itemStyle: { color: '#eb2f96' } },
  ],
})

const lineOption = ref({
  tooltip: { trigger: 'axis' },
  legend: { data: ['晋级', '升等', '降等/降级'] },
  grid: { left: 40, right: 20, top: 36, bottom: 30 },
  xAxis: { type: 'category', data: ['2025Q1', '2025Q2', '2025Q3', '2025Q4'] },
  yAxis: { type: 'value', name: '人次' },
  series: [
    { name: '晋级', type: 'line', data: [12, 8, 15, 10], smooth: true, itemStyle: { color: '#52c41a' } },
    { name: '升等', type: 'line', data: [25, 18, 30, 22], smooth: true, itemStyle: { color: '#1677ff' } },
    { name: '降等/降级', type: 'line', data: [3, 5, 2, 4], smooth: true, itemStyle: { color: '#ff4d4f' } },
  ],
})

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }

.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-info { background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-border); }
.alert-warning { background: var(--gold-light); color: var(--gold2); border: 1px solid var(--gold-border); }
.alert-error { background: var(--red-light); color: var(--red); border: 1px solid var(--red-border); }

.level-tag {
  display: inline-block; padding: 2px 10px; border-radius: 4px;
  font-weight: 700; font-size: 12px; font-family: monospace;
}
.level-tag.level-pre    { background: #f0f5ff; color: #2f54eb; }
.level-tag.level-core   { background: #e6f4ff; color: #1677ff; }
.level-tag.level-expert { background: #f9f0ff; color: #722ed1; }
.level-tag.level-m-low  { background: #fff0f6; color: #eb2f96; }
.level-tag.level-m-mid  { background: #fff2e8; color: #d4380d; }
.level-tag.level-m-high { background: #f6ffed; color: #389e0d; }

.row-selected td { background: var(--primary-light); }

.drawer-panel {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: 480px;
  max-width: 90vw;
  background: var(--bg2);
  box-shadow: var(--shadow-lg);
  padding: 24px;
  overflow-y: auto;
  animation: slideIn 0.3s ease;
  z-index: 1001;
}

.timeline { padding-left: 20px; }
.timeline-item {
  position: relative;
  padding: 0 0 20px 20px;
  border-left: 2px solid var(--border);
}
.timeline-item:last-child { border-left-color: transparent; }
.timeline-dot {
  position: absolute;
  left: -7px;
  top: 4px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--border);
}
.timeline-content { padding-bottom: 4px; }

.step.error .step-number { background: var(--red); color: #fff; }
</style>
