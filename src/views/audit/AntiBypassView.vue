<template>
  <div class="page-container">
    <!-- EID 扫描区 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline" @submit.prevent="runScan">
        <div class="form-group">
          <label>EID 扫描</label>
          <input type="text" v-model="scanEid" placeholder="输入员工EID，如 E000101" style="width:200px" />
        </div>
        <button type="submit" class="btn btn-primary btn-sm" :disabled="scanning">
          {{ scanning ? '扫描中...' : '执行全项检查' }}
        </button>
        <div v-if="lastScanTime" style="margin-left:auto;color:#8c8c8c;font-size:12px">
          上次扫描：{{ lastScanTime }}
        </div>
      </form>
    </div>

    <!-- EID 扫描结果 -->
    <div v-if="scanResult" class="card" style="margin-bottom:16px">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>扫描结果 · {{ scanResult.eid }}</span>
        <span :class="scanResult.passed ? 'badge-green' : 'badge-red'">
          {{ scanResult.passed ? '全部通过' : '存在风险' }}
        </span>
      </div>
      <div class="card-body">
        <div class="scan-result-grid">
          <div v-for="item in scanResult.items" :key="item.checkName" class="scan-result-item" :class="'scan-' + item.result">
            <div class="scan-result-icon">
              <template v-if="item.result === 'PASS'">&#10003;</template>
              <template v-else-if="item.result === 'FAIL'">&#10007;</template>
              <template v-else>&#9888;</template>
            </div>
            <div class="scan-result-body">
              <div class="scan-result-name">{{ item.checkLabel }}</div>
              <div class="scan-result-detail">{{ item.detail }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 11 项检查 Dashboard -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">反绕过检查 · 11项总览</div>
      <div class="card-body">
        <div class="check-grid">
          <div v-for="card in checkCards" :key="card.key"
               class="check-card"
               :class="{ 'check-card-active': activeCheck === card.key }"
               @click="selectCheck(card)">
            <div class="check-card-header">
              <span class="check-card-title">{{ card.label }}</span>
            </div>
            <div class="check-card-stats">
              <span class="check-stat pass">{{ card.passCount }}</span>
              <span class="check-stat fail">{{ card.failCount }}</span>
              <span class="check-stat warn">{{ card.warnCount }}</span>
            </div>
            <div class="check-card-labels">
              <span style="color:#52c41a;font-size:11px">通过</span>
              <span style="color:#ff4d4f;font-size:11px">失败</span>
              <span style="color:#faad14;font-size:11px">警告</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 选中检查项详情 -->
    <div v-if="activeCheck" class="card" style="margin-bottom:16px">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>{{ activeCheckLabel }} · 检查详情</span>
        <button class="btn btn-sm" @click="activeCheck = ''">关闭</button>
      </div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:90px">EID</th>
              <th style="width:80px">姓名</th>
              <th>部门</th>
              <th style="width:80px">结果</th>
              <th>详情</th>
              <th style="width:140px">检查时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in checkDetailData" :key="row.id">
              <td>{{ row.eid }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.dept }}</td>
              <td>
                <span :class="'badge-' + resultColor[row.result]">{{ resultText[row.result] }}</span>
              </td>
              <td>{{ row.detail }}</td>
              <td>{{ row.checkTime }}</td>
            </tr>
            <tr v-if="checkDetailData.length === 0">
              <td colspan="6" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 扫描历史 -->
    <div class="card">
      <div class="card-header">扫描历史</div>
      <div class="card-body">
        <table>
          <thead>
            <tr>
              <th style="width:140px">扫描时间</th>
              <th style="width:100px">EID</th>
              <th style="width:80px">姓名</th>
              <th style="width:80px">通过项</th>
              <th style="width:80px">失败项</th>
              <th style="width:80px">警告项</th>
              <th style="width:80px">结果</th>
              <th style="width:80px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in scanHistory" :key="row.id">
              <td>{{ row.scanTime }}</td>
              <td>{{ row.eid }}</td>
              <td>{{ row.name }}</td>
              <td style="color:#52c41a;font-weight:600">{{ row.passCount }}</td>
              <td style="color:#ff4d4f;font-weight:600">{{ row.failCount }}</td>
              <td style="color:#faad14;font-weight:600">{{ row.warnCount }}</td>
              <td><span :class="row.failCount === 0 ? 'badge-green' : 'badge-red'">{{ row.failCount === 0 ? '通过' : '风险' }}</span></td>
              <td><a href="javascript:;" @click="replayScan(row)">查看</a></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

// ─── 映射 ─────────────────────────────────────────────────────────────────────
const resultText: Record<string, string> = { PASS: '通过', FAIL: '失败', WARN: '警告' }
const resultColor: Record<string, string> = { PASS: 'green', FAIL: 'red', WARN: 'yellow' }

// ─── 11项检查定义 ─────────────────────────────────────────────────────────────
const CHECK_DEFS = [
  { key: 'unilateral-termination', label: '单方解除', api: '/anti-bypass/check/unilateral-termination' },
  { key: 'premature-permission-clear', label: '提前清权', api: '/anti-bypass/check/premature-permission-clear' },
  { key: 'infinite-reject-loop', label: '无限驳回', api: '/anti-bypass/check/infinite-reject-loop' },
  { key: 'score-tampering', label: '分数篡改', api: '/anti-bypass/check/score-tampering' },
  { key: 'step-skipping', label: '跳步审批', api: '/anti-bypass/check/step-skipping' },
  { key: 'deputy-abuse', label: '副职滥用', api: '/anti-bypass/check/deputy-abuse' },
  { key: 'retention-bypass', label: '留用绕过', api: '/anti-bypass/check/retention-bypass' },
  { key: 'premature-arbitration', label: '提前仲裁', api: '/anti-bypass/check/premature-arbitration' },
  { key: 'cross-month-evasion', label: '跨月规避', api: '/anti-bypass/check/cross-month-evasion' },
  { key: 'withdraw-bypass', label: '撤回绕过', api: '/anti-bypass/check/withdraw-bypass' },
  { key: 'split-order-bypass', label: '拆单绕过', api: '/anti-bypass/check/split-order-bypass' },
]

// ─── 检查卡片数据 ─────────────────────────────────────────────────────────────
const checkCards = ref(CHECK_DEFS.map(d => ({
  key: d.key,
  label: d.label,
  api: d.api,
  passCount: 0,
  failCount: 0,
  warnCount: 0,
})))

// ─── 选中检查项 ───────────────────────────────────────────────────────────────
const activeCheck = ref('')
const activeCheckLabel = computed(() => checkCards.value.find(c => c.key === activeCheck.value)?.label || '')
const checkDetailData = ref<any[]>([])

async function selectCheck(card: any) {
  activeCheck.value = card.key
  try {
    const res = await http.get<any[]>(card.api)
    if (res && Array.isArray(res)) {
      checkDetailData.value = res
      return
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

// ─── EID 扫描 ─────────────────────────────────────────────────────────────────
const scanEid = ref('')
const scanning = ref(false)
const scanResult = ref<any>(null)
const lastScanTime = ref('')

async function runScan() {
  if (!scanEid.value.trim()) { toast.warning('请输入EID'); return }
  scanning.value = true
  try {
    const res = await http.get<any>(`/anti-bypass/scan/${scanEid.value.trim()}`)
    if (res) {
      scanResult.value = res
      lastScanTime.value = new Date().toLocaleString()
      addToHistory(res)
      scanning.value = false
      return
    }
  } catch (e: any) {
    toast.error(`扫描失败: ${e?.message || e}`)
  }
  scanning.value = false
}

// ─── 扫描历史 ─────────────────────────────────────────────────────────────────
const scanHistory = ref<any[]>([])

function addToHistory(result: any) {
  const items = result.items || []
  scanHistory.value.unshift({
    id: Date.now(),
    scanTime: new Date().toLocaleString(),
    eid: result.eid,
    name: result.eid,
    passCount: items.filter((i: any) => i.result === 'PASS').length,
    failCount: items.filter((i: any) => i.result === 'FAIL').length,
    warnCount: items.filter((i: any) => i.result === 'WARN').length,
  })
}

function replayScan(row: any) {
  scanEid.value = row.eid
  toast.info(`已选中 ${row.eid}，点击"执行全项检查"重新扫描`)
}

// ─── 加载 Dashboard ───────────────────────────────────────────────────────────
async function fetchDashboard() {
  for (const card of checkCards.value) {
    try {
      const res = await http.get<any>(card.api)
      if (res && typeof res === 'object') {
        card.passCount = res.passCount ?? 0
        card.failCount = res.failCount ?? 0
        card.warnCount = res.warnCount ?? 0
        continue
      }
    } catch (e: any) {
      toast.error(`加载${card.label}失败: ${e?.message || e}`)
    }
  }
}

onMounted(fetchDashboard)
</script>

<style scoped>
.page-container { padding: 0; }

.check-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.check-card {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px;
  cursor: pointer;
  transition: all 0.2s;
  background: #fafafa;
}

.check-card:hover {
  border-color: #1677ff;
  box-shadow: 0 2px 8px rgba(22, 119, 255, 0.1);
}

.check-card-active {
  border-color: #1677ff;
  background: #f0f5ff;
}

.check-card-header {
  margin-bottom: 10px;
}

.check-card-title {
  font-size: 13px;
  font-weight: 600;
  color: #333;
}

.check-card-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 2px;
}

.check-stat {
  font-size: 20px;
  font-weight: 700;
}

.check-stat.pass { color: #52c41a; }
.check-stat.fail { color: #ff4d4f; }
.check-stat.warn { color: #faad14; }

.check-card-labels {
  display: flex;
  gap: 16px;
}

/* EID 扫描结果 */
.scan-result-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.scan-result-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
}

.scan-PASS { background: #f6ffed; border-color: #b7eb8f; }
.scan-FAIL { background: #fff2f0; border-color: #ffccc7; }
.scan-WARN { background: #fffbe6; border-color: #ffe58f; }

.scan-result-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.scan-PASS .scan-result-icon { background: #52c41a; color: #fff; }
.scan-FAIL .scan-result-icon { background: #ff4d4f; color: #fff; }
.scan-WARN .scan-result-icon { background: #faad14; color: #fff; }

.scan-result-name {
  font-size: 12px;
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
}

.scan-result-detail {
  font-size: 11px;
  color: #8c8c8c;
}
</style>
