<template>
  <div class="page-container">
    <!-- 统计摘要 -->
    <div class="stats-row" style="margin-bottom:16px">
      <div class="card stat-card">
        <div class="stat-label">评估总人数</div>
        <div class="stat-value">{{ stats.total ?? '—' }}</div>
      </div>
      <div
        v-for="item in stats.gradeDistribution ?? []"
        :key="item.grade"
        class="card stat-card"
        :class="'grade-' + item.grade.replace('+', 'plus')"
      >
        <div class="stat-label">{{ item.grade }} 档</div>
        <div class="stat-value">{{ item.cnt }}</div>
      </div>
    </div>

    <!-- 搜索 + 表格 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">高潜力人才库（S / A+）</span>
        <div style="display:flex;gap:8px;align-items:center">
          <input
            v-model="searchKw"
            type="text"
            placeholder="搜索花名 / 工号"
            style="width:200px"
          />
          <button class="btn btn-sm" @click="fetchAll">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>花名</th>
            <th>工号</th>
            <th>部门</th>
            <th>职级</th>
            <th style="width:80px">绩效档</th>
            <th style="width:100px">综合得分</th>
            <th style="width:80px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filteredList" :key="row.empId">
            <td><span class="avatar-dot">{{ (row.flowerName ?? String(row.empId)).charAt(0) }}</span> {{ row.flowerName ?? '—' }}</td>
            <td>{{ row.empNo ?? row.empId }}</td>
            <td>{{ row.deptName ?? '—' }}</td>
            <td>{{ row.gradeLevel ?? '—' }}</td>
            <td><span :class="gradeBadge(row.grade)">{{ row.grade }}</span></td>
            <td>{{ row.score != null ? Number(row.score).toFixed(1) : '—' }}</td>
            <td><a @click="openDetail(row)">档案</a></td>
          </tr>
          <tr v-if="filteredList.length === 0">
            <td colspan="7" class="empty-state">暂无高潜力人才数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 详情侧边面板 -->
    <div v-if="detail.visible" class="modal-overlay" @click.self="detail.visible = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-title">
          人才档案：{{ detail.emp?.flowerName ?? `员工#${detail.empId}` }}
          <span v-if="detail.emp" style="font-size:13px;color:#999;font-weight:400;margin-left:8px">
            {{ detail.emp.deptName }} · {{ detail.emp.gradeLevel }}
          </span>
        </div>

        <div v-if="detail.loading" style="padding:32px;text-align:center;color:#999">加载中...</div>
        <div v-else style="padding:16px 0">
          <!-- 绩效趋势 -->
          <div style="margin-bottom:20px">
            <div style="font-size:13px;font-weight:600;margin-bottom:8px">近期绩效得分</div>
            <div style="display:flex;gap:8px;align-items:flex-end;height:60px">
              <div
                v-for="(s, i) in detail.scoreHistory"
                :key="i"
                style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"
              >
                <div style="font-size:11px;font-weight:600" :style="{ color: scoreColor(s.finalScore ?? s.weightedScore) }">
                  {{ s.finalScore ?? s.weightedScore }}
                </div>
                <div
                  :style="{
                    width: '100%',
                    height: Math.max(8, ((s.finalScore ?? s.weightedScore ?? 0) / 100) * 48) + 'px',
                    background: scoreColor(s.finalScore ?? s.weightedScore),
                    borderRadius: '3px 3px 0 0',
                    opacity: 0.8,
                  }"
                />
                <div style="font-size:10px;color:#999">{{ s.grade ?? '' }}</div>
              </div>
              <div v-if="detail.scoreHistory.length === 0" style="color:#bbb;font-size:13px">暂无数据</div>
            </div>
          </div>

          <!-- 职级历史 -->
          <div>
            <div style="font-size:13px;font-weight:600;margin-bottom:8px">职级变动历史</div>
            <div v-if="detail.gradeHistory.length === 0" style="color:#bbb;font-size:13px">暂无记录</div>
            <table v-else style="font-size:12px">
              <thead>
                <tr>
                  <th>周期</th>
                  <th>变动类型</th>
                  <th>变动前</th>
                  <th>变动后</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="g in detail.gradeHistory" :key="g.id">
                  <td>{{ g.cycleId }}</td>
                  <td>{{ g.changeType ?? '—' }}</td>
                  <td>{{ g.fromGrade ?? '—' }}</td>
                  <td><span :class="gradeBadge(g.toGrade)">{{ g.toGrade ?? '—' }}</span></td>
                  <td>{{ g.remark ?? '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn" @click="detail.visible = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getHighPotentialTalent, getTalentStats, getTalentProfile, getTalentGradeHistory, getTalentScoreTrend } from '@/api/advanced'
import { getEmployeePage } from '@/api/hr'

const loading = ref(false)
const searchKw = ref('')
const list = ref<any[]>([])
const stats = ref<any>({ total: 0, gradeDistribution: [] })
const empMap = ref<Record<number, any>>({})

const detail = reactive({
  visible: false,
  loading: false,
  empId: 0,
  emp: null as any,
  scoreHistory: [] as any[],
  gradeHistory: [] as any[],
})

const filteredList = computed(() => {
  const kw = searchKw.value.toLowerCase()
  if (!kw) return list.value
  return list.value.filter(r =>
    (r.flowerName ?? '').toLowerCase().includes(kw) ||
    String(r.empNo ?? r.empId).includes(kw)
  )
})

function gradeBadge(grade: string | undefined) {
  if (!grade) return 'badge-default'
  if (grade === 'S') return 'badge-purple'
  if (grade === 'A+' || grade === 'A') return 'badge-green'
  if (grade === 'B') return 'badge-blue'
  return 'badge-default'
}

function scoreColor(score: number | undefined) {
  if (!score) return '#d9d9d9'
  if (score >= 90) return '#722ed1'
  if (score >= 80) return '#52c41a'
  if (score >= 70) return '#1677ff'
  return '#faad14'
}

async function fetchAll() {
  loading.value = true
  try {
    const [talentRes, statsRes, empRes] = await Promise.all([
      getHighPotentialTalent({ size: 100 }) as Promise<any>,
      getTalentStats() as Promise<any>,
      getEmployeePage({ size: 500 }) as Promise<any>,
    ])

    // Build employee lookup map
    const empList: any[] = empRes?.records ?? []
    empMap.value = {}
    for (const e of empList) {
      empMap.value[e.id] = e
    }

    // Merge high-potential with employee data
    const raw: any[] = Array.isArray(talentRes) ? talentRes : (talentRes?.records ?? [])
    list.value = raw.map(r => ({
      ...r,
      ...empMap.value[r.empId],
      empId: r.empId,
      grade: r.grade,
      score: r.score,
    }))

    stats.value = statsRes ?? { total: 0, gradeDistribution: [] }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function openDetail(row: any) {
  detail.empId = row.empId
  detail.emp = empMap.value[row.empId] ?? null
  detail.scoreHistory = []
  detail.gradeHistory = []
  detail.visible = true
  detail.loading = true
  try {
    const [scores, grades] = await Promise.all([
      getTalentScoreTrend(row.empId) as Promise<any>,
      getTalentGradeHistory(row.empId) as Promise<any>,
    ])
    detail.scoreHistory = Array.isArray(scores) ? scores.slice().reverse() : []
    detail.gradeHistory = Array.isArray(grades) ? grades : []
  } catch {
    // silently fail — show empty state
  } finally {
    detail.loading = false
  }
}

onMounted(fetchAll)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }

.stats-row { display: flex; gap: 12px; flex-wrap: wrap; }
.stat-card { flex: 1; min-width: 100px; padding: 16px; text-align: center; }
.stat-label { font-size: 12px; color: #888; margin-bottom: 4px; }
.stat-value { font-size: 28px; font-weight: 700; color: #1a1a1a; }
.grade-S .stat-value { color: #722ed1; }
.grade-Aplus .stat-value { color: #52c41a; }
.grade-A .stat-value { color: #52c41a; }
.grade-B .stat-value { color: #1677ff; }
.grade-C .stat-value { color: #ff4d4f; }

.avatar-dot {
  display: inline-flex;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #1677ff;
  color: #fff;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  margin-right: 4px;
  vertical-align: middle;
}

.badge-purple {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  background: #f9f0ff;
  color: #722ed1;
  border: 1px solid #d3adf7;
}
</style>
