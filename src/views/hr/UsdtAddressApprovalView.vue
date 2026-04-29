<template>
  <!-- #16 USDT收款地址变更三方并行联审 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div class="toolbar-row">
        <div style="flex:1">
          <span style="font-weight:600;font-size:15px">USDT收款地址变更审批</span>
          <span class="badge-gold" style="margin-left:8px">三方并行联审 (#16)</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <select v-model="myRole" style="width:160px">
            <option value="" disabled selected>我的审批角色</option>
            <option value="Y_L5C1">Y-L5C1 综合行政</option>
            <option value="Z_L4A3">Z-L4A3 财务经理</option>
            <option value="Z_L4A4">Z-L4A4 行政开支</option>
          </select>
          <button class="btn" @click="fetchPending" :disabled="!myRole || loadingPending">
            {{ loadingPending ? '加载中...' : '刷新待审列表' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 待审批列表 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <span class="card-title">我的待审批申请</span>
      </div>

      <div v-if="loadingPending" class="loading-text">加载中...</div>
      <template v-else>
        <table v-if="pendingList.length > 0" class="data-table">
          <thead>
            <tr>
              <th v-for="col in pendingColumns" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in pendingList" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.employee_id }}</td>
              <td><code class="code-text">{{ maskAddr(record.new_usdt_address) }}</code></td>
              <td>{{ record.year_month }}</td>
              <td>{{ record.submitted_at }}</td>
              <td>
                <div style="display:flex;gap:6px">
                  <button class="btn btn-link btn-sm" @click="openDetail(record.id)">查看详情</button>
                  <button class="btn btn-primary btn-sm" @click="openVote(record, 'APPROVED')">批准</button>
                  <button class="btn btn-red btn-sm" @click="openVote(record, 'REJECTED')">拒绝</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="pendingList.length === 0" style="text-align:center;color:#999;padding:40px">
          暂无待审批申请
        </div>
      </template>
    </div>

    <!-- 申请查询 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">查询申请详情</span>
      </div>
      <div style="padding:16px">
        <div style="display:grid;grid-template-columns:1fr auto;gap:12px;margin-bottom:16px;max-width:400px">
          <input type="number" v-model.number="queryId" placeholder="输入申请ID" />
          <button class="btn" @click="fetchDetail" :disabled="loadingDetail">
            {{ loadingDetail ? '查询中...' : '查询' }}
          </button>
        </div>

        <template v-if="detailData">
          <table class="descriptions" style="margin-bottom:16px">
            <tr><th>申请ID</th><td>{{ detailData.id }}</td><th>状态</th><td>
              <span :class="'badge-' + statusBadgeColor(detailData.status)">{{ detailData.status }}</span>
            </td></tr>
            <tr><th>申请人工号</th><td>{{ detailData.employee_id }}</td><th>所属月份</th><td>{{ detailData.year_month }}</td></tr>
            <tr><th>原地址</th><td><code class="code-text">{{ maskAddr(detailData.old_usdt_address) }}</code></td><th>新地址</th><td><code class="code-text">{{ maskAddr(detailData.new_usdt_address) }}</code></td></tr>
            <tr><th>三方审批进度</th><td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress-bar" style="width:150px">
                  <div class="progress-bar-fill" :style="{ width: Math.round((detailData.approvedCount / 3) * 100) + '%' }"></div>
                </div>
                <span>{{ detailData.approvedCount }}/3 批准</span>
              </div>
            </td><th>提交时间</th><td>{{ detailData.submitted_at }}</td></tr>
          </table>

          <!-- 投票记录 -->
          <h4 style="margin-bottom:8px">审批投票记录</h4>
          <table class="data-table">
            <thead>
              <tr>
                <th v-for="col in voteColumns" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in (detailData.votes || [])" :key="record.id">
                <td>{{ record.voter_role }}</td>
                <td>{{ record.voter_eid }}</td>
                <td>
                  <span :class="record.decision === 'APPROVED' ? 'badge-green' : 'badge-red'">
                    {{ record.decision === 'APPROVED' ? '批准' : '拒绝' }}
                  </span>
                </td>
                <td>{{ record.remarks }}</td>
                <td>{{ record.voted_at }}</td>
              </tr>
              <tr v-if="!detailData.votes || detailData.votes.length === 0">
                <td :colspan="voteColumns.length" style="text-align:center;color:#999;padding:16px">暂无投票记录</td>
              </tr>
            </tbody>
          </table>

          <!-- 缺少投票的角色提示 -->
          <div v-if="missingRoles.length > 0 && detailData.status === 'PENDING'" class="alert-info" style="margin-top:12px">
            尚未投票的角色：{{ missingRoles.join('、') }}
          </div>
        </template>
      </div>
    </div>

    <!-- 投票 Modal -->
    <div v-if="showVote" class="modal-overlay" @click.self="showVote = false">
      <div class="modal-panel" style="width:440px">
        <div class="modal-header">
          <span>{{ voteDecision === 'APPROVED' ? '确认批准申请' : '确认拒绝申请' }}</span>
          <button class="btn-close" @click="showVote = false">&times;</button>
        </div>
        <div class="modal-body">
          <table class="descriptions" style="margin-bottom:16px">
            <tr><th>申请ID</th><td>{{ voteTarget?.id }}</td></tr>
            <tr><th>申请人</th><td>{{ voteTarget?.employee_id }}</td></tr>
            <tr><th>新地址</th><td>{{ maskAddr(voteTarget?.new_usdt_address) }}</td></tr>
            <tr><th>我的角色</th><td>{{ myRole }}</td></tr>
            <tr><th>决策</th><td>
              <span :class="voteDecision === 'APPROVED' ? 'badge-green' : 'badge-red'">
                {{ voteDecision === 'APPROVED' ? '批准' : '拒绝' }}
              </span>
            </td></tr>
          </table>
          <div class="form-group">
            <label>审批备注（可选）</label>
            <textarea v-model="voteRemarks" rows="3" placeholder="填写审批意见"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showVote = false">取消</button>
          <button
            :class="voteDecision === 'APPROVED' ? 'btn btn-primary' : 'btn btn-red'"
            @click="submitVote"
            :disabled="voting">
            {{ voting ? '提交中...' : (voteDecision === 'APPROVED' ? '确认批准' : '确认拒绝') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'
import axios from 'axios'

// 角色选择
const myRole = ref('')

// 待审批列表
const pendingList = ref<any[]>([])
const loadingPending = ref(false)

const pendingColumns = [
  { title: '申请ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '申请人工号', dataIndex: 'employee_id', key: 'employee_id', width: 120 },
  { title: '新地址（脱敏）', dataIndex: 'new_usdt_address', key: 'new_usdt_address' },
  { title: '所属月份', dataIndex: 'year_month', key: 'year_month', width: 100 },
  { title: '提交时间', dataIndex: 'submitted_at', key: 'submitted_at', width: 160 },
  { title: '操作', key: 'action', width: 200 },
]

// 详情查询
const queryId = ref<number | null>(null)
const detailData = ref<any>(null)
const loadingDetail = ref(false)

const voteColumns = [
  { title: '角色', dataIndex: 'voter_role', key: 'voter_role', width: 120 },
  { title: '投票人工号', dataIndex: 'voter_eid', key: 'voter_eid' },
  { title: '决策', dataIndex: 'decision', key: 'decision', width: 80 },
  { title: '备注', dataIndex: 'remarks', key: 'remarks' },
  { title: '投票时间', dataIndex: 'voted_at', key: 'voted_at' },
]

const missingRoles = computed(() => {
  if (!detailData.value) return []
  const votedRoles = (detailData.value.votes || []).map((v: any) => v.voter_role)
  return ['Y_L5C1', 'Z_L4A3', 'Z_L4A4'].filter(r => !votedRoles.includes(r))
})

// 投票 Modal
const showVote = ref(false)
const voteTarget = ref<any>(null)
const voteDecision = ref('APPROVED')
const voteRemarks = ref('')
const voting = ref(false)

function openDetail(id: number) {
  queryId.value = id
  fetchDetail()
}

function openVote(record: any, decision: string) {
  voteTarget.value = record
  voteDecision.value = decision
  voteRemarks.value = ''
  showVote.value = true
}

async function fetchPending() {
  if (!myRole.value) { toast.warning('请先选择角色'); return }
  loadingPending.value = true
  try {
    const res = await axios.get('/hr/usdt/address-change/pending-approvals', {
      params: { voterRole: myRole.value }
    })
    pendingList.value = res.data.data || []
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '获取待审批列表失败')
  } finally {
    loadingPending.value = false
  }
}

async function fetchDetail() {
  if (!queryId.value) { toast.warning('请输入申请ID'); return }
  loadingDetail.value = true
  try {
    const res = await axios.get(`/hr/usdt/address-change/${queryId.value}/votes`)
    detailData.value = res.data.data
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '查询失败')
    detailData.value = null
  } finally {
    loadingDetail.value = false
  }
}

async function submitVote() {
  if (!myRole.value) { toast.warning('请先选择审批角色'); return }
  voting.value = true
  try {
    const res = await axios.post(`/hr/usdt/address-change/${voteTarget.value.id}/vote`, {
      voterRole: myRole.value,
      decision: voteDecision.value,
      remarks: voteRemarks.value,
    })
    const d = res.data.data
    if (d.status === 'APPROVED') {
      toast.success('三方联审全部通过，地址变更已执行！')
    } else if (d.status === 'REJECTED') {
      toast.info('申请已拒绝')
    } else {
      toast.success(`投票成功，当前批准数 ${d.approvedCount}/3`)
    }
    showVote.value = false
    fetchPending()
    if (queryId.value === voteTarget.value?.id) fetchDetail()
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '投票失败')
  } finally {
    voting.value = false
  }
}

function maskAddr(addr: string | null | undefined): string {
  if (!addr) return '—'
  if (addr.length <= 8) return '****'
  return addr.substring(0, 4) + '****' + addr.substring(addr.length - 4)
}

function statusBadgeColor(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'blue',
    APPROVED: 'green',
    REJECTED: 'red',
    EXPIRED: 'default',
    LOCKED: 'gold',
  }
  return map[status] || 'default'
}
</script>

<style scoped>
.page-container {
  padding: 0;
}

.toolbar-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.code-text {
  font-family: monospace;
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 13px;
}

.btn-link {
  background: none;
  border: none;
  color: #1677ff;
  padding: 2px 6px;
  cursor: pointer;
}

.btn-link:hover {
  color: #4096ff;
}

.alert-info {
  padding: 10px 16px;
  background: #e6f4ff;
  border: 1px solid #91caff;
  border-radius: 6px;
  color: #0958d9;
  font-size: 13px;
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  display: inline-block;
}

.progress-bar-fill {
  height: 100%;
  background: #1677ff;
  border-radius: 4px;
  transition: width 0.3s;
}

.btn-sm {
  padding: 2px 10px;
  font-size: 12px;
}
</style>
