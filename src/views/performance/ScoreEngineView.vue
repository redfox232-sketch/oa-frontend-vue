<template>
  <div class="page-container">
    <!-- 当前配置展示 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-title">评分引擎配置</div>
      <div class="descriptions">
        <div class="desc-item">
          <span class="desc-label">评分周期</span>
          <span class="desc-value">{{ config.cycleName }}</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">F1 权重（业务主官）</span>
          <span class="desc-value">{{ config.weightF1 }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">F2 权重（HRBP）</span>
          <span class="desc-value">{{ config.weightF2 }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">F3 权重（行政）</span>
          <span class="desc-value">{{ config.weightF3 }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">A 等级分布比例</span>
          <span class="desc-value">{{ config.distA }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">B 等级分布比例</span>
          <span class="desc-value">{{ config.distB }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">C 等级分布比例</span>
          <span class="desc-value">{{ config.distC }}%</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">D 等级分布比例</span>
          <span class="desc-value">{{ config.distD }}%</span>
        </div>
      </div>
    </div>

    <!-- 运行面板 -->
    <div class="card">
      <div class="card-title">运行面板</div>
      <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:16px">
        <div class="form-group" style="flex:0 0 220px">
          <label>选择周期</label>
          <select v-model="selectedPeriod">
            <option value="2026Q1">2026年第一季度</option>
            <option value="2025Q4">2025年第四季度</option>
            <option value="2025Q3">2025年第三季度</option>
          </select>
        </div>
        <button class="btn btn-primary" :disabled="running" @click="handleRun">
          {{ running ? '运行中...' : '运行评分引擎' }}
        </button>
      </div>

      <div v-if="results.length === 0" class="empty-state">暂无运行结果，请选择周期后运行</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>工号</th>
              <th>姓名</th>
              <th>部门</th>
              <th>F1 分</th>
              <th>F2 分</th>
              <th>F3 分</th>
              <th>综合分</th>
              <th>等级</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in results" :key="r.empNo">
              <td>{{ r.empNo }}</td>
              <td>{{ r.name }}</td>
              <td>{{ r.dept }}</td>
              <td>{{ r.f1 }}</td>
              <td>{{ r.f2 }}</td>
              <td>{{ r.f3 }}</td>
              <td style="font-weight:600">{{ r.total }}</td>
              <td>
                <span :class="gradeClass(r.grade)">{{ r.grade }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getScoreEngineConfig, updateScoreEngineConfig, runScoreEngine } from '@/api/perf-ext'

const config = reactive({
  cycleName: '2026年第一季度',
  weightF1: 60,
  weightF2: 30,
  weightF3: 10,
  distA: 20,
  distB: 50,
  distC: 20,
  distD: 10,
})

const selectedPeriod = ref('2026Q1')
const running = ref(false)

interface ResultRow {
  empNo: string
  name: string
  dept: string
  f1: number
  f2: number
  f3: number
  total: number
  grade: string
}

const results = ref<ResultRow[]>([])

function gradeClass(grade: string) {
  const map: Record<string, string> = { A: 'badge-green', B: 'badge-blue', C: 'badge-gold', D: 'badge-red' }
  return map[grade] || 'badge-gray'
}

async function fetchConfig() {
  try {
    const data = await getScoreEngineConfig()
    if (data) Object.assign(config, data)
  } catch (e: any) {
    toast.error(`加载配置失败: ${e?.message || e}`)
  }
}

async function handleRun() {
  running.value = true
  try {
    const data = await runScoreEngine(selectedPeriod.value)
    if (data && Array.isArray(data)) {
      results.value = data
    } else {
      throw new Error('fallback')
    }
    toast.success('评分引擎运行完成')
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchConfig)
</script>

<style scoped>
.page-container { padding: 0; }
.descriptions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
}
.desc-item {
  display: flex;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
}
.desc-item:nth-child(odd) { border-right: 1px solid var(--border); }
.desc-label {
  width: 160px;
  flex-shrink: 0;
  color: #666;
  font-size: 13px;
}
.desc-value {
  font-size: 13px;
  font-weight: 600;
}
</style>
