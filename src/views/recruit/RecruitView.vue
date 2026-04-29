<template>
  <div class="page-container">
    <!-- 超编告警 -->
    <div v-if="hcOverfull" class="alert alert-error" style="margin-bottom:12px">
      <strong>HC超编红线告警</strong>
      <div style="margin-top:4px;font-size:12px">
        当前实体HC占用已超过100%配额，新HC申请已被系统冻结（L6_EXCLUSIVE_OPERATION）。请联系L6裁定并进行人员结构调整。
      </div>
    </div>
    <div v-else-if="hcWarning" class="alert alert-warning" style="margin-bottom:12px">
      <strong>HC占用预警</strong>
      <div style="margin-top:4px;font-size:12px">
        当前实体HC占用已达90%，已推送告警至HRBP和Y-L5A1。建议提前发起HC配额申请。
      </div>
    </div>

    <!-- 72h工号绑定告警 -->
    <div v-if="eidPendingCount > 0" class="alert alert-warning" style="margin-bottom:12px">
      <strong>{{ eidPendingCount }} 个空工号HC待绑定（入职后72h截止）</strong>
      <div style="margin-top:4px;font-size:12px">
        空工号HC仅适用外部候选人，入职后72小时内必须完成工号绑定。逾期系统将锁定HC记录并推送告警至HRBP主管。
      </div>
    </div>

    <!-- 搜索 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
        <div class="form-group" style="min-width:120px">
          <label>序列</label>
          <select v-model="seqFilter" style="width:120px">
            <option value="">全部</option>
            <option value="Y">Y 编制序列</option>
            <option value="J">J 敏捷阵地</option>
          </select>
        </div>
        <div class="form-group" style="min-width:150px">
          <label>HC状态</label>
          <select v-model="statusFilter" style="width:150px">
            <option value="">全部状态</option>
            <option value="AVAILABLE">HC_AVAILABLE（空缺）</option>
            <option value="TRACKING">HC_TRACKING（追踪中）</option>
            <option value="OFFER_LOCKED">HC_OFFER_LOCKED（Offer锁定）</option>
            <option value="OCCUPIED">HC_OCCUPIED（已占编）</option>
            <option value="RELEASING">HC_RELEASING（释放中）</option>
          </select>
        </div>
        <div class="form-group" style="min-width:140px">
          <label>岗位/工号</label>
          <input v-model="keyword" placeholder="岗位或工号" style="width:140px" @keyup.enter="fetchList" />
        </div>
        <div style="display:flex;gap:8px;padding-bottom:0">
          <button class="btn btn-primary btn-sm" @click="fetchList">查询</button>
          <button class="btn btn-sm" @click="showCreate = true">+ 发起HC申请</button>
        </div>
      </div>
    </div>

    <!-- 汇总卡 -->
    <div class="kpi-row" style="grid-template-columns: repeat(5, 1fr); margin-bottom:12px">
      <div class="kpi" style="cursor:pointer" @click="statusFilter = 'AVAILABLE'">
        <div class="kpi-val" style="color:#52c41a">{{ stats.available }}</div>
        <div class="kpi-label">HC_AVAILABLE（空缺）</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="statusFilter = 'TRACKING'">
        <div class="kpi-val" style="color:#1677ff">{{ stats.tracking }}</div>
        <div class="kpi-label">HC_TRACKING（追踪中）</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="statusFilter = 'OFFER_LOCKED'">
        <div class="kpi-val" style="color:#722ed1">{{ stats.offerLocked }}</div>
        <div class="kpi-label">HC_OFFER_LOCKED（Offer锁定）</div>
      </div>
      <div class="kpi" style="cursor:pointer" @click="statusFilter = 'OCCUPIED'">
        <div class="kpi-val" style="color:#ff4d4f">{{ stats.occupied }}</div>
        <div class="kpi-label">HC_OCCUPIED（已占编）</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" :style="{ color: stats.usagePct >= 100 ? '#ff4d4f' : stats.usagePct >= 90 ? '#faad14' : '#52c41a' }">
          {{ stats.usagePct }}%
        </div>
        <div class="kpi-label">配额使用率</div>
      </div>
    </div>

    <!-- HC招聘列表 -->
    <div class="card">
      <div class="card-title">HC招聘流水线（H1 · 状态机）</div>
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:130px">岗位</th>
            <th style="width:80px">序列</th>
            <th style="width:110px">部门</th>
            <th style="width:160px">HC状态</th>
            <th style="width:130px">工号绑定</th>
            <th>审批进度</th>
            <th style="width:130px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in filteredList" :key="record.id">
            <td>{{ record.position }}</td>
            <td>
              <span :class="'badge-' + seqBadge[record.seq]" style="font-weight:600">{{ record.seq }}</span>
            </td>
            <td>{{ record.dept }}</td>
            <td>
              <span :class="statusDotClass[record.hcStatus]" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px"></span>
              <span :class="'badge-' + hcStatusBadge[record.hcStatus]">{{ record.hcStatus }}</span>
            </td>
            <td>
              <span v-if="record.empNo" style="font-family:monospace">{{ record.empNo }}</span>
              <span v-else-if="record.hcStatus === 'OCCUPIED'" class="badge-gold">72h内绑定工号</span>
              <span v-else style="color:#ccc">--</span>
            </td>
            <td>
              <div class="steps" style="margin-bottom:0">
                <div v-for="(label, idx) in ['发起','L5审批','HC核销','入职']" :key="idx"
                  class="step"
                  :class="record.approvalStep > idx ? 'done' : record.approvalStep === idx ? 'active' : ''">
                  <span class="step-number">{{ idx + 1 }}</span> {{ label }}
                </div>
              </div>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="viewDetail(record)" style="color:#1677ff;cursor:pointer">详情</a>
                <template v-if="record.hcStatus === 'TRACKING'">
                  <span style="color:#999">|</span>
                  <a @click="advanceToOffer(record)" style="color:#722ed1;cursor:pointer">发Offer</a>
                </template>
                <template v-else-if="record.hcStatus === 'OFFER_LOCKED'">
                  <span style="color:#999">|</span>
                  <a @click="confirmOnboard(record)" style="color:#52c41a;cursor:pointer">确认入职</a>
                </template>
                <template v-else-if="record.hcStatus === 'AVAILABLE'">
                  <span style="color:#999">|</span>
                  <a @click="startTracking(record)" style="color:#1677ff;cursor:pointer">开始追踪</a>
                </template>
                <span v-else style="color:#ccc">--</span>
              </div>
            </td>
          </tr>
          <tr v-if="filteredList.length === 0">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建HC申请弹窗 -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="max-width:560px">
        <div class="modal-title">
          发起HC申请（H1）
          <button class="btn btn-sm btn-ghost" @click="showCreate = false">X</button>
        </div>
        <div class="alert alert-info" style="margin-bottom:12px">
          <div style="font-size:12px">HC申请将触发：GM -> HRBP -> Y-L5A1/J-L5A1 审批链。超编申请须L6裁定。空工号HC仅限外部招募，入职后72h内须绑定工号。</div>
        </div>
        <form @submit.prevent="submitCreate">
          <div class="form-group" style="margin-bottom:12px">
            <label>招聘岗位 <span style="color:var(--red)">*</span></label>
            <input v-model="createForm.position" placeholder="岗位名称" />
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>序列 <span style="color:var(--red)">*</span></label>
            <select v-model="createForm.seq">
              <option value="" disabled>选择序列</option>
              <option value="Y">Y 编制序列</option>
              <option value="J">J 敏捷阵地</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>目标职级</label>
            <select v-model="createForm.targetLevel">
              <option value="" disabled>目标职级层级</option>
              <option v-for="l in ['L2','L3','L4','L5']" :key="l" :value="l">{{ l }}</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>工号类型</label>
            <div style="display:flex;gap:16px;margin-top:4px">
              <label style="display:flex;align-items:center;gap:4px;font-size:13px;color:var(--text3)">
                <input type="radio" v-model="createForm.eidType" value="existing" /> 现有工号（调动/复职）
              </label>
              <label style="display:flex;align-items:center;gap:4px;font-size:13px;color:var(--text3)">
                <input type="radio" v-model="createForm.eidType" value="new" /> 空工号（外部招募）
              </label>
            </div>
          </div>
          <div v-if="createForm.eidType === 'existing'" class="form-group" style="margin-bottom:12px">
            <label>指定工号</label>
            <input v-model="createForm.eid" placeholder="已存在工号，系统将校验唯一性" />
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>招聘理由 <span style="color:var(--red)">*</span></label>
            <textarea v-model="createForm.reason" rows="3" placeholder="说明招聘必要性（影响审批通过率）"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" @click="showCreate = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="creating">
              {{ creating ? '提交中...' : '提交审批' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 详情侧面板 -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="detail-drawer">
        <div class="modal-title">
          HC详情：{{ detailRecord?.position }}
          <button class="btn btn-sm btn-ghost" @click="showDetail = false">X</button>
        </div>
        <template v-if="detailRecord">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item">
              <div class="desc-label">岗位</div>
              <div class="desc-value">{{ detailRecord.position }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">序列</div>
              <div class="desc-value">
                <span :class="'badge-' + seqBadge[detailRecord.seq]">{{ detailRecord.seq }}</span>
              </div>
            </div>
            <div class="desc-item" style="grid-column: span 2">
              <div class="desc-label">HC状态</div>
              <div class="desc-value">
                <span :class="'badge-' + hcStatusBadge[detailRecord.hcStatus]">{{ detailRecord.hcStatus }}</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">工号</div>
              <div class="desc-value">
                <span v-if="detailRecord.empNo" style="font-family:monospace;font-weight:600">{{ detailRecord.empNo }}</span>
                <span v-else class="badge-gold">待绑定（72h内）</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">部门</div>
              <div class="desc-value">{{ detailRecord.dept }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">发起人</div>
              <div class="desc-value">{{ detailRecord.gmName }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">发起日期</div>
              <div class="desc-value">{{ detailRecord.createdAt }}</div>
            </div>
          </div>

          <!-- HC状态机说明 -->
          <div class="card" style="margin-bottom:16px">
            <div class="card-title" style="font-size:13px">HC状态机流转</div>
            <div class="steps" style="flex-direction:column;gap:4px">
              <div v-for="(item, idx) in hcStateLabels" :key="idx"
                class="step"
                :class="hcStateStep(detailRecord.hcStatus) > idx ? 'done' : hcStateStep(detailRecord.hcStatus) === idx ? 'active' : ''">
                <span class="step-number">{{ idx + 1 }}</span>
                <div>
                  <div style="font-weight:500">{{ item.title }}</div>
                  <div style="font-size:11px;color:var(--text2)">{{ item.desc }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="steps">
            <div class="step" :class="detailRecord.approvalStep >= 0 ? (detailRecord.approvalStep > 0 ? 'done' : 'active') : ''">
              <span class="step-number">1</span>
              <div>
                <div>发起申请</div>
                <div style="font-size:11px;color:var(--text2)">{{ detailRecord.createdAt }}</div>
              </div>
            </div>
            <div class="step" :class="detailRecord.approvalStep >= 1 ? (detailRecord.approvalStep > 1 ? 'done' : 'active') : ''">
              <span class="step-number">2</span>
              <div>
                <div>L5A1审批</div>
                <div style="font-size:11px;color:var(--text2)">{{ detailRecord.approvalStep >= 1 ? '已通过' : '待审批' }}</div>
              </div>
            </div>
            <div class="step" :class="detailRecord.approvalStep >= 2 ? (detailRecord.approvalStep > 2 ? 'done' : 'active') : ''">
              <span class="step-number">3</span>
              <div>
                <div>HC核销</div>
                <div style="font-size:11px;color:var(--text2)">{{ detailRecord.approvalStep >= 2 ? '已核销' : '待核销' }}</div>
              </div>
            </div>
            <div class="step" :class="detailRecord.approvalStep >= 3 ? 'done' : ''">
              <span class="step-number">4</span>
              <div>
                <div>候选人入职</div>
                <div style="font-size:11px;color:var(--text2)">{{ detailRecord.approvalStep >= 3 ? '已入职' : '待入职' }}</div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listRecruitPositions } from '@/api/recruit'

const seqFilter = ref('')
const statusFilter = ref('')
const keyword = ref('')
const showCreate = ref(false)
const showDetail = ref(false)
const detailRecord = ref<any>(null)
const loading = ref(false)
const creating = ref(false)

const hcOverfull = ref(false)
const hcWarning = ref(false)
const eidPendingCount = ref(1)

const seqBadge: Record<string, string> = { Y: 'gold', J: 'green' }
const hcStatusBadge: Record<string, string> = {
  AVAILABLE: 'green', TRACKING: 'blue', OFFER_LOCKED: 'purple',
  OCCUPIED: 'red', RELEASING: 'gold',
}
const statusDotClass: Record<string, string> = {
  AVAILABLE: 'dot-green', TRACKING: 'dot-blue', OFFER_LOCKED: 'dot-gold',
  OCCUPIED: 'dot-red', RELEASING: 'dot-gold',
}

const hcStateLabels = [
  { title: 'HC_AVAILABLE', desc: '空缺状态，可接单招聘' },
  { title: 'HC_TRACKING', desc: '招聘组接单，追踪候选人' },
  { title: 'HC_OFFER_LOCKED', desc: 'Offer通过，HC锁定中' },
  { title: 'HC_OCCUPIED', desc: '入职确认，HC已占编' },
]

function hcStateStep(status: string): number {
  const order = ['AVAILABLE', 'TRACKING', 'OFFER_LOCKED', 'OCCUPIED']
  return Math.max(0, order.indexOf(status))
}

const stats = reactive({ available: 0, tracking: 0, offerLocked: 0, occupied: 0, usagePct: 0 })

const createForm = reactive({
  position: '', seq: '' as string, targetLevel: '' as string,
  eidType: 'new' as 'existing' | 'new', eid: '', reason: '',
})

const recruitList = ref<any[]>([])

const filteredList = computed(() => {
  return recruitList.value.filter(r => {
    if (seqFilter.value && r.seq !== seqFilter.value) return false
    if (statusFilter.value && r.hcStatus !== statusFilter.value) return false
    if (keyword.value && !r.position.includes(keyword.value) && !r.empNo?.includes(keyword.value)) return false
    return true
  })
})

function viewDetail(record: any) { detailRecord.value = record; showDetail.value = true }

function startTracking(record: any) {
  record.hcStatus = 'TRACKING'
  record.approvalStep = 1
  toast.success('HC已进入TRACKING状态，招聘流水线已锁定（HC_IN_ACTIVE_PIPELINE）')
}

function advanceToOffer(record: any) {
  record.hcStatus = 'OFFER_LOCKED'
  record.approvalStep = 2
  toast.success('Offer已发出，HC状态更新为 HC_OFFER_LOCKED')
}

function confirmOnboard(record: any) {
  record.hcStatus = 'OCCUPIED'
  record.approvalStep = 3
  if (!record.empNo) {
    eidPendingCount.value++
    toast.warning('入职确认成功，工号未绑定——请在72小时内完成绑定，否则系统将锁定HC记录')
  } else {
    toast.success('入职确认，HC已占编（HC_OCCUPIED），A表记录已创建')
  }
}

function submitCreate() {
  if (!createForm.position || !createForm.seq || !createForm.reason) {
    toast.error('请填写完整的申请信息'); return
  }
  creating.value = true
  setTimeout(() => {
    recruitList.value.unshift({
      id: Date.now(), position: createForm.position, seq: createForm.seq ?? 'Y',
      dept: '待分配', hcStatus: 'AVAILABLE', approvalStep: 0,
      gmName: '当前用户', createdAt: new Date().toISOString().slice(0, 10),
      empNo: createForm.eidType === 'existing' ? createForm.eid : null,
    })
    updateStats()
    showCreate.value = false
    creating.value = false
    toast.success('HC申请已提交，等待 Y-L5A1/J-L5A1 审批（若超编须L6裁定）')
  }, 500)
}

function updateStats() {
  stats.available = recruitList.value.filter(r => r.hcStatus === 'AVAILABLE').length
  stats.tracking = recruitList.value.filter(r => r.hcStatus === 'TRACKING').length
  stats.offerLocked = recruitList.value.filter(r => r.hcStatus === 'OFFER_LOCKED').length
  stats.occupied = recruitList.value.filter(r => r.hcStatus === 'OCCUPIED').length
  const total = stats.available + stats.tracking + stats.offerLocked + stats.occupied
  const quota = Math.ceil(total * 1.1)
  stats.usagePct = quota > 0 ? Math.round(stats.occupied / quota * 100) : 0
  hcWarning.value = stats.usagePct >= 90 && stats.usagePct < 100
  hcOverfull.value = stats.usagePct >= 100
}

async function fetchList() {
  loading.value = true
  try {
    const res = await listRecruitPositions({ page: 1, size: 50, seq: seqFilter.value || undefined, status: statusFilter.value || undefined })
    if (res && (res as any).records) {
      recruitList.value = (res as any).records.map((r: any) => ({
        id: r.id, position: r.position, seq: r.seq, dept: r.dept,
        hcStatus: r.hcStatus ?? r.status ?? 'AVAILABLE',
        approvalStep: r.approvalStepNum ?? 0, gmName: r.gmName,
        createdAt: r.openDate, empNo: r.empNo ?? null,
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-error {
  background: var(--red-light, #fff2f0);
  border: 1px solid var(--red-border, #ffa39e);
  color: var(--text, #333);
}
.alert-warning {
  background: var(--gold-light, #fff7e6);
  border: 1px solid var(--gold-border, #ffd591);
  color: var(--text, #333);
}
.alert-info {
  background: var(--primary-light, #f0f7ff);
  border: 1px solid var(--primary-border, #91caff);
  color: var(--text, #333);
}
.dot-green { background: #52c41a; }
.dot-blue { background: #1677ff; }
.dot-gold { background: #faad14; }
.dot-red { background: #ff4d4f; }
.detail-drawer {
  position: fixed;
  top: 0;
  right: 0;
  width: 500px;
  max-width: 90vw;
  height: 100vh;
  background: var(--bg2, #fff);
  padding: 24px;
  overflow-y: auto;
  box-shadow: var(--shadow-lg, -4px 0 16px rgba(0,0,0,0.12));
  animation: slideIn 0.3s ease;
}
@keyframes slideIn {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}
</style>
