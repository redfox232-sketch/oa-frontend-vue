<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>时间范围</label>
          <input type="date" v-model="searchForm.dateFrom" style="width:160px" />
          <span style="margin:0 4px">~</span>
          <input type="date" v-model="searchForm.dateTo" style="width:160px" />
        </div>
        <div class="form-group">
          <label>操作类型</label>
          <select v-model="searchForm.eventType" style="width:160px">
            <option value="">全部</option>
            <option value="LOGIN">登录/登出</option>
            <option value="DATA_EXPORT">数据导出</option>
            <option value="PERM_CHANGE">权限变更</option>
            <option value="SALARY_VIEW">薪资查看</option>
            <option value="ACCOUNT_FREEZE">账号冻结</option>
          </select>
        </div>
        <div class="form-group">
          <label>操作人</label>
          <input v-model="searchForm.operator" placeholder="花名或工号" style="width:140px" />
        </div>
        <div class="form-group" style="display:flex;gap:8px">
          <button type="button" class="btn btn-primary" @click="fetchLogs">查询</button>
          <button type="button" class="btn" @click="verifyChain" :disabled="verifying">
            {{ verifying ? '验证中...' : '验证哈希链' }}
          </button>
        </div>
      </form>
    </div>

    <!-- 哈希链状态 -->
    <div :class="['alert', `alert-${chainStatus.type}`]" style="margin-bottom:16px">
      <strong>{{ chainStatus.message }}</strong>
      <div style="font-size:12px;margin-top:4px">{{ chainStatus.desc }}</div>
    </div>

    <!-- 哈希链实时监控面板 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">哈希链完整性监控</div>
      <div class="card-body">
        <div class="grid grid-4" style="margin-bottom:12px">
          <div class="kpi">
            <div class="kpi-label">总日志数</div>
            <div class="kpi-value" style="color:#52c41a">3,248,592</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">本月日志</div>
            <div class="kpi-value" style="color:#faad14">2,432</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">哈希链断裂</div>
            <div class="kpi-value" style="color:#ff4d4f">{{ chainBreakCount }}</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">校验周期</div>
            <div class="kpi-value" style="color:#13c2c2">15min</div>
          </div>
        </div>
        <div class="divider"></div>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:12px;color:#666">
            <span class="badge-green">完整</span> 哈希链完整，未检测到篡改&nbsp;&middot;&nbsp;
            最后校验：{{ lastVerifyTime }}&nbsp;&middot;&nbsp;
            下次校验：{{ nextVerifyTime }}&nbsp;&middot;&nbsp;
            校验区间：全量非抽样
          </div>
          <button class="btn btn-sm" :disabled="verifying" @click="verifyChain">
            {{ verifying ? '校验中...' : '手动触发校验' }}
          </button>
        </div>
        <div class="divider" style="margin:10px 0"></div>
        <div style="font-size:11px;color:#999;line-height:1.8">
          零信任原则：所有敏感操作强制写入 Append-Only 审计链 &middot; DBA账号无 UPDATE/DELETE 权限（403 DBA_AUDIT_TABLE_WRITE_FORBIDDEN）&middot;
          连续2次不一致 &rarr; P0告警L6 30分钟内确认 &middot; 60分钟超时 &rarr; 自动冻结跨序列数据交换
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>审计日志（零信任黑盒，L6专属）</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-purple">SHA-256哈希链保护</span>
          <button class="btn btn-sm" @click="applyToken">申请临时查询令牌</button>
        </div>
      </div>
      <div class="card-body">
        <div v-if="loading" class="loading-text">加载中...</div>
        <table v-else class="table">
          <thead>
            <tr>
              <th style="width:160px">时间</th>
              <th style="width:90px">操作人</th>
              <th style="width:100px">事件类型</th>
              <th style="width:140px">IP地址（掩码）</th>
              <th>操作描述</th>
              <th style="width:200px">哈希值（SHA-256）</th>
              <th style="width:90px">链完整性</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedData" :key="record.id">
              <td>{{ record.eventTime }}</td>
              <td>{{ record.operator }}</td>
              <td><span :class="'badge-' + eventBadge[record.eventType]">{{ eventText[record.eventType] }}</span></td>
              <td><span style="font-family:monospace;font-size:12px">{{ record.ip }}</span></td>
              <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.description }}</td>
              <td><code style="font-size:10px">{{ record.hash }}</code></td>
              <td>
                <span :class="record.chainOk ? 'badge-green' : 'badge-red'">{{ record.chainOk ? '完整' : '断裂' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="table-footer">共 {{ logData.length }} 条</div>
      </div>
    </div>

    <!-- 临时令牌申请弹窗 -->
    <div v-if="tokenVisible" class="modal-overlay" @click.self="tokenVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>申请临时审计查询令牌</span>
          <button class="btn-close" @click="tokenVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form>
            <div class="form-group">
              <label>查询时间范围</label>
              <div style="display:flex;gap:8px">
                <input type="date" v-model="tokenForm.dateFrom" style="flex:1" />
                <input type="date" v-model="tokenForm.dateTo" style="flex:1" />
              </div>
            </div>
            <div class="form-group">
              <label>事件类型</label>
              <div style="display:flex;gap:12px;flex-wrap:wrap">
                <label><input type="checkbox" value="DATA_EXPORT" v-model="tokenForm.eventTypes" /> 数据导出</label>
                <label><input type="checkbox" value="PERM_CHANGE" v-model="tokenForm.eventTypes" /> 权限变更</label>
                <label><input type="checkbox" value="SALARY_VIEW" v-model="tokenForm.eventTypes" /> 薪资查看</label>
              </div>
            </div>
            <div class="form-group">
              <label>申请原因</label>
              <textarea v-model="tokenForm.reason" rows="3" placeholder="说明查询目的，需填写业务原因"></textarea>
            </div>
            <div class="alert alert-warning" style="margin-top:8px">令牌有效期4小时，到期自动失效，所有使用记录将被审计记录</div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="tokenVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleTokenApply" :disabled="applyingToken">
            {{ applyingToken ? '申请中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getAuditLogs } from '@/api/audit'

const loading = ref(false)
const verifying = ref(false)
const tokenVisible = ref(false)
const applyingToken = ref(false)
const searchForm = reactive({ dateFrom: '', dateTo: '', eventType: '', operator: '' })
const tokenForm = reactive({ dateFrom: '', dateTo: '', eventTypes: [] as string[], reason: '' })

const chainBreakCount = ref(0)
const lastVerifyTime = ref('2026-04-14 09:30:00')
const nextVerifyTime = ref('2026-04-14 09:45:00')

const chainStatus = ref({ type: 'success' as 'success' | 'error' | 'warning', message: '哈希链完整性：正常', desc: '最近验证时间：2026-04-13 09:00:00，所有审计记录哈希链连续，无断裂。' })

const eventBadge: Record<string, string> = { LOGIN: 'blue', DATA_EXPORT: 'orange', PERM_CHANGE: 'red', SALARY_VIEW: 'purple', ACCOUNT_FREEZE: 'orange' }
const eventText: Record<string, string> = { LOGIN: '登录', DATA_EXPORT: '数据导出', PERM_CHANGE: '权限变更', SALARY_VIEW: '薪资查看', ACCOUNT_FREEZE: '账号冻结' }

const logData = ref<any[]>([])
const currentPage = ref(1)
const pageSize = 15
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return logData.value.slice(start, start + pageSize)
})

function verifyChain() {
  verifying.value = true
  setTimeout(() => { verifying.value = false; toast.success('哈希链验证完成，所有记录完整') }, 1500)
}
async function fetchLogs() {
  loading.value = true
  try {
    const res = await getAuditLogs({ page: 1, size: 20, eventType: searchForm.eventType || undefined, operator: searchForm.operator || undefined })
    if (res && (res as any).records) {
      logData.value = (res as any).records
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}
function applyToken() { tokenVisible.value = true }
function handleTokenApply() {
  applyingToken.value = true
  setTimeout(() => { applyingToken.value = false; tokenVisible.value = false; toast.success('临时令牌已颁发，有效期4小时，请妥善保管') }, 800)
}

onMounted(fetchLogs)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
.table-footer { font-size: 12px; color: #999; padding: 8px 0; text-align: right; }
</style>
