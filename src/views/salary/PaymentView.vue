<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form class="form-inline">
        <div class="form-group">
          <label>结算周期</label>
          <select v-model="cycle" style="width:160px">
            <option value="2026-04">2026年04月</option>
            <option value="2026-03">2026年03月</option>
          </select>
        </div>
        <div class="form-group">
          <label>审批状态</label>
          <select v-model="statusFilter" style="width:130px">
            <option :value="undefined">全部</option>
            <option value="PENDING_L5">待L5审批</option>
            <option value="PENDING_L6">待L6裁决</option>
            <option value="APPROVED">已批准</option>
            <option value="PAID">已打款</option>
          </select>
        </div>
        <div class="form-group">
          <button class="btn btn-primary" type="button">查询</button>
        </div>
      </form>
    </div>

    <!-- SLA倒计时提示 -->
    <div class="alert alert-warning" style="margin-bottom:16px">
      <strong>SLA提醒：当前打款表需在 2026-04-16 18:00 前完成L5审批，剩余 72 小时</strong>
      <p>逾期将自动升级至L6仲裁</p>
    </div>

    <!-- USDT 三方联审（P2功能） -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header" :style="{ background: usdtAllSigned ? '#f6ffed' : '#fff7e6' }">
        USDT三方联审状态（Node5 · T-2日）
      </div>
      <div class="card-body">
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:24px;align-items:center">
          <div>
            <div class="steps">
              <div
                v-for="(signer, idx) in usdtSigners" :key="signer.role"
                class="step"
                :class="{
                  'step-finish': signer.signed,
                  'step-active': !signer.signed && idx === usdtSignCount,
                  'step-wait': !signer.signed && idx !== usdtSignCount
                }"
              >
                <div class="step-indicator">{{ signer.signed ? '✓' : idx + 1 }}</div>
                <div class="step-content">
                  <div class="step-title">{{ signer.role }}</div>
                  <div class="step-desc">{{ signer.signed ? `✓ ${signer.signedAt}` : '等待签署' }}</div>
                </div>
              </div>
            </div>
          </div>
          <div style="text-align:center">
            <div style="margin-bottom:8px">
              <span :class="usdtPoolStatus === 'FROZEN' ? 'badge-orange' : 'badge-green'" style="font-size:13px;padding:4px 12px">
                USDT资金池：{{ usdtPoolStatus === 'FROZEN' ? '预冻结中' : '已放行' }}
              </span>
            </div>
            <div style="font-size:12px;color:#999">预冻结日期：{{ usdtFreezeDate }}（T-3）</div>
            <div style="font-size:12px;color:#999;margin-top:4px">资金池金额：{{ usdtPoolAmount }} USDT</div>
            <div style="border-top:1px solid var(--border);margin:8px 0"></div>
            <button
              v-if="!usdtAllSigned"
              class="btn btn-primary btn-sm"
              @click="handleUsdtSign"
            >
              USDT签署
            </button>
            <span v-else class="badge-green">三方全签完成 · 资金已放行</span>
          </div>
        </div>
        <!-- 新增收款地址时的联审提示 -->
        <div v-if="showNewAddrAlert" class="alert alert-error" style="margin-top:12px">
          <strong>首次录入USDT收款地址需三方联审</strong>
          <p>Z-L4A4（行政开支审核主管）仅在打款合规审核场景下可见USDT收款地址，非审核场景返回 403 USDT_OUT_OF_CONTEXT。</p>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>打款表审核</span>
        <span class="badge-purple" style="font-size:13px">汇率锁定：1 USDT = 7.2432 CNY（2026-04-13 09:00 UTC+8）</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:40px"><input type="checkbox" @change="toggleSelectAll" :checked="selectedKeys.length === tableData.length && tableData.length > 0" /></th>
              <th style="width:90px">工号</th>
              <th style="width:90px">花名</th>
              <th>部门</th>
              <th style="width:130px">合计（CNY）</th>
              <th style="width:130px">USDT金额</th>
              <th style="width:200px">USDT收款地址</th>
              <th style="width:100px">状态</th>
              <th style="width:110px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in tableData" :key="record.id">
              <td><input type="checkbox" :checked="selectedKeys.includes(record.id)" @change="toggleSelect(record.id)" /></td>
              <td>{{ record.empNo }}</td>
              <td>{{ record.flowerName }}</td>
              <td>{{ record.dept }}</td>
              <td style="font-weight:600">¥{{ (record.total ?? 0).toLocaleString() }}</td>
              <td style="color:#722ed1;font-weight:600">{{ record.usdtAmount }} USDT</td>
              <td><code style="font-size:11px">{{ record.walletAddr }}</code></td>
              <td>
                <span class="badge" :class="'badge-' + statusBadgeClass[record.status]">{{ statusText[record.status] }}</span>
              </td>
              <td>
                <template v-if="record.status === 'PENDING_L5'">
                  <a style="color:#52c41a;cursor:pointer" @click="approveItem(record)">通过</a>
                  <span style="margin:0 4px;color:#ddd">|</span>
                  <a @click="rejectItem(record)" style="color:#ff4d4f;cursor:pointer">退回</a>
                </template>
                <a v-else @click="viewDetail(record)" style="color:#1677ff;cursor:pointer">查看</a>
              </td>
            </tr>
          </tbody>
        </table>
        <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <span style="color:#999">已选 {{ selectedKeys.length }} 条 / 总金额：</span>
            <span style="font-weight:700;color:#1677ff">¥{{ selectedTotal.toLocaleString() }}</span>
            <span style="margin-left:8px;color:#722ed1">（{{ (selectedTotal / 7.2432).toFixed(2) }} USDT）</span>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" :disabled="selectedKeys.length === 0" @click="batchApprove">批量通过</button>
            <button class="btn btn-red" :disabled="selectedKeys.length === 0">批量退回</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 打款详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>打款详情</span>
          <button class="modal-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailRecord">
          <div class="descriptions">
            <div class="desc-item"><span class="desc-label">工号</span><span class="desc-value">{{ detailRecord.empNo }}</span></div>
            <div class="desc-item"><span class="desc-label">花名</span><span class="desc-value">{{ detailRecord.flowerName }}</span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">部门</span><span class="desc-value">{{ detailRecord.dept }}</span></div>
            <div class="desc-item"><span class="desc-label">打款金额（CNY）</span><span class="desc-value" style="font-weight:700;color:#1677ff">¥{{ (detailRecord.total ?? 0).toLocaleString() }}</span></div>
            <div class="desc-item"><span class="desc-label">USDT金额</span><span class="desc-value" style="font-weight:700;color:#722ed1">{{ detailRecord.usdtAmount }} USDT</span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">USDT收款地址</span><span class="desc-value"><code>{{ detailRecord.walletAddr }}</code></span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">审批状态</span><span class="desc-value"><span class="badge" :class="'badge-' + statusBadgeClass[detailRecord.status]">{{ statusText[detailRecord.status] }}</span></span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">汇率</span><span class="desc-value">1 USDT = 7.2432 CNY（2026-04-13 09:00 UTC+8 锁定）</span></div>
          </div>
          <div class="timeline" style="margin-top:20px">
            <div class="timeline-item" style="--dot-color:#52c41a">
              <div class="timeline-dot"></div>
              <div>薪资核算完成 · 2026-04-10</div>
            </div>
            <div class="timeline-item" :style="{ '--dot-color': detailRecord.status !== 'PENDING_L5' ? '#52c41a' : '#1677ff' }">
              <div class="timeline-dot"></div>
              <div>L5审批{{ detailRecord.status !== 'PENDING_L5' ? '通过' : '（进行中）' }}</div>
            </div>
            <div class="timeline-item" :style="{ '--dot-color': detailRecord.status === 'PAID' ? '#52c41a' : '#d9d9d9' }">
              <div class="timeline-dot"></div>
              <div>USDT打款{{ detailRecord.status === 'PAID' ? '完成' : '（待执行）' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getPayments, approvePayment, batchApprovePayments } from '@/api/salary'

const cycle = ref('2026-04')
const statusFilter = ref(undefined)
const selectedKeys = ref<(string | number)[]>([])
const detailVisible = ref(false)
const detailRecord = ref<any>(null)
const showNewAddrAlert = ref(true)

// USDT 三方联审状态
const usdtFreezeDate = '2026-04-22'
const usdtPoolAmount = ref('0.00')
const usdtPoolStatus = ref<'FROZEN' | 'RELEASED'>('FROZEN')
const usdtSigners = ref([
  { role: 'Y-L5C1 行政总监', signed: false, signedAt: '' },
  { role: 'Z-L4A3 数据合规主管', signed: false, signedAt: '' },
  { role: 'Z-L4A4 开支审核主管', signed: false, signedAt: '' },
])
const usdtSignCount = computed(() => usdtSigners.value.filter(s => s.signed).length)
const usdtAllSigned = computed(() => usdtSignCount.value === 3)

async function fetchPayments() {
  try {
    const list = await getPayments(cycle.value, statusFilter.value ?? undefined) ?? []
    tableData.value = list.map((e: any) => ({
      id: String(e.id),
      empNo: e.empNo ?? e.emp_no ?? '',
      flowerName: e.flowerName ?? e.flower_name ?? '',
      dept: e.dept ?? '',
      total: Number(e.netPay ?? e.grossPay ?? 0),
      usdtAmount: e.usdtAmount ?? '0.00',
      walletAddr: e.walletAddr ?? 'TRxx...（未录入）',
      status: e.status ?? 'DRAFT',
    }))
    const totalUsdt = tableData.value.reduce((s: number, r: any) => s + parseFloat(r.usdtAmount || '0'), 0)
    usdtPoolAmount.value = totalUsdt.toFixed(2)
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchPayments)

function handleUsdtSign() {
  toast.error('USDT签署功能需通过后端API完成')
}

const statusBadgeClass: Record<string, string> = { PENDING_L5: 'blue', PENDING_L6: 'orange', APPROVED: 'green', PAID: 'cyan', REJECTED: 'red' }
const statusText: Record<string, string> = { PENDING_L5: '待L5审批', PENDING_L6: '待L6裁决', APPROVED: '已批准', PAID: '已打款', REJECTED: '已退回' }

const tableData = ref<any[]>([])

const selectedTotal = computed(() => tableData.value.filter(d => selectedKeys.value.includes(d.id)).reduce((s, r) => s + r.total, 0))

function toggleSelect(id: string | number) {
  const idx = selectedKeys.value.indexOf(id)
  if (idx >= 0) selectedKeys.value.splice(idx, 1)
  else selectedKeys.value.push(id)
}
function toggleSelectAll(e: Event) {
  if ((e.target as HTMLInputElement).checked) {
    selectedKeys.value = tableData.value.map(d => d.id)
  } else {
    selectedKeys.value = []
  }
}

async function approveItem(record: any) {
  if (!confirm('确认审核通过该打款条目？')) return
  try {
    await approvePayment(Number(record.id))
    record.status = 'NODE4_L6'
    toast.success(`${record.flowerName} 打款已通过`)
  } catch (e: any) {
    toast.error('审批失败')
  }
}
function rejectItem(_record: any) { toast.warning(`请填写退回原因`) }
function viewDetail(record: any) { detailRecord.value = record; detailVisible.value = true }
async function batchApprove() {
  try {
    const ids = selectedKeys.value.map(k => Number(k))
    await batchApprovePayments(ids)
    selectedKeys.value.forEach(k => {
      const r = tableData.value.find((d: any) => d.id === k)
      if (r) r.status = 'NODE4_L6'
    })
    toast.success(`批量通过 ${selectedKeys.value.length} 条`)
    selectedKeys.value = []
  } catch (e: any) {
    toast.error('批量审批失败')
  }
}
</script>

<style scoped>
.page-container { padding: 0; }

.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 20px; }
.timeline-item { position: relative; padding-left: 16px; }
.timeline-dot {
  position: absolute; left: -20px; top: 4px;
  width: 10px; height: 10px; border-radius: 50%;
  background: var(--dot-color, #d9d9d9);
}
.timeline-item:not(:last-child)::after {
  content: '';
  position: absolute; left: -16px; top: 16px;
  width: 2px; height: calc(100% + 8px);
  background: #f0f0f0;
}
</style>
