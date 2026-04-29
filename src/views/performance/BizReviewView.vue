<template>
  <div class="page-container">
    <!-- 周期+搜索 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">评估周期</label>
          <select v-model="cycle" style="width:200px">
            <option value="2026-04">2026年04月</option>
            <option value="2026-03">2026年03月</option>
          </select>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">我的角色</label>
          <span :style="{ background: roleTagColor, color: '#fff', padding: '4px 10px', borderRadius: '4px', fontSize: '13px' }">
            {{ currentPositionCode }} · {{ currentRoleName }}
          </span>
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <label style="margin:0;white-space:nowrap">权限层级</label>
          <span class="badge-purple">{{ permLabel }}</span>
        </div>
      </div>
    </div>

    <!-- 权限说明 -->
    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>F3月度业务评语 · 6-3-1三方独立评估</strong>
      <div style="font-size:12px;margin-top:4px">{{ permDesc }}</div>
    </div>

    <div style="display:grid;grid-template-columns:5fr 3fr;gap:16px">
      <!-- 左：评估列表 -->
      <div class="card">
        <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
          <span>{{ cycle }} 月度业务评语</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="badge-green">业务×0.6</span>
            <span class="badge-blue">组织×0.3</span>
            <span class="badge-gold">底线×0.1</span>
            <span class="badge-red" v-if="selfScoreLocked">自评 0% · 永久锁死</span>
          </div>
        </div>

        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th style="width:80px">花名</th>
                <th style="width:100px">部门</th>
                <th style="width:60px">职级</th>
                <th style="width:200px">自评内容</th>
                <th v-if="canComment" style="width:160px">上级评语</th>
                <th v-if="canScore" style="width:180px">三维评分</th>
                <th v-if="canScore" style="width:100px">F3综合分</th>
                <th v-if="canOverride" style="width:160px">L5覆盖等级</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in evalList" :key="record.id">
                <td>{{ record.flowerName }}</td>
                <td>{{ record.dept }}</td>
                <td>{{ record.level }}</td>
                <!-- 自评文字（所有人可写） -->
                <td>
                  <textarea v-model="record.selfText" rows="2" maxlength="500"
                    placeholder="自评内容（至少100字）"
                    :class="{ 'input-error': record.selfText && record.selfText.length < 100 }"></textarea>
                  <div class="char-count">{{ record.selfText?.length || 0 }} / 500</div>
                  <div v-if="record.selfText && record.selfText.length < 100" style="color:#ff4d4f;font-size:11px">
                    自评至少100字（当前 {{ record.selfText.length }} 字）
                  </div>
                </td>
                <!-- 评语（L2A1+才可见填写） -->
                <td v-if="canComment">
                  <textarea v-model="record.comment" rows="2" placeholder="填写评语"></textarea>
                </td>
                <!-- 三维评分（L3A1+才可见） -->
                <td v-if="canScore">
                  <div style="display:flex;gap:8px;flex-direction:column">
                    <div>
                      <span style="font-size:11px;color:#666">业务(×0.6)</span>
                      <input type="number" v-model.number="record.bizScore" min="0" max="100" step="0.1"
                        style="width:70px;margin-left:6px" />
                    </div>
                    <div>
                      <span style="font-size:11px;color:#666">组织(×0.3)</span>
                      <input type="number" v-model.number="record.orgScore" min="0" max="100" step="0.1"
                        style="width:70px;margin-left:6px" />
                    </div>
                    <div>
                      <span style="font-size:11px;color:#666">底线(×0.1)</span>
                      <input type="number" v-model.number="record.baseScore" min="0" max="100" step="0.1"
                        style="width:70px;margin-left:6px" />
                    </div>
                  </div>
                </td>
                <!-- 综合分（系统计算，自评权重=0%） -->
                <td v-if="canScore">
                  <template v-if="record.bizScore">
                    <div :style="{ color: compositeColor(calcComposite(record)), fontSize: '16px', fontWeight: 700 }">
                      {{ calcComposite(record).toFixed(1) }}分
                    </div>
                    <div style="font-size:10px;color:#999">自评权重：0%（锁死）</div>
                  </template>
                  <span v-else style="color:#bbb">—</span>
                </td>
                <!-- L5等级覆盖 -->
                <td v-if="canOverride">
                  <select v-model="record.overrideGrade" style="width:90px">
                    <option value="">系统值</option>
                    <option value="S">S 优秀</option>
                    <option value="A">A 良好</option>
                    <option value="B">B 待改进</option>
                  </select>
                  <input v-if="record.overrideGrade" type="text" v-model="record.overrideReason"
                    placeholder="覆盖原因（必填，写入审计）" style="margin-top:4px" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="margin-top:16px;text-align:right">
          <button class="btn btn-primary" :disabled="!canSubmit" @click="submitEval">
            提交评估
          </button>
        </div>
      </div>

      <!-- 右：规则说明 -->
      <div>
        <!-- 权限矩阵 -->
        <div class="card" style="margin-bottom:12px">
          <div class="card-title">阶梯式权限矩阵</div>
          <div v-for="item in permMatrix" :key="item.role" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
            <span :class="'badge-' + item.badge">{{ item.role }}</span>
            <span style="font-size:12px">{{ item.perms }}</span>
          </div>
        </div>

        <!-- 死令 -->
        <div class="card" style="background:#fff7e6">
          <div class="card-title">死令（不可绕过）</div>
          <div v-for="(item, i) in deadlines" :key="i" style="display:flex;align-items:flex-start;gap:8px;padding:4px 0">
            <span class="badge-red" style="flex-shrink:0">死令</span>
            <span style="font-size:12px">{{ item }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'
import { useAuthStore } from '@/store/auth'

const authStore = useAuthStore()
const cycle = ref('2026-04')

// 角色信息（来自 authStore，此处 Demo 用固定值）
const currentPositionCode = ref(authStore.positionCode || 'Y-L4A1')
// 简单解析层级数字
const gradeLevel = computed(() => {
  const m = currentPositionCode.value.match(/L(\d)/)
  return m ? parseInt(m[1]) : 1
})
const seqType = computed(() => {
  const code = currentPositionCode.value
  if (code.startsWith('Z')) return 'Z'
  if (code.startsWith('J')) return 'J'
  if (code === 'L6') return 'L6'
  return 'Y'
})
const roleTagColor = computed(() => {
  if (seqType.value === 'Z') return '#3b82f6'
  if (seqType.value === 'J') return '#f97316'
  if (seqType.value === 'L6') return '#ef4444'
  return '#f59e0b'
})
const currentRoleName = ref('业务GM')

// 权限判断（基于 gradeLevel + 岗位线）
const isL2A1Plus = computed(() => {
  const code = currentPositionCode.value
  return gradeLevel.value >= 2 && !code.includes('L2A2')
})
const canComment = computed(() => isL2A1Plus.value)
const canScore = computed(() => {
  const code = currentPositionCode.value
  return gradeLevel.value >= 3 && !code.includes('L3A2')
})
const canOverride = computed(() => gradeLevel.value >= 5)
const selfScoreLocked = true // 自评权重始终锁死为0%

const permLabel = computed(() => {
  if (canOverride.value) return 'L5+ · 覆盖权'
  if (canScore.value) return 'L3A1+ · 三维评分权'
  if (canComment.value) return 'L2A1+ · 评语权'
  return 'L1/L2A2/L3A2 · 仅自评'
})

const permDesc = computed(() =>
  `当前权限：${permLabel.value}。F3综合分 = 业务×0.6 + 组织×0.3 + 底线×0.1，自评权重永久锁死为0%。`
)

const permMatrix = [
  { role: 'L1 / L2A2 / L3A2', perms: '仅自评文字', badge: 'gray' },
  { role: 'L2A1', perms: '自评文字 + 评语', badge: 'blue' },
  { role: 'L3A1+ / L4 / L5', perms: '自评 + 评语 + 三维评分', badge: 'green' },
  { role: 'L5 CEO', perms: '以上全部 + 覆盖系统等级（须留审计）', badge: 'gold' },
]

const deadlines = [
  '自评权重绝对锁死为0%，五道防线（API/服务/实体/数据库/审计）',
  'SELF_SCORE_INJECTION_FORBIDDEN：自评分数不得注入综合分计算',
  'L5覆盖等级须填写 gradeOverrideReason，自动写入审计日志',
  '三方评分相互隔离，评分前不可查看他人评分（SCORE_ISOLATION_VIOLATION）',
  '非直属下属评分返回 NOT_DIRECT_REPORT',
]

// 示例数据
const evalList = ref([
  { id: 1, empNo: 'L001', flowerName: '晨光', dept: '技术中心', level: 'P5', selfText: '', comment: '', bizScore: null, orgScore: null, baseScore: null, overrideGrade: '', overrideReason: '' },
  { id: 2, empNo: 'L002', flowerName: '破晓', dept: '产品中心', level: 'P4', selfText: '', comment: '', bizScore: null, orgScore: null, baseScore: null, overrideGrade: '', overrideReason: '' },
  { id: 3, empNo: 'L003', flowerName: '星辰', dept: '运营序列', level: 'P3', selfText: '', comment: '', bizScore: null, orgScore: null, baseScore: null, overrideGrade: '', overrideReason: '' },
])

function calcComposite(record: any): number {
  const biz = record.bizScore ?? 0
  const org = record.orgScore ?? 0
  const base = record.baseScore ?? 0
  return biz * 0.6 + org * 0.3 + base * 0.1
}

function compositeColor(score: number) {
  if (score >= 85) return '#52c41a'
  if (score >= 70) return '#1677ff'
  if (score >= 60) return '#faad14'
  return '#ff4d4f'
}

const canSubmit = computed(() => {
  return evalList.value.every(r => r.selfText && r.selfText.length >= 100)
})

function submitEval() {
  // 校验L5覆盖必须填原因
  const missingReason = evalList.value.some(r => r.overrideGrade && !r.overrideReason)
  if (missingReason) {
    toast.error('覆盖等级时必须填写覆盖原因（写入审计日志）')
    return
  }
  if (confirm('确认提交月度业务评语？提交后数据锁定，自评分数不会进入综合分计算。')) {
    toast.success('F3月度业务评语已提交')
  }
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
.input-error { border-color: var(--red) !important; }
.char-count { font-size: 11px; color: var(--text2); text-align: right; margin-top: 2px; }
</style>
