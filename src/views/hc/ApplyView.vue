<template>
  <div class="page-container">
    <div class="layout-grid">
      <div class="layout-main">
        <div class="card">
          <div class="card-header"><span class="card-title">发起HC申请</span></div>
          <div style="padding:16px">
            <form @submit.prevent="handleSubmit">
              <div class="form-group">
                <label>申请部门 <span class="required">*</span></label>
                <select v-model="form.dept">
                  <option :value="undefined" disabled>请选择部门</option>
                  <option value="tech">技术中心</option>
                  <option value="product">产品中心</option>
                  <option value="ops">运营序列</option>
                  <option value="admin">行政综合</option>
                </select>
              </div>
              <div class="form-group">
                <label>序列 <span class="required">*</span></label>
                <div class="radio-group">
                  <label class="radio-label">
                    <input type="radio" v-model="form.seq" value="Z" />
                    <span class="badge-blue">Z序列</span>
                  </label>
                  <label class="radio-label">
                    <input type="radio" v-model="form.seq" value="Y" />
                    <span class="badge-gold">Y序列</span>
                  </label>
                  <label class="radio-label">
                    <input type="radio" v-model="form.seq" value="J" />
                    <span class="badge-green">J序列</span>
                  </label>
                </div>
              </div>
              <div class="form-group">
                <label>岗位名称 <span class="required">*</span></label>
                <input type="text" v-model="form.position" placeholder="如：高级前端工程师" />
              </div>
              <div class="form-group">
                <label>申请HC数量</label>
                <div style="display:flex;align-items:center;gap:8px">
                  <input type="number" v-model.number="form.count" min="1" max="10" style="width:120px" />
                  <span style="color:#999">当前空缺：{{ vacantCount }} 个</span>
                </div>
              </div>
              <div class="form-group">
                <label>目标职级</label>
                <select v-model="form.level">
                  <option :value="undefined" disabled>招聘职级</option>
                  <option value="P4">P4</option>
                  <option value="P5">P5</option>
                  <option value="P6">P6</option>
                  <option value="M1">M1</option>
                  <option value="M2">M2</option>
                </select>
              </div>
              <div class="form-group">
                <label>期望到岗日期</label>
                <input type="date" v-model="form.targetDate" />
              </div>
              <div class="form-group">
                <label>申请理由 <span class="required">*</span></label>
                <textarea v-model="form.reason" rows="4" placeholder="说明HC申请原因，包括业务需求、现有团队缺口等" maxlength="500"></textarea>
                <div style="text-align:right;font-size:12px;color:#999">{{ form.reason.length }}/500</div>
              </div>
              <div class="form-group">
                <label>审批路由</label>
                <div class="steps-horizontal">
                  <div class="step-h step-h-current">
                    <div class="step-h-dot"></div>
                    <div class="step-h-text">部门L5A1审批</div>
                  </div>
                  <div class="step-h-line"></div>
                  <div class="step-h step-h-wait">
                    <div class="step-h-dot"></div>
                    <div class="step-h-text">HRBP审核</div>
                  </div>
                  <div class="step-h-line"></div>
                  <div class="step-h step-h-wait">
                    <div class="step-h-dot"></div>
                    <div class="step-h-text">编制池扣减</div>
                  </div>
                </div>
              </div>
              <div class="form-group" style="padding-top:8px">
                <div style="display:flex;gap:8px">
                  <button class="btn btn-primary" type="submit" :disabled="submitting">
                    {{ submitting ? '提交中...' : '提交申请' }}
                  </button>
                  <button class="btn" type="button" @click="resetForm">重置</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div class="layout-side">
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><span class="card-title">HC申请记录</span></div>
          <table class="data-table data-table-sm">
            <thead>
              <tr>
                <th v-for="col in histCols" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in histData" :key="record.id">
                <td style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px">{{ record.position }}</td>
                <td>{{ record.count }}</td>
                <td>
                  <span :class="'badge-' + statusBadgeClass[record.status]">{{ statusText[record.status] }}</span>
                </td>
                <td>{{ record.date }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">编制池剩余</span></div>
          <ul class="simple-list">
            <li v-for="item in vacantList" :key="item.dept">
              <span>{{ item.dept }}</span>
              <span :class="item.vacant > 5 ? 'badge-green' : item.vacant > 0 ? 'badge-gold' : 'badge-red'">
                剩余 {{ item.vacant }} 个
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { toast } from '@/utils/toast'

const submitting = ref(false)
const vacantCount = ref(12)
const form = reactive({ dept: undefined as undefined | string, seq: 'Z', position: '', count: 1, level: undefined as undefined | string, targetDate: '', reason: '' })

const statusBadgeClass: Record<string, string> = { PENDING: 'blue', APPROVED: 'green', REJECTED: 'red' }
const statusText: Record<string, string> = { PENDING: '审批中', APPROVED: '已批准', REJECTED: '已拒绝' }

const histCols = [
  { title: '岗位', dataIndex: 'position', key: 'position' },
  { title: '数量', dataIndex: 'count', key: 'count', width: 50 },
  { title: '状态', key: 'status', width: 80 },
  { title: '日期', dataIndex: 'date', key: 'date', width: 100 },
]
const histData = ref([
  { id: 1, position: '高级前端工程师', count: 2, status: 'APPROVED', date: '2026-03-15' },
  { id: 2, position: '产品经理', count: 1, status: 'PENDING', date: '2026-04-08' },
  { id: 3, position: '运营专员', count: 3, status: 'REJECTED', date: '2026-03-28' },
])
const vacantList = ref([
  { dept: '技术中心', vacant: 2 },
  { dept: '产品中心', vacant: 10 },
  { dept: '运营序列', vacant: 10 },
  { dept: 'J业务用工', vacant: 23 },
])

function resetForm() {
  Object.assign(form, { dept: undefined, seq: 'Z', position: '', count: 1, level: undefined, targetDate: '', reason: '' })
}

async function handleSubmit() {
  // 手动表单验证
  if (!form.dept) { toast.warning('请选择部门'); return }
  if (!form.position) { toast.warning('请填写岗位名称'); return }
  if (!form.reason || form.reason.length < 20) { toast.warning('申请理由不少于20字'); return }

  submitting.value = true
  setTimeout(() => {
    submitting.value = false
    toast.success('HC申请已提交，等待L5A1审批')
  }, 900)
}
</script>

<style scoped>
.page-container {
  padding: 0;
}

.layout-grid {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 16px;
}

.layout-main {
  min-width: 0;
}

.layout-side {
  min-width: 0;
}

.radio-group {
  display: flex;
  gap: 16px;
  align-items: center;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.radio-label input[type="radio"] {
  margin: 0;
}

.steps-horizontal {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 8px 0;
}

.step-h {
  display: flex;
  align-items: center;
  gap: 6px;
}

.step-h-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #d9d9d9;
  background: #fff;
  flex-shrink: 0;
}

.step-h-current .step-h-dot {
  border-color: #1677ff;
  background: #1677ff;
}

.step-h-wait .step-h-dot {
  border-color: #d9d9d9;
}

.step-h-text {
  font-size: 13px;
  color: #666;
  white-space: nowrap;
}

.step-h-current .step-h-text {
  color: #1677ff;
  font-weight: 600;
}

.step-h-line {
  flex: 1;
  height: 2px;
  background: #e8e8e8;
  min-width: 24px;
  margin: 0 8px;
}

.data-table-sm {
  font-size: 13px;
}

.data-table-sm th,
.data-table-sm td {
  padding: 6px 10px;
}

.simple-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.simple-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid #f0f0f0;
}

.simple-list li:last-child {
  border-bottom: none;
}
</style>
