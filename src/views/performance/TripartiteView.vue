<template>
  <div class="page-container">
    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>三方独立评估说明</strong>
      <div style="font-size:12px;margin-top:4px">业务维（直属上级）/ 组织维（HRBP）/ 底线维（行政主管）三方互不可见，独立打分。综合分 = 业务维×0.6 + 组织维×0.3 + 底线维×0.1。Day 8 自动锁定，锁定后不可修改。</div>
    </div>

    <!-- 当前评估身份 -->
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">评估周期</label>
          <select v-model="cycle" style="width:180px">
            <option value="2026Q1">2026年Q1（进行中）</option>
            <option value="2025Q4">2025年Q4（已锁定）</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">当前角色</label>
          <div style="display:flex;gap:0;border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">
            <button v-for="opt in roleOptions" :key="opt.value"
              :class="['role-btn', { active: evaluatorRole === opt.value }]"
              @click="evaluatorRole = opt.value; switchRole()">
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px">
      <!-- 评分列表 -->
      <div class="card">
        <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
          <span>{{ roleLabel }}评分面板</span>
          <div style="display:flex;gap:8px;align-items:center">
            <span :class="'badge-' + dayInfo.badge">{{ dayInfo.text }}</span>
            <button class="btn btn-sm btn-primary" @click="saveDraft">暂存</button>
            <button class="btn btn-sm btn-primary" @click="submitScores" :disabled="isLocked || submitting">
              {{ submitting ? '提交中...' : isLocked ? '已锁定' : '提交评分' }}
            </button>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th style="width:90px">员工标识</th>
                <th>部门</th>
                <th style="width:120px">评分（0-100）</th>
                <th>评语</th>
                <th style="width:80px">自评</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in scoreList" :key="record.empNo">
                <td>{{ record.empNo }}</td>
                <td>{{ record.dept }}</td>
                <td>
                  <input type="number" v-model.number="record.score" min="0" max="100" :disabled="isLocked"
                    :class="{ 'input-warning': record.score !== null && record.score < 60 }"
                    style="width:80px" />
                </td>
                <td>
                  <input type="text" v-model="record.comment" :disabled="isLocked"
                    placeholder="定性评语（不含工号/分数）" style="font-size:12px" />
                </td>
                <td>
                  <button class="btn btn-sm" @click="viewSelfEval(record)" style="font-size:12px">查看自评</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <!-- 分差熔断预警 -->
      <div>
        <div class="card" style="margin-bottom:16px">
          <div class="card-title">极端分差监控</div>
          <div class="alert alert-error" style="margin-bottom:12px">
            <strong>熔断规则</strong>
            <div style="font-size:12px;margin-top:4px">|B-O|>=60分时，综合分自动冻结，触发合规审查工单，8天审查期限。</div>
          </div>
          <div v-for="item in alertList" :key="item.empName"
            style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
            <div>
              <div style="font-weight:600;font-size:13px">{{ item.empName }}</div>
              <div style="font-size:12px;color:var(--text2)">
                业务维:{{ item.biz }} / 组织维:{{ item.org }} / 差值:<span style="color:#ff4d4f;font-weight:700">{{ Math.abs(item.biz - item.org) }}</span>
              </div>
            </div>
            <span class="badge-red">已熔断</span>
          </div>
        </div>
        <div class="card">
          <div class="card-title">评分进度</div>
          <div v-for="item in progressList" :key="item.label" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;margin-bottom:4px">
              <span style="font-size:13px">{{ item.label }}</span>
              <span style="font-size:12px;color:#999">{{ item.done }}/{{ item.total }}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill"
                :style="{ width: Math.round(item.done / item.total * 100) + '%', background: item.done === item.total ? 'var(--green)' : 'var(--primary)' }">
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 自评查看弹窗 -->
    <div v-if="selfEvalVisible" class="modal-overlay" @click.self="selfEvalVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          <span>{{ currentEmp?.empName }} 的员工自评</span>
          <button class="btn btn-sm" @click="selfEvalVisible = false">&times;</button>
        </div>
        <div class="descriptions" style="grid-template-columns:1fr">
          <div class="desc-item">
            <div class="desc-label">本期亮点</div>
            <div class="desc-value">{{ currentEmp?.highlights }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">本期挑战</div>
            <div class="desc-value">{{ currentEmp?.challenges }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">下期重点</div>
            <div class="desc-value">{{ currentEmp?.nextFocus }}</div>
          </div>
        </div>
        <div class="alert alert-info" style="margin-top:12px">
          自评内容已屏蔽工号和分数信息
        </div>
        <div class="modal-footer">
          <button class="btn" @click="selfEvalVisible = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'

const cycle = ref('2026Q1')
const evaluatorRole = ref('BIZ')
const submitting = ref(false)
const isLocked = ref(false)
const selfEvalVisible = ref(false)
const currentEmp = ref<any>(null)

const roleOptions = [
  { value: 'BIZ', label: '业务维（直属上级）' },
  { value: 'ORG', label: '组织维（HRBP）' },
  { value: 'ADMIN', label: '底线维（行政主管）' },
]

const roleLabel = computed(() => ({ BIZ: '业务维（直属上级，权重60%）', ORG: '组织维（HRBP，权重30%）', ADMIN: '底线维（行政主管，权重10%）' }[evaluatorRole.value] || ''))
const dayInfo = computed(() => ({ badge: 'blue', text: 'Day 3 / Day 8锁定' }))

const progressList = ref([
  { label: '业务维', done: 6, total: 10 },
  { label: '组织维', done: 4, total: 10 },
  { label: '底线维', done: 8, total: 10 },
])

const alertList = ref([
  { empName: '花名：朝霞', biz: 90, org: 25 },
])

const scoreList = ref([
  { empNo: '***01', empName: '花名已隐去', dept: '技术中心', score: 88, comment: '', submitted: false },
  { empNo: '***02', empName: '花名已隐去', dept: '产品中心', score: 75, comment: '', submitted: false },
  { empNo: '***03', empName: '花名已隐去', dept: '运营序列', score: 62, comment: '', submitted: false },
  { empNo: '***04', empName: '花名已隐去', dept: '行政综合', score: 92, comment: '', submitted: false },
  { empNo: '***05', empName: '花名已隐去', dept: '技术中心', score: null, comment: '', submitted: false },
])

function switchRole() { toast.info('已切换评分视角，各维度评分相互隔离') }
function saveDraft() { toast.success('评分草稿已保存') }
function viewSelfEval(record: any) {
  currentEmp.value = { empName: record.empNo, highlights: '完成了核心模块重构，性能提升30%', challenges: '跨部门协作沟通效率有待提升', nextFocus: '深入AI工具在研发流程中的应用探索' }
  selfEvalVisible.value = true
}
function submitScores() {
  const unscored = scoreList.value.filter(r => r.score === null)
  if (unscored.length > 0) { toast.error(`还有 ${unscored.length} 名员工未评分`); return }
  submitting.value = true
  setTimeout(() => { submitting.value = false; toast.success('评分已提交，等待其他维度完成后自动计算综合分') }, 900)
}
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-info { background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-border); }
.alert-error { background: var(--red-light); color: var(--red); border: 1px solid var(--red-border); }
.input-warning { border-color: var(--gold) !important; }
.role-btn {
  padding: 6px 14px;
  font-size: 12px;
  border: none;
  background: var(--bg2);
  color: var(--text2);
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.role-btn:not(:last-child) { border-right: 1px solid var(--border); }
.role-btn.active {
  background: var(--primary);
  color: #fff;
}
.role-btn:hover:not(.active) {
  background: var(--bg3);
}
</style>
