<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">清退执行</div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="list.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>员工</th>
              <th>清退步骤</th>
              <th>当前进度</th>
              <th>负责人</th>
              <th>截止日期</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td>{{ item.id }}</td>
              <td>{{ item.empName }}</td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  <span v-for="(step, i) in allSteps" :key="i"
                    :class="i < item.currentStep ? 'badge-green' : i === item.currentStep ? 'badge-blue' : 'badge-gray'"
                    style="font-size:11px;padding:2px 6px">
                    {{ step }}
                  </span>
                </div>
              </td>
              <td style="min-width:140px">
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: progressPct(item) + '%' }"></div>
                </div>
                <span style="font-size:11px;color:#666">{{ progressPct(item) }}%</span>
              </td>
              <td>{{ item.assignee }}</td>
              <td>{{ item.deadline }}</td>
              <td>
                <button v-if="item.currentStep < allSteps.length" class="btn btn-sm btn-primary" @click="handleNextStep(item)">
                  执行下一步
                </button>
                <span v-else class="badge-green" style="font-size:12px">已完成</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTerminationExecList, executeTermination } from '@/api/termination'

const allSteps = ['通知', '交接', '设备回收', '账号注销', '完成']

interface ExecRow {
  id: number
  empName: string
  currentStep: number
  assignee: string
  deadline: string
}

const loading = ref(false)
const list = ref<ExecRow[]>([])

function progressPct(item: ExecRow) {
  return Math.round((item.currentStep / allSteps.length) * 100)
}

async function handleNextStep(item: ExecRow) {
  const nextStep = item.currentStep + 1
  try {
    await executeTermination(item.id, { step: nextStep })
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
    return
  }
  item.currentStep = nextStep
  if (nextStep >= allSteps.length) {
    toast.success(`${item.empName} 清退流程已全部完成`)
  } else {
    toast.success(`已完成「${allSteps[nextStep - 1]}」，进入「${allSteps[nextStep]}」`)
  }
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getTerminationExecList()
    if (data && Array.isArray(data)) { list.value = data; return }
    throw new Error('fallback')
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
</style>
