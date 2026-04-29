<template>
  <!-- P-A3-09: HC配额看板 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <form class="form-inline">
          <div class="form-group">
            <label>部门</label>
            <select v-model="deptFilter" style="width:160px" @change="fetchQuota">
              <option :value="undefined">全部部门</option>
              <option v-for="d in deptOptions" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </div>
          <div class="form-group">
            <button class="btn" type="button" @click="fetchQuota" :disabled="loading">
              {{ loading ? '加载中...' : '刷新' }}
            </button>
          </div>
        </form>
        <button class="btn btn-primary" @click="goApply">申请调整HC配额</button>
      </div>
    </div>

    <!-- 概览统计卡片 -->
    <div class="grid-4" style="gap:16px;margin-bottom:16px">
      <div class="kpi">
        <div class="kpi-label">总编制配额</div>
        <div class="kpi-value">{{ summary.totalQuota }}<span class="kpi-suffix">人</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-label">当前在编</div>
        <div class="kpi-value" style="color:#52c41a">{{ summary.totalUsed }}<span class="kpi-suffix">人</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-label">空缺编制</div>
        <div class="kpi-value" style="color:#1677ff">{{ summary.totalQuota - summary.totalUsed }}<span class="kpi-suffix">人</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-label">预警部门（≥90%）</div>
        <div class="kpi-value" :style="warningDepts > 0 ? { color: '#ff4d4f' } : {}">{{ warningDepts }}<span class="kpi-suffix">个</span></div>
      </div>
    </div>

    <!-- 各部门HC进度表 -->
    <div class="card">
      <div class="card-header">各部门HC配额 vs 在编人数</div>
      <div class="card-body">
        <div v-if="loading" style="text-align:center;padding:24px;color:#999">加载中...</div>
        <template v-else>
          <div v-for="entry in quotaList" :key="entry.id" style="margin-bottom:20px">
            <div style="display:grid;grid-template-columns:120px 1fr 120px;gap:8px;align-items:center;margin-bottom:6px">
              <span style="font-weight:500">{{ entry.dept }}</span>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress-bar" style="flex:1">
                  <div class="progress-fill" :style="{
                    width: Math.min(entry.usagePct, 100) + '%',
                    background: entry.usagePct >= 90 ? '#ff4d4f' : entry.usagePct >= 70 ? '#faad14' : '#52c41a'
                  }"></div>
                </div>
                <span style="font-size:12px;color:#666;min-width:40px">{{ entry.used }}/{{ entry.total }}</span>
              </div>
              <div style="text-align:right;display:flex;align-items:center;gap:8px;justify-content:flex-end">
                <span v-if="entry.usagePct >= 90" class="badge-red">告警</span>
                <span v-else-if="entry.usagePct >= 70" class="badge-orange">偏高</span>
                <span v-else class="badge-green">正常</span>
                <span style="color:#999;font-size:12px">{{ Math.round(entry.usagePct) }}%</span>
              </div>
            </div>
          </div>

          <div v-if="!loading && quotaList.length === 0" style="text-align:center;padding:24px;color:#999">暂无HC配额数据</div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { useRouter } from 'vue-router'
import { getHCQuota, type HCQuotaEntry } from '@/api/position'

const router = useRouter()
const loading = ref(false)
const deptFilter = ref<number | undefined>(undefined)
const quotaList = ref<HCQuotaEntry[]>([])

const deptOptions = ref([
  { id: 1,  name: '集团总部' },
  { id: 11, name: 'HR中心' },
  { id: 12, name: '财务中心' },
  { id: 13, name: '法务合规' },
  { id: 2,  name: '技术中心' },
  { id: 21, name: '产品部' },
  { id: 22, name: '研发部' },
  { id: 23, name: '测试部' },
  { id: 3,  name: '运营中心' },
  { id: 31, name: '市场部' },
  { id: 32, name: '客服部' },
])

const summary = computed(() => ({
  totalQuota: quotaList.value.reduce((sum, e) => sum + (e.total ?? 0), 0),
  totalUsed:  quotaList.value.reduce((sum, e) => sum + (e.used ?? 0), 0),
}))

const warningDepts = computed(() =>
  quotaList.value.filter(e => e.usagePct >= 90).length
)

async function fetchQuota() {
  loading.value = true
  try {
    const res = await getHCQuota(deptFilter.value)
    if (Array.isArray(res)) {
      quotaList.value = res
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function goApply() {
  router.push('/hc/apply')
  toast.info('已跳转至HC配额调整申请（[审批#29]）')
}

onMounted(fetchQuota)
</script>

<style scoped>
.page-container { padding: 0; }
</style>
