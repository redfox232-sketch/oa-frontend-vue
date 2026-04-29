<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
        <span>员工自评</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span :class="'badge-' + deadlineTag.badge">截止：Day 6（{{ deadlineTag.text }}）</span>
          <select v-model="cycle" style="width:160px">
            <option value="2026Q1">2026年Q1</option>
            <option value="2025Q4">2025年Q4</option>
          </select>
        </div>
      </div>

      <div class="alert alert-warning" style="margin-bottom:20px">
        <strong>自评填写须知</strong>
        <div style="font-size:12px;margin-top:4px">①自评为纯文本，禁止填写工号或分数；②内容仅供评分方参考，不计入综合分（自评权重永久锁定为0%）；③每项不少于100字；④Day 6 23:59截止，逾期视为弃权。</div>
      </div>

      <form @submit.prevent="handleSubmit">
        <div class="form-group" style="margin-bottom:16px">
          <label>本期亮点 <span class="text-red" v-if="errors.highlights">*{{ errors.highlights }}</span></label>
          <textarea v-model="form.highlights" rows="5"
            placeholder="描述本评估周期内的主要工作成果和亮点（不要填写工号或具体分数）"
            maxlength="800"></textarea>
          <div class="char-count">{{ form.highlights.length }} / 800</div>
        </div>
        <div class="form-group" style="margin-bottom:16px">
          <label>本期挑战 <span class="text-red" v-if="errors.challenges">*{{ errors.challenges }}</span></label>
          <textarea v-model="form.challenges" rows="5"
            placeholder="描述本期遇到的挑战和困难，以及如何应对"
            maxlength="800"></textarea>
          <div class="char-count">{{ form.challenges.length }} / 800</div>
        </div>
        <div class="form-group" style="margin-bottom:16px">
          <label>下期重点 <span class="text-red" v-if="errors.nextFocus">*{{ errors.nextFocus }}</span></label>
          <textarea v-model="form.nextFocus" rows="5"
            placeholder="描述下个评估周期的重点工作方向和目标"
            maxlength="800"></textarea>
          <div class="char-count">{{ form.nextFocus.length }} / 800</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="submit" class="btn btn-primary" :disabled="isSubmitted || submitting">
            {{ submitting ? '提交中...' : isSubmitted ? '已提交' : '提交自评' }}
          </button>
          <button type="button" class="btn" @click="saveDraft" :disabled="isSubmitted">保存草稿</button>
          <span v-if="isSubmitted" class="badge-green" style="margin-left:12px">自评已于 2026-04-10 16:32 提交</span>
        </div>
      </form>
    </div>

    <!-- 历史自评 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">历史自评记录</div>
      <div v-for="h in historyList" :key="h.cycle" class="history-block">
        <div class="history-header" @click="h.expanded = !h.expanded" style="cursor:pointer">
          <span style="font-weight:600">{{ h.cycle }} — 综合分：{{ h.finalScore }} ({{ h.grade }})</span>
          <span style="font-size:12px;color:var(--text2)">{{ h.expanded ? '收起' : '展开' }}</span>
        </div>
        <div v-if="h.expanded" class="descriptions" style="margin-top:12px">
          <div class="desc-item">
            <div class="desc-label">亮点</div>
            <div class="desc-value">{{ h.highlights }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">挑战</div>
            <div class="desc-value">{{ h.challenges }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">下期重点</div>
            <div class="desc-value">{{ h.nextFocus }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { toast } from '@/utils/toast'

const cycle = ref('2026Q1')
const submitting = ref(false)
const isSubmitted = ref(false)
const deadlineTag = ref({ badge: 'blue', text: '2026-04-15 23:59' })

const form = reactive({ highlights: '', challenges: '', nextFocus: '' })
const errors = reactive({ highlights: '', challenges: '', nextFocus: '' })

const historyList = ref([
  { cycle: '2025年Q4', finalScore: 88.5, grade: 'A', highlights: '主导完成OA系统前端重构，减少40%代码量...', challenges: '前期需求变更频繁，需求管理有待提升...', nextFocus: 'Q1将深入组件库建设，提升团队研发效率...', expanded: false },
  { cycle: '2025年Q3', finalScore: 91.2, grade: 'S', highlights: '完成三个核心功能模块的独立设计与实现...', challenges: '跨时区协作效率有待提升...', nextFocus: '专注性能优化和监控体系建设...', expanded: false },
])

function validate(): boolean {
  let valid = true
  errors.highlights = ''
  errors.challenges = ''
  errors.nextFocus = ''
  if (form.highlights.length < 100) { errors.highlights = '亮点描述不少于100字'; valid = false }
  if (form.challenges.length < 100) { errors.challenges = '挑战描述不少于100字'; valid = false }
  if (form.nextFocus.length < 100) { errors.nextFocus = '下期重点不少于100字'; valid = false }
  return valid
}

function saveDraft() { toast.success('草稿已保存') }
async function handleSubmit() {
  if (!validate()) return
  // 简单检查是否包含违禁词
  const text = form.highlights + form.challenges + form.nextFocus
  if (/L\d{3,}|[0-9]{2,3}分/.test(text)) { toast.error('自评内容不得包含工号或评分数字，请修改'); return }
  submitting.value = true
  setTimeout(() => { submitting.value = false; isSubmitted.value = true; toast.success('自评已提交') }, 800)
}
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-warning { background: var(--gold-light); color: var(--gold2); border: 1px solid var(--gold-border); }
.char-count { font-size: 11px; color: var(--text2); text-align: right; margin-top: 4px; }
.history-block {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}
.history-block:last-child { border-bottom: none; }
.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
