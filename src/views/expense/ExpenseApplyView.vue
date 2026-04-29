<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">发起报销申请</div>
      <form @submit.prevent="handleSubmit" ref="formEl">
        <div class="form-grid">
          <div class="form-group">
            <label>报销类型 <span class="text-red">*</span></label>
            <select v-model="form.expenseType" required>
              <option value="" disabled>请选择报销类型</option>
              <option value="TRAVEL">差旅费</option>
              <option value="MEAL">餐饮费</option>
              <option value="TRANSPORT">交通费</option>
              <option value="OFFICE">办公用品</option>
              <option value="ENTERTAINMENT">业务招待</option>
              <option value="OTHER">其他</option>
            </select>
          </div>
          <div class="form-group">
            <label>报销金额 <span class="text-red">*</span></label>
            <input type="number" v-model.number="form.amount" min="0.01" step="0.01" placeholder="请输入金额" style="width:200px" required />
          </div>
          <div class="form-group">
            <label>费用开始日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.expenseDateStart" required />
          </div>
          <div class="form-group">
            <label>费用结束日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.expenseDateEnd" required />
          </div>
          <div class="form-group">
            <label>审批人 <span class="text-red">*</span></label>
            <select v-model="form.approver" required>
              <option value="" disabled>请选择审批人</option>
              <option value="mgr001">王经理</option>
              <option value="mgr002">李总监</option>
            </select>
          </div>
        </div>
        <div class="form-group" style="margin-top:16px">
          <label>报销说明 <span class="text-red">*</span></label>
          <textarea v-model="form.description" rows="4" placeholder="请详细描述报销事由" maxlength="500" required></textarea>
          <span style="font-size:11px;color:var(--text2);margin-top:4px">{{ form.description.length }}/500</span>
        </div>

        <!-- 费用明细 -->
        <div style="margin-top:16px">
          <label style="margin-bottom:8px">费用明细</label>
          <table>
            <thead>
              <tr>
                <th>费用项目</th>
                <th style="width:130px">金额(元)</th>
                <th style="width:60px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in form.items" :key="index">
                <td><input v-model="item.itemName" placeholder="费用项目" /></td>
                <td><input type="number" v-model.number="item.itemAmount" min="0" step="0.01" /></td>
                <td><a @click="removeItem(index)" style="cursor:pointer;color:var(--red)">删除</a></td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="display:flex;justify-content:space-between;align-items:center">
                  <a @click="addItem" style="cursor:pointer;color:var(--primary)">+ 添加明细</a>
                  <span style="font-weight:600">合计：¥{{ totalAmount.toFixed(2) }}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div class="form-group" style="margin-top:16px">
          <label>上传凭证</label>
          <input type="file" multiple accept="image/*,.pdf" @change="handleUpload" />
          <span style="color:var(--text2);font-size:12px;margin-top:4px">请上传发票、收据等原始凭证，最多10张</span>
        </div>

        <div style="display:flex;gap:8px;margin-top:20px">
          <button type="submit" class="btn btn-primary" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交报销' }}
          </button>
          <button type="button" class="btn" @click="handleSave">保存草稿</button>
          <button type="button" class="btn" @click="resetForm">重置</button>
        </div>
      </form>
    </div>

    <!-- 报销记录 -->
    <div class="card">
      <div class="card-title">我的报销记录</div>
      <div v-if="historyLoading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:160px">报销编号</th>
            <th>标题</th>
            <th style="width:110px">金额</th>
            <th style="width:110px">申请日期</th>
            <th style="width:90px">状态</th>
            <th style="width:70px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in paginatedHistory" :key="record.id">
            <td>{{ record.reportNo }}</td>
            <td class="truncate" style="max-width:200px">{{ record.title }}</td>
            <td style="font-weight:600;color:var(--primary)">¥{{ (record.totalAmount ?? 0).toFixed(2) }}</td>
            <td>{{ record.applyDate }}</td>
            <td><span :class="statusBadge[record.status ?? '']">{{ statusText[record.status ?? ''] }}</span></td>
            <td><a @click="viewDetail(record as any)" style="cursor:pointer;color:var(--primary)">查看</a></td>
          </tr>
          <tr v-if="!historyData.length"><td colspan="6" class="empty-state">暂无数据</td></tr>
        </tbody>
      </table>
      <div v-if="historyData.length" class="pagination">
        <span class="page-info">共 {{ historyData.length }} 条</span>
        <button :disabled="histPage <= 1" @click="histPage--">&lt;</button>
        <button class="active">{{ histPage }}</button>
        <button :disabled="histPage >= histTotalPages" @click="histPage++">></button>
      </div>
    </div>

    <!-- 报销详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          报销申请详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="detailRecord">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">报销编号</div><div class="desc-value">{{ detailRecord.reportNo }}</div></div>
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">标题</div><div class="desc-value">{{ detailRecord.title }}</div></div>
            <div class="desc-item"><div class="desc-label">类型</div><div class="desc-value">{{ detailRecord.reportType }}</div></div>
            <div class="desc-item">
              <div class="desc-label">金额</div>
              <div class="desc-value" style="font-weight:700;color:var(--primary)">¥{{ (detailRecord.totalAmount ?? 0).toFixed(2) }}</div>
            </div>
            <div class="desc-item"><div class="desc-label">申请日期</div><div class="desc-value">{{ detailRecord.applyDate }}</div></div>
            <div class="desc-item">
              <div class="desc-label">状态</div>
              <div class="desc-value"><span :class="statusBadge[detailRecord.status ?? '']">{{ statusText[detailRecord.status ?? ''] }}</span></div>
            </div>
          </div>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-dot" style="background:var(--green)"></div>
              <div class="timeline-content">报销申请提交 · {{ detailRecord.applyDate }}</div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :style="{ background: detailRecord.status==='APPROVED'||detailRecord.status==='PAID'?'var(--green)':detailRecord.status==='REJECTED'?'var(--red)':'var(--primary)' }"></div>
              <div class="timeline-content">
                {{ detailRecord.status==='APPROVED'?'审批通过':detailRecord.status==='REJECTED'?'审批拒绝':detailRecord.status==='PAID'?'审批通过':'等待审批' }}
              </div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :style="{ background: detailRecord.status==='PAID'?'var(--green)':'#888' }"></div>
              <div class="timeline-content">
                {{ detailRecord.status==='PAID'?'财务已付款':'财务打款（待处理）' }}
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
import { createExpenseReport, getExpenseReports, submitExpenseReport } from '@/api/expense'
import type { ExpenseReport } from '@/api/expense'

const submitting = ref(false)
const formEl = ref<HTMLFormElement>()
const detailVisible = ref(false)
const detailRecord = ref<ExpenseReport | null>(null)
const historyLoading = ref(false)
const histPage = ref(1)
const histPageSize = 5

const form = reactive({
  expenseType: '',
  amount: undefined as number | undefined,
  expenseDateStart: '',
  expenseDateEnd: '',
  approver: '',
  description: '',
  items: [{ itemName: '', itemAmount: 0 }] as { itemName: string; itemAmount: number }[],
})

const totalAmount = computed(() => form.items.reduce((sum, item) => sum + (item.itemAmount || 0), 0))

const statusBadge: Record<string, string> = { PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red', PAID: 'badge-blue', DRAFT: 'badge-gray' }
const statusText: Record<string, string> = { PENDING: '审批中', APPROVED: '已批准', REJECTED: '已拒绝', PAID: '已付款', DRAFT: '草稿' }

const historyData = ref<ExpenseReport[]>([])

const histTotalPages = computed(() => Math.ceil(historyData.value.length / histPageSize))
const paginatedHistory = computed(() => {
  const start = (histPage.value - 1) * histPageSize
  return historyData.value.slice(start, start + histPageSize)
})

async function loadHistory() {
  historyLoading.value = true
  try {
    const result = await getExpenseReports({ myOnly: true, page: 1, size: 20 })
    historyData.value = result.records
  } catch {
    /* 静默降级 */
  } finally {
    historyLoading.value = false
  }
}

function addItem() { form.items.push({ itemName: '', itemAmount: 0 }) }
function removeItem(index: number) { form.items.splice(index, 1) }
function handleUpload(_e: Event) {}
function viewDetail(record: ExpenseReport) { detailRecord.value = record; detailVisible.value = true }
function resetForm() {
  Object.assign(form, { expenseType: '', amount: undefined, expenseDateStart: '', expenseDateEnd: '', approver: '', description: '' })
  form.items = [{ itemName: '', itemAmount: 0 }]
}

async function handleSave() {
  try {
    await createExpenseReport({
      reportType: 'REIMBURSEMENT',
      title: form.description || `${form.expenseType ?? ''} 报销`,
      remark: form.description,
      items: form.items.map(i => ({ expenseType: (form.expenseType ?? 'OTHER') as string, amount: i.itemAmount as number, description: i.itemName })),
    })
    toast.success('草稿已保存')
    await loadHistory()
  } catch {
    toast.error('保存失败')
  }
}

async function handleSubmit() {
  if (!form.expenseType || !form.amount || !form.approver || !form.description) {
    toast.error('请填写所有必填项')
    return
  }
  submitting.value = true
  try {
    const report = await createExpenseReport({
      reportType: 'REIMBURSEMENT',
      title: form.description || `${form.expenseType ?? ''} 报销`,
      remark: form.description,
      items: form.items.map(i => ({ expenseType: (form.expenseType ?? 'OTHER') as string, amount: i.itemAmount as number, description: i.itemName })),
    })
    if (report.id) {
      await submitExpenseReport(report.id)
    }
    toast.success('报销申请已提交')
    resetForm()
    await loadHistory()
  } catch {
    toast.error('提交失败，请重试')
  } finally {
    submitting.value = false
  }
}

onMounted(loadHistory)
</script>

<style scoped>
.page-container { padding: 0; }
.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-content { font-size: 13px; color: var(--text3); }
</style>
