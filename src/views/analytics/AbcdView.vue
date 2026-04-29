<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">ABCD排名</span>
        <button class="btn btn-sm" @click="fetchData">刷新</button>
      </div>

      <!-- Tabs -->
      <div class="tabs" style="margin-bottom:16px">
        <div
          v-for="grade in grades"
          :key="grade"
          class="tab"
          :class="{ active: activeGrade === grade }"
          @click="activeGrade = grade"
        >{{ grade }}</div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>排名</th>
            <th>员工</th>
            <th>部门</th>
            <th>得分</th>
            <th>趋势</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in currentList" :key="row.rank">
            <td><strong>{{ row.rank }}</strong></td>
            <td>{{ row.employee }}</td>
            <td>{{ row.dept }}</td>
            <td>{{ row.score }}</td>
            <td>
              <span :style="{ color: trendColor(row.trend) }">{{ row.trend }}</span>
            </td>
            <td>
              <a @click="toast.info(`查看 ${row.employee} 的详细评估`)">查看详情</a>
            </td>
          </tr>
          <tr v-if="currentList.length === 0">
            <td colspan="6" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getAbcdRanking } from '@/api/advanced'

const loading = ref(false)
const grades = ['S', 'A', 'B', 'C', 'D'] as const
const activeGrade = ref<string>('S')

interface RankRow {
  rank: number
  employee: string
  dept: string
  score: number
  trend: string
}

const allData = ref<Record<string, RankRow[]>>({})

const currentList = computed(() => allData.value[activeGrade.value] || [])

function trendColor(trend: string) {
  if (trend === '↑') return '#52c41a'
  if (trend === '↓') return '#ff4d4f'
  return '#999'
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getAbcdRanking()
    allData.value = res as unknown as Record<string, RankRow[]>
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
.tabs { display: flex; gap: 0; border-bottom: 1px solid #e8e8e8; }
.tab { padding: 8px 20px; cursor: pointer; color: #666; border-bottom: 2px solid transparent; transition: all 0.2s; }
.tab:hover { color: #1677ff; }
.tab.active { color: #1677ff; border-bottom-color: #1677ff; font-weight: 600; }
</style>
