<template>
  <div class="page-container">
    <!-- C线定义说明 -->
    <div class="card" style="margin-bottom:16px">
      <span class="card-title">C线分析</span>
      <table class="descriptions" style="margin-top:12px">
        <tr class="desc-item">
          <th>定义</th>
          <td>C线指绩效评级为C及以下的员工群体，反映组织中需要重点关注和改善的人才比例</td>
        </tr>
        <tr class="desc-item">
          <th>预警线</th>
          <td>部门C线人员占比超过15%时触发组织预警</td>
        </tr>
        <tr class="desc-item">
          <th>改善周期</th>
          <td>进入C线后需在90天内制定并启动个人改善计划（PIP）</td>
        </tr>
        <tr class="desc-item">
          <th>退出标准</th>
          <td>连续两个考核周期绩效达到B级以上可退出C线</td>
        </tr>
      </table>
    </div>

    <!-- 部门C线表格 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">各部门C线数据</span>
        <button class="btn btn-sm" @click="fetchData">刷新</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>部门</th>
            <th>C线人数</th>
            <th>占比</th>
            <th>趋势</th>
            <th>改善计划状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.dept">
            <td>{{ row.dept }}</td>
            <td>{{ row.count }}</td>
            <td>
              <span :style="{ color: row.ratio > 15 ? '#ff4d4f' : '#333', fontWeight: row.ratio > 15 ? '600' : '400' }">
                {{ row.ratio }}%
              </span>
            </td>
            <td>
              <span :style="{ color: trendColor(row.trend) }">{{ row.trend }}</span>
            </td>
            <td>
              <span :class="'badge-' + planStatusMap[row.planStatus]">{{ planStatusText[row.planStatus] }}</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="5" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getCLineData } from '@/api/advanced'

const loading = ref(false)

const planStatusMap: Record<string, string> = { ACTIVE: 'green', PENDING: 'gold', OVERDUE: 'red', NOT_STARTED: 'default' }
const planStatusText: Record<string, string> = { ACTIVE: '执行中', PENDING: '待启动', OVERDUE: '已逾期', NOT_STARTED: '未启动' }

function trendColor(trend: string) {
  if (trend === '↑') return '#ff4d4f'
  if (trend === '↓') return '#52c41a'
  return '#999'
}

interface CLineRow {
  dept: string
  count: number
  ratio: number
  trend: string
  planStatus: string
}

const tableData = ref<CLineRow[]>([])

async function fetchData() {
  loading.value = true
  try {
    const res = await getCLineData() as any
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list as CLineRow[]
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
.descriptions { width: 100%; border-collapse: collapse; }
.descriptions th { width: 100px; text-align: right; padding: 8px 12px; color: #999; font-weight: 400; vertical-align: top; }
.descriptions td { padding: 8px 12px; color: #333; }
.desc-item { border-bottom: 1px solid #f0f0f0; }
.desc-item:last-child { border-bottom: none; }
</style>
