<template>
  <!-- #39 L6汇率手动覆盖 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-weight:600;font-size:15px">L6汇率手动覆盖</span>
        <span class="badge-red">高风险操作</span>
        <span class="badge-orange">仅主备源均不可用时使用</span>
      </div>
    </div>

    <div class="card">
      <div class="card-header">覆盖汇率（写入 exchange_rate_lock）</div>
      <div class="card-body">
        <div class="alert alert-warning" style="margin-bottom:24px">
          <strong>使用须知</strong>
          <p>本操作将以 source=MANUAL 写入汇率锁定表，并同步记录 J1 高风险审计日志。如主备汇率源仍可用，系统将拒绝操作（除非勾选强制覆盖）。</p>
        </div>

        <form @submit.prevent style="max-width:480px">
          <div class="form-group">
            <label>锁定月份 (yyyy-MM) <span style="color:red">*</span></label>
            <input v-model="form.lockMonth" placeholder="2026-04" style="width:200px" />
          </div>
          <div class="form-group">
            <label>目标币种 <span style="color:red">*</span></label>
            <select v-model="form.currency" style="width:200px">
              <option value="">选择币种</option>
              <option value="CNY">CNY 人民币</option>
              <option value="USDT">USDT</option>
              <option value="SGD">SGD 新加坡元</option>
              <option value="USD">USD 美元</option>
              <option value="THB">THB 泰铢</option>
              <option value="MYR">MYR 马来西亚林吉特</option>
              <option value="IDR">IDR 印尼盾</option>
            </select>
          </div>
          <div class="form-group">
            <label>USDT 兑换汇率 <span style="color:red">*</span></label>
            <input type="number" v-model.number="form.rate" step="0.0001" min="0" style="width:200px" placeholder="0.000000" />
          </div>
          <div class="form-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="form.forceOverride" />
              <span style="color:#cf1322">强制覆盖（跳过主备源可用性检查，需额外权限）</span>
            </label>
          </div>

          <div class="form-group" style="display:flex;gap:8px">
            <button class="btn btn-red" @click="confirmOverride" :disabled="submitting">
              {{ submitting ? '提交中...' : '提交覆盖' }}
            </button>
            <button class="btn" type="button" @click="resetForm">重置</button>
          </div>
        </form>

        <!-- 操作结果 -->
        <template v-if="lastResult">
          <div style="border-top:1px solid var(--border);margin:24px 0"></div>
          <div style="text-align:center;padding:24px 0">
            <div style="font-size:48px;margin-bottom:12px">✅</div>
            <div style="font-size:18px;font-weight:600;margin-bottom:8px">汇率覆盖成功</div>
            <div style="color:#8c8c8c">{{ lastResult.lockMonth }} {{ lastResult.currency }} = {{ lastResult.rate }} USDT（已写入 J1 审计日志）</div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { toast } from '@/utils/toast'
import axios from 'axios'

const submitting = ref(false)
const lastResult = ref<any>(null)

const form = reactive({
  lockMonth: '',
  currency: '',
  rate: null as number | null,
  forceOverride: false,
})

function confirmOverride() {
  if (!confirm('确认覆盖汇率？此操作将影响当月薪酬结算，写入不可逆。')) return
  submitOverride()
}

async function submitOverride() {
  if (!form.lockMonth || !form.currency || form.rate === null) {
    toast.warning('月份、币种、汇率均为必填')
    return
  }
  submitting.value = true
  try {
    await axios.post('/api/l6/special/exchange-rate/override', {
      lockMonth: form.lockMonth,
      currency: form.currency,
      rate: form.rate,
      forceOverride: form.forceOverride,
    })
    lastResult.value = { lockMonth: form.lockMonth, currency: form.currency, rate: form.rate }
    toast.success('汇率覆盖成功，J1审计日志已写入')
    resetForm()
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '覆盖失败')
  } finally {
    submitting.value = false
  }
}

function resetForm() {
  form.lockMonth = ''
  form.currency = ''
  form.rate = null
  form.forceOverride = false
}
</script>

<style scoped>
.page-container { padding: 0; }
.checkbox-label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
</style>
