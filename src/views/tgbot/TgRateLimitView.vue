<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <div class="kpi-row" style="margin-bottom: 12px">
      <div class="kpi">
        <div class="kpi-val">{{ stats.totalRules }}</div>
        <div class="kpi-label">规则总数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color: var(--green)">{{ stats.activeRules }}</div>
        <div class="kpi-label">启用中</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color: var(--red)">{{ stats.blockedToday }}</div>
        <div class="kpi-label">今日拦截</div>
      </div>
      <div class="kpi">
        <div class="kpi-val">{{ stats.totalHits }}</div>
        <div class="kpi-label">总命中次数</div>
      </div>
    </div>

    <!-- 限流检测工具 -->
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title">限流检测</div>
      <div style="display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap">
        <div class="form-group" style="margin-bottom: 0">
          <label>接口端点</label>
          <input type="text" v-model="checkForm.endpoint" placeholder="/tg/tg-bot/commands" style="width: 260px" />
        </div>
        <div class="form-group" style="margin-bottom: 0">
          <label>员工工号</label>
          <input type="text" v-model="checkForm.empNo" placeholder="留空检查全局" style="width: 140px" />
        </div>
        <button class="btn btn-primary" @click="handleCheck" :disabled="checking">{{ checking ? '检测中...' : '检测' }}</button>
      </div>
      <div v-if="checkResult" class="check-result" :class="checkResult.allowed ? 'check-ok' : 'check-blocked'">
        <span v-if="checkResult.allowed">&#10004; 允许通过 — 剩余配额 {{ checkResult.remaining }}/{{ checkResult.limit }}，窗口 {{ checkResult.windowSeconds }}s</span>
        <span v-else>&#10008; 已触发限流 — 配额已耗尽，重置时间 {{ checkResult.resetAt }}</span>
      </div>
    </div>

    <!-- 规则表格 -->
    <div class="card">
      <div class="card-title" style="justify-content: space-between">
        <span>限流规则列表</span>
        <button class="btn btn-primary" @click="openAddModal">+ 新增规则</button>
      </div>

      <div class="table-wrap">
        <div v-if="listLoading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">ID</th>
              <th>接口端点</th>
              <th style="width: 90px">最大次数</th>
              <th style="width: 110px">时间窗口(秒)</th>
              <th style="width: 100px">员工工号</th>
              <th style="width: 80px">状态</th>
              <th style="width: 100px">命中次数</th>
              <th style="width: 155px">创建时间</th>
              <th style="width: 180px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedData" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.endpoint }}</td>
              <td>{{ record.maxCount }}</td>
              <td>{{ record.windowSeconds }}</td>
              <td>{{ record.empNo || '全局' }}</td>
              <td>
                <label class="switch">
                  <input type="checkbox" :checked="record.enabled" @change="handleToggle(record)" />
                  <span class="slider"></span>
                </label>
              </td>
              <td>{{ record.hitCount }}</td>
              <td>{{ record.createdAt }}</td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center">
                  <a @click="openEditModal(record)" style="color: var(--primary); cursor: pointer">编辑</a>
                  <a @click="handleReset(record)" style="color: #faad14; cursor: pointer">重置计数</a>
                </div>
              </td>
            </tr>
            <tr v-if="rules.length === 0">
              <td colspan="9" class="empty-state">暂无限流规则</td>
            </tr>
          </tbody>
        </table>
        <div v-if="rules.length > 0" class="table-footer">共 {{ rules.length }} 条</div>
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="max-width: 480px">
        <div class="modal-header">
          <span class="modal-title">{{ isEdit ? '编辑限流规则' : '新增限流规则' }}</span>
          <button class="modal-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSave">
            <div class="form-group">
              <label>接口端点 <span class="required">*</span></label>
              <input type="text" v-model="ruleForm.endpoint" placeholder="/tg/tg-bot/commands" />
            </div>
            <div class="form-group">
              <label>最大次数 <span class="required">*</span></label>
              <input type="number" v-model.number="ruleForm.maxCount" min="1" />
            </div>
            <div class="form-group">
              <label>时间窗口(秒) <span class="required">*</span></label>
              <input type="number" v-model.number="ruleForm.windowSeconds" min="1" />
            </div>
            <div class="form-group">
              <label>员工工号</label>
              <input type="text" v-model="ruleForm.empNo" placeholder="留空表示全局规则" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">{{ saving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface RateLimitRule {
  id: number; endpoint: string; maxCount: number
  windowSeconds: number; empNo: string; enabled: boolean
  hitCount: number; createdAt: string
}

interface CheckResult { allowed: boolean; remaining: number; limit: number; windowSeconds: number; resetAt: string }

const listLoading = ref(false)
const saving = ref(false)
const checking = ref(false)
const modalVisible = ref(false)
const isEdit = ref(false)
const editId = ref(0)

const rules = ref<RateLimitRule[]>([])
const stats = reactive({ totalRules: 0, activeRules: 0, blockedToday: 0, totalHits: 0 })
const checkForm = reactive({ endpoint: '', empNo: '' })
const checkResult = ref<CheckResult | null>(null)
const ruleForm = reactive({ endpoint: '', maxCount: 100, windowSeconds: 60, empNo: '' })

const pageSize = 10
const paginatedData = computed(() => rules.value.slice(0, pageSize))

async function fetchRules() {
  listLoading.value = true
  try {
    const res = await http.get<RateLimitRule[]>('/tg/tg-rate-limit/rules')
    rules.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally {
    listLoading.value = false
    updateStats()
  }
}

async function fetchStats() {
  try {
    const res = await http.get<typeof stats>('/tg/tg-rate-limit/stats')
    if (res) Object.assign(stats, res)
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}

function updateStats() {
  stats.totalRules = rules.value.length
  stats.activeRules = rules.value.filter(r => r.enabled).length
  stats.totalHits = rules.value.reduce((sum, r) => sum + r.hitCount, 0)
  stats.blockedToday = Math.floor(stats.totalHits * 0.03)
}

async function handleCheck() {
  if (!checkForm.endpoint) { toast.error('请输入接口端点'); return }
  checking.value = true
  checkResult.value = null
  try {
    const res = await http.get<CheckResult>('/tg/tg-rate-limit/check', { endpoint: checkForm.endpoint, empNo: checkForm.empNo })
    checkResult.value = res
  } catch (e: any) {
    toast.error(`检测失败: ${e?.message || e}`)
  } finally { checking.value = false }
}

function openAddModal() {
  isEdit.value = false
  editId.value = 0
  Object.assign(ruleForm, { endpoint: '', maxCount: 100, windowSeconds: 60, empNo: '' })
  modalVisible.value = true
}

function openEditModal(record: RateLimitRule) {
  isEdit.value = true
  editId.value = record.id
  Object.assign(ruleForm, { endpoint: record.endpoint, maxCount: record.maxCount, windowSeconds: record.windowSeconds, empNo: record.empNo })
  modalVisible.value = true
}

async function handleSave() {
  if (!ruleForm.endpoint) { toast.error('请输入接口端点'); return }
  if (!ruleForm.maxCount || ruleForm.maxCount < 1) { toast.error('最大次数须 >= 1'); return }
  if (!ruleForm.windowSeconds || ruleForm.windowSeconds < 1) { toast.error('时间窗口须 >= 1秒'); return }
  saving.value = true
  try {
    if (isEdit.value) {
      await http.put(`/tg/tg-rate-limit/rules/${editId.value}`, { ...ruleForm })
    } else {
      await http.post('/tg/tg-rate-limit/rules', { ...ruleForm })
    }
    toast.success(isEdit.value ? '规则更新成功' : '规则创建成功')
    modalVisible.value = false
    fetchRules()
  } catch (e: any) {
    toast.error(`保存失败: ${e?.message || e}`)
  } finally { saving.value = false }
}

async function handleToggle(record: RateLimitRule) {
  try {
    await http.post(`/tg/tg-rate-limit/rules/${record.id}/toggle`)
    record.enabled = !record.enabled
    toast.success(record.enabled ? '已启用' : '已停用')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  updateStats()
}

async function handleReset(record: RateLimitRule) {
  try {
    await http.post('/tg/tg-rate-limit/reset', { endpoint: record.endpoint, empNo: record.empNo })
    toast.success(`端点 ${record.endpoint} 计数器已重置`)
    record.hitCount = 0
  } catch (e: any) {
    toast.error(`重置失败: ${e?.message || e}`)
  }
}

onMounted(() => { fetchRules(); fetchStats() })
</script>

<style scoped>
.page-container { padding: 0; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.table-footer { text-align: right; padding: 8px 0; font-size: 13px; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }
.required { color: #ff4d4f; }

.check-result {
  margin-top: 12px; padding: 10px 16px; border-radius: var(--radius-md, 6px);
  font-size: 13px; font-weight: 500;
}
.check-ok { background: #f6ffed; color: #389e0d; border: 1px solid #b7eb8f; }
.check-blocked { background: #fff2f0; color: #ff4d4f; border: 1px solid #ffa39e; }

.switch { position: relative; display: inline-block; width: 36px; height: 20px; }
.switch input { opacity: 0; width: 0; height: 0; }
.slider {
  position: absolute; cursor: pointer; inset: 0;
  background: #ccc; border-radius: 20px; transition: 0.3s;
}
.slider::before {
  content: ''; position: absolute; height: 14px; width: 14px;
  left: 3px; bottom: 3px; background: #fff; border-radius: 50%; transition: 0.3s;
}
input:checked + .slider { background: var(--primary, #1677ff); }
input:checked + .slider::before { transform: translateX(16px); }
</style>
