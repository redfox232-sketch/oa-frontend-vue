<template>
  <div class="page-container">
    <!-- KPI -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card"><div class="kpi"><div class="kpi-label">启用模板</div><div class="kpi-value" style="color:#faad14">{{ activeCount }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">草稿模板</div><div class="kpi-value" style="color:#999">{{ draftCount }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">累计使用次数</div><div class="kpi-value" style="color:#13c2c2">{{ totalUsage }}</div></div></div>
      <div class="card"><div class="kpi"><div class="kpi-label">合同模板总数</div><div class="kpi-value" style="color:#722ed1">{{ contracts.length }}</div></div></div>
    </div>

    <!-- 权限说明 -->
    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>J4 合同模板库 &middot; Z-L4A5 法务经理专管</strong>
      <div style="font-size:12px;margin-top:4px">法务合规文书管理 &middot; 版本控制 &middot; 全序列覆盖 &middot; 与 D4 入职流程联动。新建/修改模板需 Z-L5A1 审批。</div>
    </div>

    <!-- 模板列表 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>合同模板列表</span>
        <button class="btn btn-primary" @click="newVisible = true">+ 新建模板</button>
      </div>
      <div class="card-body">
        <table class="table">
          <thead>
            <tr>
              <th style="width:130px">模板ID</th>
              <th>模板名称</th>
              <th style="width:120px">合同类型</th>
              <th style="width:90px">适用序列</th>
              <th style="width:70px">版本</th>
              <th style="width:100px">最后更新</th>
              <th style="width:120px">更新人</th>
              <th style="width:80px">使用次数</th>
              <th style="width:90px">状态</th>
              <th style="width:110px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in contracts" :key="record.id">
              <td style="font-family:monospace;font-size:11px">{{ record.id }}</td>
              <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.name }}</td>
              <td><span :class="'badge-' + typeBadge[record.type]">{{ record.type }}</span></td>
              <td>
                <span :class="record.seq === 'ALL' ? 'badge-yellow' : record.seq === 'Y' ? 'badge-blue' : record.seq === 'J' ? 'badge-orange' : 'badge-green'">
                  {{ record.seq }}
                </span>
              </td>
              <td>{{ record.ver }}</td>
              <td>{{ record.updatedAt }}</td>
              <td>{{ record.updater }}</td>
              <td>{{ record.usageCount }}</td>
              <td>
                <span :class="record.status === 'ACTIVE' ? 'badge-green' : 'badge-yellow'">{{ record.status }}</span>
              </td>
              <td style="display:flex;gap:6px">
                <button class="btn btn-sm" @click="showDetail(record)">详情</button>
                <button class="btn btn-sm" @click="showUsageRecord(record)" v-if="record.status === 'ACTIVE'">记录</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 联动规则说明 -->
    <div class="card" style="margin-top:16px">
      <div class="card-header">合同模板 &times; D4 入职工单联动规则</div>
      <div class="card-body">
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:24px">
          <div>
            <div style="font-weight:600;color:#faad14;margin-bottom:8px">自动关联逻辑</div>
            <div style="font-size:12px;line-height:2">
              1. 入职工单 Step3（合同签署）：<br/>
              &nbsp;&nbsp;&bull; Y序列正式 &rarr; 自动填充 CTR-TPL-001<br/>
              &nbsp;&nbsp;&bull; 派驻B表 &rarr; 自动填充 CTR-TPL-002<br/>
              &nbsp;&nbsp;&bull; 任何角色 &rarr; NDA（CTR-TPL-003）必签<br/>
              &nbsp;&nbsp;&bull; L3及以上 &rarr; 竞业限制（CTR-TPL-004）<br/>
              2. 签署后哈希锁定 &rarr; Append-Only J1 日志<br/>
              3. 模板版本变更 &rarr; 现有签署记录不溯及
            </div>
          </div>
          <div>
            <div style="font-weight:600;color:#faad14;margin-bottom:8px">合规红线</div>
            <div style="font-size:12px;line-height:2">
              <span class="badge-red" style="margin-bottom:4px">403 CONTRACT_TEMPLATE_NOT_APPROVED</span><br/>
              使用 DRAFT 状态模板生成合同 &rarr; 拒绝<br/>
              无法务经理签批的自定义模板 &rarr; 拒绝<br/>
              合同签署后修改内容 &rarr; 必须走重签流程<br/>
              合同变更 &rarr; 旧版本归档保留 7 年
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 新建模板弹窗 -->
    <div v-if="newVisible" class="modal-overlay" @click.self="newVisible = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>新建合同模板</span>
          <button class="btn-close" @click="newVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form>
            <div class="form-group"><label>模板名称 *</label><input v-model="newForm.name" placeholder="如：标准劳动合同(Y序列 2026版)" /></div>
            <div class="form-group"><label>合同类型 *</label>
              <select v-model="newForm.type">
                <option value="LABOR">LABOR 劳动合同</option>
                <option value="DISPATCH">DISPATCH 劳务派遣</option>
                <option value="NDA">NDA 保密协议</option>
                <option value="NON_COMPETE">NON_COMPETE 竞业限制</option>
                <option value="PROJECT">PROJECT 项目外包</option>
                <option value="USDT_CONFIRM">USDT_CONFIRM 收款确认书</option>
                <option value="DEPUTY_AUTH">DEPUTY_AUTH 副职授权书</option>
              </select>
            </div>
            <div class="form-group"><label>适用序列 *</label>
              <select v-model="newForm.seq">
                <option value="ALL">ALL 全序列</option>
                <option value="Y">Y序列</option>
                <option value="J">J序列</option>
                <option value="Z">Z序列</option>
              </select>
            </div>
            <div class="form-group"><label>版本号 *</label><input v-model="newForm.version" placeholder="v1.0" /></div>
            <div class="alert alert-warning" style="margin-top:8px">新建模板需 Z-L5A1 法务负责人审批后方可启用</div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="newVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleNew" :disabled="submitting">{{ submitting ? '提交中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>合同模板详情 &middot; {{ currentContract?.id }}</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentContract">
          <table class="descriptions">
            <tr><th>模板名称</th><td>{{ currentContract.name }}</td></tr>
            <tr><th>合同类型</th><td><span :class="'badge-' + typeBadge[currentContract.type]">{{ currentContract.type }}</span></td></tr>
            <tr><th>适用序列</th><td>{{ currentContract.seq }}</td></tr>
            <tr><th>当前版本</th><td><code>{{ currentContract.ver }}</code></td></tr>
            <tr><th>最后更新</th><td>{{ currentContract.updatedAt }} &middot; {{ currentContract.updater }}</td></tr>
            <tr><th>使用次数</th><td>{{ currentContract.usageCount }} 次</td></tr>
            <tr><th>状态</th><td><span :class="currentContract.status === 'ACTIVE' ? 'badge-green' : 'badge-yellow'">{{ currentContract.status }}</span></td></tr>
          </table>
          <div class="divider"></div>
          <div style="font-size:12px;color:#999;line-height:1.8">
            与 D4 入职流程联动：入职工单第3步自动关联本模板，电子签名由 DocuSign 集成，签署后文件哈希写入 J1 审计。
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'

interface Contract {
  id: string
  name: string
  type: string
  seq: string
  ver: string
  updatedAt: string
  updater: string
  status: 'ACTIVE' | 'DRAFT'
  usageCount: number
}

const contracts = ref<Contract[]>([
  { id: 'CTR-TPL-001', name: '标准劳动合同（Y序列 正式员工）', type: 'LABOR', seq: 'Y', ver: 'v3.2', updatedAt: '2026-03-15', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 42 },
  { id: 'CTR-TPL-002', name: '劳务派遣合同（B表 ODC派驻）', type: 'DISPATCH', seq: 'Y/J', ver: 'v2.8', updatedAt: '2026-02-20', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 18 },
  { id: 'CTR-TPL-003', name: '保密协议 NDA（全序列通用）', type: 'NDA', seq: 'ALL', ver: 'v1.5', updatedAt: '2026-01-10', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 374 },
  { id: 'CTR-TPL-004', name: '竞业限制协议（L3及以上）', type: 'NON_COMPETE', seq: 'ALL', ver: 'v2.1', updatedAt: '2025-12-05', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 156 },
  { id: 'CTR-TPL-005', name: '项目外包合同（J序列 阵地）', type: 'PROJECT', seq: 'J', ver: 'v1.3', updatedAt: '2026-03-20', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 9 },
  { id: 'CTR-TPL-006', name: 'USDT收款地址确认书（薪酬相关）', type: 'USDT_CONFIRM', seq: 'ALL', ver: 'v1.0', updatedAt: '2026-04-01', updater: '秋墨(Z-L4A5)', status: 'ACTIVE', usageCount: 145 },
  { id: 'CTR-TPL-007', name: '副职授权书（正式版）', type: 'DEPUTY_AUTH', seq: 'ALL', ver: 'v1.1', updatedAt: '2026-02-01', updater: '秋墨(Z-L4A5)', status: 'DRAFT', usageCount: 0 },
])

const typeBadge: Record<string, string> = {
  LABOR: 'yellow', DISPATCH: 'orange', NDA: 'blue',
  NON_COMPETE: 'red', PROJECT: 'cyan', USDT_CONFIRM: 'purple', DEPUTY_AUTH: 'gray',
}

const activeCount = computed(() => contracts.value.filter(c => c.status === 'ACTIVE').length)
const draftCount = computed(() => contracts.value.filter(c => c.status === 'DRAFT').length)
const totalUsage = computed(() => contracts.value.reduce((s, c) => s + c.usageCount, 0))

const newVisible = ref(false)
const submitting = ref(false)
const detailVisible = ref(false)
const currentContract = ref<Contract | null>(null)
const newForm = ref({ name: '', type: 'LABOR', seq: 'ALL', version: '' })

function showDetail(record: any) {
  currentContract.value = record as Contract
  detailVisible.value = true
}
function showUsageRecord(record: any) {
  toast.info(`模板 ${record.id} 近30天被使用 ${Math.min(record.usageCount, 12)} 次`)
}
function handleNew() {
  submitting.value = true
  setTimeout(() => {
    submitting.value = false
    newVisible.value = false
    toast.success('模板已提交审批，预计 2 工作日内完成（Z-L5A1 审批）')
    newForm.value = { name: '', type: 'LABOR', seq: 'ALL', version: '' }
  }, 800)
}
</script>

<style scoped>
.page-container { padding: 0; }
</style>
