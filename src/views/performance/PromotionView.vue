<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">发起晋升申请</div>
      <form @submit.prevent="handleSubmit">
        <div class="form-group" style="margin-bottom:16px">
          <label>申请类型</label>
          <div style="display:flex;gap:12px;flex-wrap:wrap">
            <label v-for="opt in promotionTypeOptions" :key="opt.value" style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--text3);margin:0">
              <input type="radio" v-model="form.promotionType" :value="opt.value" /> {{ opt.label }}
            </label>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:16px">
          <label>当前职级</label>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge-blue" style="font-size:16px;padding:4px 16px">P6</span>
            <span style="color:#999">-></span>
            <select v-model="form.targetLevel" style="width:120px">
              <option value="" disabled>目标职级</option>
              <option value="P7">P7</option>
              <option value="M1">M1（通道转换）</option>
            </select>
            <span v-if="errors.targetLevel" class="text-red" style="font-size:12px">{{ errors.targetLevel }}</span>
          </div>
        </div>

        <!-- 资格自检 -->
        <div class="form-group" style="margin-bottom:16px">
          <label>资格自检</label>
          <div class="card" style="background:var(--bg3);margin-bottom:0">
            <div v-for="item in eligibilityChecks" :key="item.label"
              style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
              <span v-if="item.passed" style="color:#52c41a;font-size:16px">&#10004;</span>
              <span v-else style="color:#ff4d4f;font-size:16px">&#10008;</span>
              <span :style="{ color: item.passed ? 'var(--text)' : '#ff4d4f' }">{{ item.label }}</span>
              <span style="color:#999;font-size:12px">{{ item.detail }}</span>
            </div>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:16px">
          <label>述职材料</label>
          <input type="file" @change="handleUpload" accept=".pptx,.pdf" />
          <div style="color:#999;font-size:12px;margin-top:4px">支持 .pptx / .pdf，最大50MB</div>
        </div>
        <div class="form-group" style="margin-bottom:16px">
          <label>AI效能证明</label>
          <input type="file" @change="handleAiUpload" accept=".pptx,.pdf,.doc,.docx" />
          <div style="color:#999;font-size:12px;margin-top:4px">晋升P7+/M2+必须提供AI效能证明材料</div>
        </div>
        <div class="form-group" style="margin-bottom:16px">
          <label>申请说明 <span v-if="errors.reason" class="text-red">{{ errors.reason }}</span></label>
          <textarea v-model="form.reason" rows="4" placeholder="说明晋升申请理由，包括主要贡献和成长" maxlength="500"></textarea>
          <div style="font-size:11px;color:var(--text2);text-align:right;margin-top:2px">{{ form.reason.length }} / 500</div>
        </div>

        <div class="form-group" style="margin-bottom:16px">
          <label>晋升流程</label>
          <div class="steps">
            <div v-for="(s, i) in flowSteps" :key="i" class="step" :class="{ active: i === 0 }">
              <span class="step-number">{{ i + 1 }}</span>
              <span>{{ s }}</span>
            </div>
          </div>
        </div>

        <div>
          <button type="submit" class="btn btn-primary" :disabled="!allEligible || submitting">
            {{ submitting ? '提交中...' : allEligible ? '提交晋升申请' : '资格未满足，无法提交' }}
          </button>
        </div>
      </form>
    </div>

    <!-- 晋升历史 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">晋升历史记录</div>
      <div class="timeline">
        <div v-for="h in promotionHistory" :key="h.date" class="timeline-item">
          <div class="timeline-dot" :style="{ background: h.dotColor }"></div>
          <div class="timeline-content">
            <div style="font-weight:600">{{ h.title }}</div>
            <div style="font-size:12px;color:#666">{{ h.date }} · {{ h.note }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { toast } from '@/utils/toast'

const submitting = ref(false)
const form = reactive({ promotionType: 'LEVEL_UP', targetLevel: '', reason: '' })
const errors = reactive({ targetLevel: '', reason: '' })

const promotionTypeOptions = [
  { value: 'LEVEL_UP', label: '职等晋升（如P5->P6）' },
  { value: 'GRADE_UP', label: '职级晋升（如P6A->P6B）' },
  { value: 'TRACK_CHANGE', label: '通道转换（P<->M）' },
]

const flowSteps = ['提交申请', '评审组审议', '全员公示7天', '薪酬调整']

const eligibilityChecks = ref([
  { label: '司龄要求', detail: '当前职级在级18个月 >= 12个月', passed: true },
  { label: '绩效要求', detail: '近2期绩效：S, A（需>=A）', passed: true },
  { label: '晋升频率', detail: '距上次晋升18个月（需>=12个月）', passed: true },
  { label: '比例限制', detail: 'P7当前占比8%（上限10%）', passed: true },
  { label: 'AI效能证明', detail: '晋升P7需提供，待上传', passed: false },
])

const allEligible = computed(() => eligibilityChecks.value.filter(c => !c.passed).length === 0)

const promotionHistory = ref([
  { date: '2024-07-01', title: 'P5 -> P6（职等晋升）', note: '评审通过，公示7天无异议', dotColor: '#52c41a' },
  { date: '2023-01-15', title: 'P4 -> P5（职等晋升）', note: '评审通过，公示7天无异议', dotColor: '#52c41a' },
  { date: '2022-03-01', title: '入职定级 P4', note: '初次定级', dotColor: '#1677ff' },
])

function handleUpload(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    eligibilityChecks.value[4].passed = true
  } else {
    eligibilityChecks.value[4].passed = false
  }
}
function handleAiUpload(_e: Event) {}

function validate(): boolean {
  let valid = true
  errors.targetLevel = ''
  errors.reason = ''
  if (!form.targetLevel) { errors.targetLevel = '请选择目标职级'; valid = false }
  if (form.reason.length < 50) { errors.reason = '申请说明不少于50字'; valid = false }
  return valid
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true
  setTimeout(() => { submitting.value = false; toast.success('晋升申请已提交，评审组将在10个工作日内完成审议') }, 900)
}
</script>

<style scoped>
.page-container { padding: 0; }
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
</style>
