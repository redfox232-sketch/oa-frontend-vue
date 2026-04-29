<template>
  <div class="page-container">
    <!-- 我的假期余额 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">我的假期余额</div>
      <div class="card-body">
        <div class="grid grid-4" style="gap:16px">
          <div v-for="item in myBalance" :key="item.type" class="leave-balance-card">
            <div class="leave-type-label">{{ item.label }}</div>
            <div class="leave-numbers">
              <span class="leave-used">{{ item.used }}</span>
              <span class="leave-sep">/</span>
              <span class="leave-total">{{ item.total }}</span>
              <span class="leave-unit">天</span>
            </div>
            <div class="progress-bar" style="margin-top:8px">
              <div class="progress-fill" :style="{ width: item.percent + '%', background: item.color }"></div>
            </div>
            <div class="leave-remain">剩余 {{ item.remain }} 天</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 管理员视图切换 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>查看模式</label>
          <select v-model="viewMode" style="width:160px">
            <option value="personal">个人视图</option>
            <option value="admin">管理员视图</option>
          </select>
        </div>
        <template v-if="viewMode === 'admin'">
          <div class="form-group">
            <label>部门</label>
            <select v-model="filterDept" style="width:140px" @change="fetchEmployeeBalances">
              <option value="">全部部门</option>
              <option value="技术中心">技术中心</option>
              <option value="运营部">运营部</option>
              <option value="大综合部">大综合部</option>
              <option value="市场部">市场部</option>
              <option value="财务中心">财务中心</option>
              <option value="产品中心">产品中心</option>
            </select>
          </div>
          <div style="margin-left:auto;display:flex;gap:8px">
            <button type="button" class="btn btn-sm btn-primary" @click="showBatchInit">批量初始化年假</button>
          </div>
        </template>
      </form>
    </div>

    <!-- 管理员 - 员工余额表 -->
    <div v-if="viewMode === 'admin'" class="card" style="margin-bottom:16px">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>员工假期余额</span>
        <span class="badge-blue">共 {{ employeeBalances.length }} 人</span>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:90px">工号</th>
              <th style="width:80px">花名</th>
              <th>部门</th>
              <th style="width:80px">年假</th>
              <th style="width:80px">病假</th>
              <th style="width:80px">事假</th>
              <th style="width:80px">调休</th>
              <th style="width:80px">已用合计</th>
              <th style="width:120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="emp in filteredEmployees" :key="emp.id">
              <td>{{ emp.empNo }}</td>
              <td>{{ emp.name }}</td>
              <td>{{ emp.dept }}</td>
              <td>
                <span :class="emp.annualRemain <= 2 ? 'text-danger' : ''">{{ emp.annualUsed }}/{{ emp.annualTotal }}</span>
              </td>
              <td>{{ emp.sickUsed }}/{{ emp.sickTotal }}</td>
              <td>{{ emp.personalUsed }}/{{ emp.personalTotal }}</td>
              <td>{{ emp.compUsed }}/{{ emp.compTotal }}</td>
              <td style="font-weight:600">{{ emp.annualUsed + emp.sickUsed + emp.personalUsed + emp.compUsed }} 天</td>
              <td style="display:flex;gap:8px">
                <a href="javascript:;" @click="showDeduct(emp)">扣减</a>
                <a href="javascript:;" style="color:#52c41a" @click="showRefund(emp)">补回</a>
                <a href="javascript:;" style="color:#722ed1" @click="viewEmployeeDetail(emp)">详情</a>
              </td>
            </tr>
            <tr v-if="filteredEmployees.length === 0">
              <td colspan="9" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 个人 - 使用记录 -->
    <div v-if="viewMode === 'personal'" class="card">
      <div class="card-header">我的请假记录</div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:110px">日期</th>
              <th style="width:80px">类型</th>
              <th style="width:80px">天数</th>
              <th>事由</th>
              <th style="width:80px">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in myRecords" :key="record.id">
              <td>{{ record.date }}</td>
              <td><span :class="'badge-' + leaveTypeColor[record.type]">{{ leaveTypeText[record.type] }}</span></td>
              <td>{{ record.days }} 天</td>
              <td>{{ record.reason }}</td>
              <td><span :class="'badge-' + (record.status === 'APPROVED' ? 'green' : 'orange')">{{ record.status === 'APPROVED' ? '已批准' : '待审批' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 扣减弹窗 -->
    <div v-if="deductVisible" class="modal-overlay" @click.self="deductVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>假期扣减 · {{ deductTarget?.name }}</span>
          <button class="btn-close" @click="deductVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group" style="margin-bottom:12px">
            <label>假期类型</label>
            <select v-model="deductForm.leaveType" style="width:100%">
              <option value="annual">年假</option>
              <option value="sick">病假</option>
              <option value="personal">事假</option>
              <option value="comp">调休</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>扣减天数</label>
            <input type="number" v-model.number="deductForm.days" min="0.5" step="0.5" style="width:100%" />
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>原因</label>
            <textarea v-model="deductForm.reason" rows="2" style="width:100%" placeholder="请输入扣减原因"></textarea>
          </div>
          <div style="text-align:right">
            <button class="btn" @click="deductVisible = false" style="margin-right:8px">取消</button>
            <button class="btn btn-primary" @click="submitDeduct">确认扣减</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 补回弹窗 -->
    <div v-if="refundVisible" class="modal-overlay" @click.self="refundVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>假期补回 · {{ refundTarget?.name }}</span>
          <button class="btn-close" @click="refundVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group" style="margin-bottom:12px">
            <label>假期类型</label>
            <select v-model="refundForm.leaveType" style="width:100%">
              <option value="annual">年假</option>
              <option value="sick">病假</option>
              <option value="personal">事假</option>
              <option value="comp">调休</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>补回天数</label>
            <input type="number" v-model.number="refundForm.days" min="0.5" step="0.5" style="width:100%" />
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>原因</label>
            <textarea v-model="refundForm.reason" rows="2" style="width:100%" placeholder="请输入补回原因"></textarea>
          </div>
          <div style="text-align:right">
            <button class="btn" @click="refundVisible = false" style="margin-right:8px">取消</button>
            <button class="btn btn-primary" @click="submitRefund">确认补回</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 批量初始化弹窗 -->
    <div v-if="batchInitVisible" class="modal-overlay" @click.self="batchInitVisible = false">
      <div class="modal-panel" style="width:420px">
        <div class="modal-header">
          <span>批量初始化年假</span>
          <button class="btn-close" @click="batchInitVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-warning" style="margin-bottom:12px">
            此操作将为全部在职员工初始化年度假期余额，已有余额的员工不会被覆盖。
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>年度</label>
            <input type="number" v-model.number="initYear" style="width:100%" />
          </div>
          <div style="text-align:right">
            <button class="btn" @click="batchInitVisible = false" style="margin-right:8px">取消</button>
            <button class="btn btn-primary" @click="submitBatchInit">确认初始化</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

// ─── 映射 ─────────────────────────────────────────────────────────────────────
const leaveTypeText: Record<string, string> = { annual: '年假', sick: '病假', personal: '事假', comp: '调休' }
const leaveTypeColor: Record<string, string> = { annual: 'blue', sick: 'green', personal: 'orange', comp: 'purple' }

// ─── 个人余额 ─────────────────────────────────────────────────────────────────
const myBalance = ref([
  { type: 'annual', label: '年假', used: 3, total: 10, remain: 7, percent: 30, color: '#1677ff' },
  { type: 'sick', label: '病假', used: 1, total: 12, remain: 11, percent: 8, color: '#52c41a' },
  { type: 'personal', label: '事假', used: 2, total: 5, remain: 3, percent: 40, color: '#fa8c16' },
  { type: 'comp', label: '调休', used: 1.5, total: 4, remain: 2.5, percent: 37, color: '#722ed1' },
])

const myRecords = ref([
  { id: 1, date: '2026-04-10', type: 'annual', days: 1, reason: '个人事务', status: 'APPROVED' },
  { id: 2, date: '2026-03-25', type: 'sick', days: 1, reason: '身体不适', status: 'APPROVED' },
  { id: 3, date: '2026-03-15', type: 'comp', days: 0.5, reason: '补休加班', status: 'APPROVED' },
  { id: 4, date: '2026-02-28', type: 'annual', days: 2, reason: '家庭旅行', status: 'APPROVED' },
  { id: 5, date: '2026-02-14', type: 'personal', days: 1, reason: '处理私事', status: 'APPROVED' },
])

// ─── 管理员视图 ───────────────────────────────────────────────────────────────
const viewMode = ref('personal')
const filterDept = ref('')

const employeeBalances = ref<any[]>([])

const filteredEmployees = computed(() => {
  if (!filterDept.value) return employeeBalances.value
  return employeeBalances.value.filter(e => e.dept === filterDept.value)
})

// ─── 扣减/补回 ─────────────────────────────────────────────────────────────────
const deductVisible = ref(false)
const deductTarget = ref<any>(null)
const deductForm = reactive({ leaveType: 'annual', days: 1, reason: '' })

const refundVisible = ref(false)
const refundTarget = ref<any>(null)
const refundForm = reactive({ leaveType: 'annual', days: 1, reason: '' })

const batchInitVisible = ref(false)
const initYear = ref(2026)

function showDeduct(emp: any) {
  deductTarget.value = emp
  deductForm.leaveType = 'annual'
  deductForm.days = 1
  deductForm.reason = ''
  deductVisible.value = true
}

function showRefund(emp: any) {
  refundTarget.value = emp
  refundForm.leaveType = 'annual'
  refundForm.days = 1
  refundForm.reason = ''
  refundVisible.value = true
}

function showBatchInit() {
  initYear.value = 2026
  batchInitVisible.value = true
}

async function submitDeduct() {
  if (deductForm.days <= 0) { toast.warning('扣减天数必须大于0'); return }
  try {
    await http.post('/attendance/leave/deduct', {
      employeeId: deductTarget.value?.id,
      leaveType: deductForm.leaveType,
      days: deductForm.days,
      reason: deductForm.reason,
    })
    toast.success('扣减成功')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  deductVisible.value = false
  fetchEmployeeBalances()
}

async function submitRefund() {
  if (refundForm.days <= 0) { toast.warning('补回天数必须大于0'); return }
  try {
    await http.post('/attendance/leave/refund', {
      employeeId: refundTarget.value?.id,
      leaveType: refundForm.leaveType,
      days: refundForm.days,
      reason: refundForm.reason,
    })
    toast.success('补回成功')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  refundVisible.value = false
  fetchEmployeeBalances()
}

async function submitBatchInit() {
  if (!confirm(`确认为全部在职员工初始化 ${initYear.value} 年度假期余额？`)) return
  try {
    await http.post('/attendance/leave/init-yearly', { year: initYear.value })
    toast.success('批量初始化完成')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  batchInitVisible.value = false
}

function viewEmployeeDetail(emp: any) {
  toast.info(`查看 ${emp.name} 的详细假期记录（功能开发中）`)
}

// ─── 加载 ─────────────────────────────────────────────────────────────────────
async function fetchMyBalance() {
  try {
    const res = await http.get<any>('/attendance/leave/balance')
    if (res && res.items) {
      myBalance.value = res.items
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

async function fetchEmployeeBalances() {
  try {
    const res = await http.get<any[]>('/attendance/leave/balance', { dept: filterDept.value || undefined })
    if (res && Array.isArray(res) && res.length > 0) {
      employeeBalances.value = res
      return
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(() => {
  fetchMyBalance()
  fetchEmployeeBalances()
})
</script>

<style scoped>
.page-container { padding: 0; }

.leave-balance-card {
  background: #fafafa;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid var(--border);
}

.leave-type-label {
  font-size: 13px;
  color: #8c8c8c;
  margin-bottom: 4px;
}

.leave-numbers {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.leave-used {
  font-size: 24px;
  font-weight: 700;
  color: #333;
}

.leave-sep {
  font-size: 16px;
  color: #bbb;
  margin: 0 2px;
}

.leave-total {
  font-size: 16px;
  color: #999;
}

.leave-unit {
  font-size: 12px;
  color: #999;
  margin-left: 4px;
}

.leave-remain {
  font-size: 12px;
  color: #52c41a;
  margin-top: 6px;
}

.text-danger {
  color: #ff4d4f !important;
  font-weight: 600;
}
</style>
