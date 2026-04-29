<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <form class="filter-bar" @submit.prevent="fetchList">
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width:140px">
            <option value="">全部</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>
        <div class="form-group">
          <label>申请人工号</label>
          <input v-model="searchForm.empNo" placeholder="员工工号" style="width:150px" />
        </div>
        <div class="form-group" style="justify-content:flex-end">
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-primary">查询</button>
            <button type="button" class="btn" @click="resetSearch">重置</button>
          </div>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        报销申请
        <button class="btn btn-primary" @click="openAdd">+ 新建报销申请</button>
      </div>
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>标题</th>
            <th style="width:100px">类型</th>
            <th style="width:100px">申请人</th>
            <th style="width:110px">总金额</th>
            <th style="width:100px">状态</th>
            <th style="width:155px">提交时间</th>
            <th style="width:200px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in paginatedData" :key="record.id">
            <td>{{ record.id }}</td>
            <td class="truncate" style="max-width:200px">{{ record.title }}</td>
            <td><span :class="reportTypeBadge[record.reportType]">{{ reportTypeLabel[record.reportType] ?? record.reportType }}</span></td>
            <td>{{ record.empNo }}</td>
            <td style="font-weight:600;color:var(--green)">¥{{ record.totalAmount?.toLocaleString() }}</td>
            <td><span :class="statusBadge[record.status]">{{ record.status }}</span></td>
            <td>{{ record.createdAt }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="openDetail(record)" style="cursor:pointer;color:var(--primary)">详情</a>
                <template v-if="record.status === 'PENDING'">
                  <a @click="confirmApprove(record)" style="cursor:pointer;color:var(--green)">审批</a>
                  <a @click="confirmReject(record)" style="cursor:pointer;color:var(--red)">驳回</a>
                </template>
              </div>
            </td>
          </tr>
          <tr v-if="!tableData.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
        </tbody>
      </table>
      <div v-if="tableData.length" class="pagination">
        <span class="page-info">共 {{ tableData.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button class="active">{{ currentPage }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
      </div>
    </div>

    <!-- 新建弹窗 -->
    <div v-if="addVisible" class="modal-overlay" @click.self="addVisible = false">
      <div class="modal-panel" style="max-width:700px">
        <div class="modal-title">
          新建报销申请
          <span style="cursor:pointer;font-size:18px" @click="addVisible = false">&times;</span>
        </div>
        <form @submit.prevent="handleAdd">
          <div class="form-grid">
            <div class="form-group">
              <label>申请标题 <span class="text-red">*</span></label>
              <input v-model="addForm.title" placeholder="报销单标题" required />
            </div>
            <div class="form-group">
              <label>报销类型 <span class="text-red">*</span></label>
              <select v-model="addForm.reportType" required>
                <option value="" disabled>请选择</option>
                <option value="REIMBURSEMENT">费用报销</option>
                <option value="ADVANCE">预支借款</option>
                <option value="SETTLEMENT">借款结算</option>
              </select>
            </div>
            <div class="form-group">
              <label>币种</label>
              <div style="display:flex;gap:16px;padding-top:6px">
                <label style="display:flex;align-items:center;gap:4px;font-size:13px;cursor:pointer">
                  <input type="radio" v-model="addForm.currency" value="CNY" /> 人民币 CNY
                </label>
                <label style="display:flex;align-items:center;gap:4px;font-size:13px;cursor:pointer">
                  <input type="radio" v-model="addForm.currency" value="USDT" /> USDT
                </label>
              </div>
            </div>
            <div class="form-group">
              <label>申请人工号 <span class="text-red">*</span></label>
              <input v-model="addForm.empNo" placeholder="员工工号" required />
            </div>
          </div>

          <!-- 费用明细 -->
          <div style="margin-top:16px">
            <label style="margin-bottom:8px">费用明细 <span class="text-red">*</span></label>
            <div v-for="(item, idx) in addForm.items" :key="idx"
              style="display:flex;gap:8px;margin-bottom:8px;align-items:flex-start">
              <select v-model="item.expenseType" style="width:130px">
                <option value="" disabled>费用类型</option>
                <option value="MEAL">餐饮</option>
                <option value="TRANSPORT">交通</option>
                <option value="ACCOMMODATION">住宿</option>
                <option value="ENTERTAINMENT">招待</option>
                <option value="OFFICE_SUPPLIES">办公耗材</option>
                <option value="OTHER">其他</option>
              </select>
              <input type="number" v-model.number="item.amount" min="0" step="0.01" placeholder="金额" style="width:110px" @change="recalcTotal" />
              <input v-model="item.invoiceNo" placeholder="发票号（可选）" style="width:150px" />
              <input v-model="item.description" placeholder="说明" style="flex:1" />
              <button v-if="addForm.items.length > 1" type="button" class="btn btn-sm btn-red" @click="removeItem(idx)">删</button>
            </div>
            <button type="button" class="btn btn-sm" style="width:100%;border-style:dashed" @click="addItem">+ 添加费用行</button>
          </div>

          <div style="margin-top:12px">
            <label>合计金额</label>
            <span style="font-weight:600;color:var(--green);font-size:16px;margin-left:8px">
              {{ addForm.currency === 'USDT' ? 'USDT ' : '¥' }}{{ addForm.totalAmount.toFixed(2) }}
            </span>
          </div>
          <div class="form-group" style="margin-top:12px">
            <label>备注</label>
            <textarea v-model="addForm.remark" rows="3" placeholder="可选备注说明"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" @click="addVisible = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? '提交中...' : '提交' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:680px">
        <div class="modal-title">
          报销申请详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="currentRecord">
          <div class="descriptions" style="margin-bottom:12px">
            <div class="desc-item"><div class="desc-label">ID</div><div class="desc-value">{{ currentRecord.id }}</div></div>
            <div class="desc-item">
              <div class="desc-label">状态</div>
              <div class="desc-value"><span :class="statusBadge[currentRecord.status]">{{ currentRecord.status }}</span></div>
            </div>
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">标题</div><div class="desc-value">{{ currentRecord.title }}</div></div>
            <div class="desc-item">
              <div class="desc-label">报销类型</div>
              <div class="desc-value"><span :class="reportTypeBadge[currentRecord.reportType]">{{ reportTypeLabel[currentRecord.reportType] ?? currentRecord.reportType }}</span></div>
            </div>
            <div class="desc-item"><div class="desc-label">币种</div><div class="desc-value">{{ currentRecord.currency ?? 'CNY' }}</div></div>
            <div class="desc-item"><div class="desc-label">申请人</div><div class="desc-value">{{ currentRecord.empNo }}</div></div>
            <div class="desc-item"><div class="desc-label">总金额</div><div class="desc-value">¥{{ currentRecord.totalAmount?.toLocaleString() }}</div></div>
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">备注</div><div class="desc-value">{{ currentRecord.remark || '—' }}</div></div>
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">提交时间</div><div class="desc-value">{{ currentRecord.createdAt }}</div></div>
          </div>

          <div v-if="currentRecord.items?.length" style="margin-top:8px">
            <div style="font-weight:600;margin-bottom:8px">费用明细</div>
            <table>
              <thead>
                <tr>
                  <th style="width:100px">费用类型</th>
                  <th style="width:100px">金额</th>
                  <th style="width:140px">发票号</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in currentRecord.items" :key="idx">
                  <td>{{ item.expenseType }}</td>
                  <td>{{ item.amount }}</td>
                  <td>{{ item.invoiceNo }}</td>
                  <td class="truncate" style="max-width:200px">{{ item.description }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listReimbursement, getReimbursementDetail, approveReimbursement, rejectReimbursement, createReimbursement } from '@/api/expense'

const loading = ref(false)
const saving = ref(false)
const addVisible = ref(false)
const detailVisible = ref(false)
const currentRecord = ref<any>(null)
const currentPage = ref(1)
const pageSize = 10

const searchForm = reactive({ status: '' as string, empNo: '' })

type FeeItem = { expenseType: string; amount: number; invoiceNo: string; description: string }
const addForm = reactive({
  title: '', reportType: 'REIMBURSEMENT', currency: 'CNY', empNo: '', remark: '',
  totalAmount: 0,
  items: [{ expenseType: '', amount: 0, invoiceNo: '', description: '' }] as FeeItem[],
})

function recalcTotal() {
  addForm.totalAmount = addForm.items.reduce((s, i) => s + (i.amount || 0), 0)
}
function addItem() {
  addForm.items.push({ expenseType: '', amount: 0, invoiceNo: '', description: '' })
}
function removeItem(idx: number) {
  addForm.items.splice(idx, 1)
  recalcTotal()
}

const statusBadge: Record<string, string> = { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red' }
const reportTypeBadge: Record<string, string> = { REIMBURSEMENT: 'badge-blue', ADVANCE: 'badge-gold', SETTLEMENT: 'badge-green' }
const reportTypeLabel: Record<string, string> = { REIMBURSEMENT: '费用报销', ADVANCE: '预支借款', SETTLEMENT: '借款结算' }

const tableData = ref<any[]>([])
const totalPages = computed(() => Math.ceil(tableData.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return tableData.value.slice(start, start + pageSize)
})

async function fetchList() {
  loading.value = true
  try {
    const res = await listReimbursement({ page: 1, size: 20, ...searchForm })
    tableData.value = (res as any)?.records ?? []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { loading.value = false }
}
function resetSearch() { Object.assign(searchForm, { status: '', empNo: '' }); fetchList() }

function openAdd() {
  Object.assign(addForm, { title: '', reportType: 'REIMBURSEMENT', currency: 'CNY', empNo: '', remark: '', totalAmount: 0 })
  addForm.items = [{ expenseType: '', amount: 0, invoiceNo: '', description: '' }]
  addVisible.value = true
}
async function openDetail(record: any) {
  try {
    const res = await getReimbursementDetail(record.id)
    currentRecord.value = (res as any) ?? record
  } catch { currentRecord.value = record }
  detailVisible.value = true
}
async function handleAdd() {
  if (!addForm.title || !addForm.empNo) {
    toast.error('请填写必填项')
    return
  }
  if (!addForm.items.some(i => i.expenseType && i.amount > 0)) {
    toast.warning('请至少填写一条有效的费用明细')
    return
  }
  saving.value = true
  try {
    await createReimbursement({ ...addForm })
    toast.success('报销申请提交成功')
    addVisible.value = false
    fetchList()
  } catch {
    toast.error('提交失败，请检查网络或重试')
  } finally { saving.value = false }
}
function confirmApprove(record: any) {
  if (confirm('确认审批通过？')) handleApprove(record)
}
function confirmReject(record: any) {
  if (confirm('确认驳回？')) handleReject(record)
}
async function handleApprove(record: any) {
  try {
    await approveReimbursement(record.id)
    record.status = 'APPROVED'
    toast.success('已审批通过')
  } catch { toast.error('审批失败，请重试') }
}
async function handleReject(record: any) {
  try {
    await rejectReimbursement(record.id)
    record.status = 'REJECTED'
    toast.success('已驳回')
  } catch { toast.error('驳回操作失败，请重试') }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
</style>
