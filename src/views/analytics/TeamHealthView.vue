<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <span class="card-title">团队健康看板</span>
      <p style="color:#999;font-size:13px;margin-top:4px"><!-- TODO: 后端待建 -->多维度评估各部门组织健康状况</p>
    </div>

    <!-- KPI 行 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px">
      <div class="card kpi">
        <div class="kpi-val">{{ kpiData.vitality }}</div>
        <div class="kpi-label">团队活力指数</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#52c41a">{{ kpiData.stability }}%</div>
        <div class="kpi-label">人员稳定性</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#1677ff">{{ kpiData.perfRate }}%</div>
        <div class="kpi-label">绩效达标率</div>
      </div>
      <div class="card kpi">
        <div class="kpi-val" style="color:#722ed1">{{ kpiData.satisfaction }}</div>
        <div class="kpi-label">满意度</div>
      </div>
    </div>

    <!-- 各部门健康评分表格 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">部门健康评分</span>
        <button class="btn btn-sm" @click="fetchData">刷新</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>部门</th>
            <th>活力指数</th>
            <th>稳定性</th>
            <th>绩效达标率</th>
            <th>满意度</th>
            <th>综合评分</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.dept">
            <td>{{ row.dept }}</td>
            <td>{{ row.vitality }}</td>
            <td>{{ row.stability }}%</td>
            <td>{{ row.perfRate }}%</td>
            <td>{{ row.satisfaction }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: row.score + '%', background: scoreColor(row.score) }"></div>
                </div>
                <span style="font-weight:600;min-width:36px">{{ row.score }}</span>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="6" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTeamHealth } from '@/api/advanced'

const loading = ref(false)

const kpiData = reactive({ vitality: 'A', stability: 92, perfRate: 85, satisfaction: '4.3' })

interface HealthRow {
  dept: string
  vitality: string
  stability: number
  perfRate: number
  satisfaction: string
  score: number
}

const tableData = ref<HealthRow[]>([])

function scoreColor(score: number) {
  if (score >= 85) return '#52c41a'
  if (score >= 70) return '#1677ff'
  if (score >= 60) return '#faad14'
  return '#ff4d4f'
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getTeamHealth()
    const data = res as unknown as { kpi: typeof kpiData; departments: HealthRow[] } | null
    if (data?.kpi) Object.assign(kpiData, data.kpi)
    tableData.value = Array.isArray(data?.departments) ? data!.departments : []
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.kpi { text-align: center; padding: 20px; }
.kpi-val { font-size: 28px; font-weight: 700; color: #1677ff; }
.kpi-label { font-size: 13px; color: #999; margin-top: 4px; }
.progress-bar { flex: 1; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
</style>
