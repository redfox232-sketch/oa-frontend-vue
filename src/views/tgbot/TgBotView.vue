<template>
  <div class="page-container">
    <div class="card" style="margin-bottom: 16px">
      <div class="card-title">🤖 TG Bot 管理</div>

      <!-- Tabs -->
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'commands' }" @click="activeTab = 'commands'">指令管理</div>
        <div class="tab" :class="{ active: activeTab === 'templates' }" @click="activeTab = 'templates'">消息模板</div>
        <div class="tab" :class="{ active: activeTab === 'delivery' }" @click="activeTab = 'delivery'">投递日志</div>
        <div class="tab" :class="{ active: activeTab === 'ratelimit' }" @click="activeTab = 'ratelimit'">限流规则</div>
      </div>

      <!-- ─── Tab1 指令管理 ──────────────────────────────────────── -->
      <div v-if="activeTab === 'commands'" class="tab-panel">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px">
          <input type="text" v-model="cmdSearch" placeholder="搜索指令名/描述" style="width:220px" />
          <button class="btn btn-primary" @click="openCmdAdd">+ 新增指令</button>
        </div>
        <div class="table-wrap">
          <div v-if="cmdLoading" class="table-loading">加载中...</div>
          <table v-else>
            <thead>
              <tr>
                <th style="width:60px">ID</th>
                <th style="width:110px">指令名</th>
                <th>描述</th>
                <th>Handler</th>
                <th style="width:80px">状态</th>
                <th style="width:90px">注册人</th>
                <th style="width:155px">创建时间</th>
                <th style="width:90px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in paginatedCmds" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.command }}</td>
                <td>{{ record.description }}</td>
                <td>{{ record.handler }}</td>
                <td>
                  <span :class="record.enabled ? 'badge-green' : 'badge-gray'">{{ record.enabled ? '启用' : '停用' }}</span>
                </td>
                <td>{{ record.registeredBy }}</td>
                <td>{{ record.createdAt }}</td>
                <td>
                  <a @click="handleToggleCmd(record)" :style="{ color: record.enabled ? '#ff4d4f' : '#52c41a' }">
                    {{ record.enabled ? '停用' : '启用' }}
                  </a>
                </td>
              </tr>
              <tr v-if="filteredCmds.length === 0">
                <td colspan="8" style="text-align:center;color:#999">暂无数据</td>
              </tr>
            </tbody>
          </table>
          <div v-if="filteredCmds.length > 0" class="table-footer">共 {{ filteredCmds.length }} 条</div>
        </div>
      </div>

      <!-- ─── Tab2 消息模板 ──────────────────────────────────────── -->
      <div v-if="activeTab === 'templates'" class="tab-panel">
        <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
          <button class="btn btn-primary" @click="openTplAdd">+ 新增模板</button>
        </div>
        <div class="table-wrap">
          <div v-if="tplLoading" class="table-loading">加载中...</div>
          <table v-else>
            <thead>
              <tr>
                <th style="width:60px">ID</th>
                <th style="width:150px">模板Code</th>
                <th style="width:140px">模板名称</th>
                <th>内容预览</th>
                <th style="width:120px">备注</th>
                <th style="width:155px">更新时间</th>
                <th style="width:70px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in templates" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.code }}</td>
                <td>{{ record.name }}</td>
                <td><span class="truncate" style="max-width:300px" :title="record.content">{{ record.content }}</span></td>
                <td>{{ record.remark }}</td>
                <td>{{ record.updatedAt }}</td>
                <td><a @click="openTplEdit(record)">编辑</a></td>
              </tr>
              <tr v-if="templates.length === 0">
                <td colspan="7" style="text-align:center;color:#999">暂无数据</td>
              </tr>
            </tbody>
          </table>
          <div v-if="templates.length > 0" class="table-footer">共 {{ templates.length }} 条</div>
        </div>
      </div>

      <!-- ─── Tab3 投递日志 ──────────────────────────────────────── -->
      <div v-if="activeTab === 'delivery'" class="tab-panel">
        <form style="display:flex;gap:12px;align-items:flex-end;margin-bottom:12px;flex-wrap:wrap" @submit.prevent>
          <div class="form-group" style="margin-bottom:0">
            <label>TG ID</label>
            <input type="text" v-model="logSearch.telegramId" placeholder="TG用户ID" style="width:160px" />
          </div>
          <div class="form-group" style="margin-bottom:0">
            <label>状态</label>
            <select v-model="logSearch.status" style="width:130px">
              <option value="">全部</option>
              <option value="PENDING">PENDING</option>
              <option value="SENT">SENT</option>
              <option value="FAILED">FAILED</option>
            </select>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" @click="fetchDeliveryLog">查询</button>
            <button class="btn" @click="resetLogSearch">重置</button>
          </div>
        </form>
        <div class="table-wrap">
          <div v-if="logLoading" class="table-loading">加载中...</div>
          <table v-else>
            <thead>
              <tr>
                <th style="width:60px">ID</th>
                <th style="width:120px">TG用户ID</th>
                <th style="width:140px">模板Code</th>
                <th>内容</th>
                <th style="width:90px">状态</th>
                <th style="width:155px">发送时间</th>
                <th style="width:160px">失败原因</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in deliveryLogs" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.telegramId }}</td>
                <td>{{ record.templateCode }}</td>
                <td><span class="truncate" style="max-width:200px" :title="record.content">{{ record.content }}</span></td>
                <td>
                  <span :class="logBadgeClass[record.status]">{{ record.status }}</span>
                </td>
                <td>{{ record.sentAt }}</td>
                <td>
                  <span v-if="record.status === 'FAILED'" style="color:#ff4d4f;font-size:12px">{{ record.failReason }}</span>
                  <span v-else>—</span>
                </td>
              </tr>
              <tr v-if="deliveryLogs.length === 0">
                <td colspan="7" style="text-align:center;color:#999">暂无数据</td>
              </tr>
            </tbody>
          </table>
          <div v-if="deliveryLogs.length > 0" class="table-footer">共 {{ deliveryLogs.length }} 条</div>
        </div>
      </div>

      <!-- ─── Tab4 限流规则 ──────────────────────────────────────── -->
      <div v-if="activeTab === 'ratelimit'" class="tab-panel">
        <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
          <button class="btn btn-primary" @click="openRuleAdd">+ 新增规则</button>
        </div>
        <div class="table-wrap">
          <div v-if="ruleLoading" class="table-loading">加载中...</div>
          <table v-else>
            <thead>
              <tr>
                <th style="width:60px">ID</th>
                <th>接口端点</th>
                <th style="width:90px">最大次数</th>
                <th style="width:110px">时间窗口(秒)</th>
                <th style="width:100px">员工工号</th>
                <th style="width:80px">状态</th>
                <th style="width:160px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in rateLimitRules" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.endpoint }}</td>
                <td>{{ record.maxCount }}</td>
                <td>{{ record.windowSeconds }}</td>
                <td>{{ record.empNo || '全局' }}</td>
                <td>
                  <span :class="record.enabled ? 'badge-green' : 'badge-gray'">{{ record.enabled ? '启用' : '停用' }}</span>
                </td>
                <td>
                  <a @click="handleToggleRule(record)" :style="{ color: record.enabled ? '#ff4d4f' : '#52c41a' }">
                    {{ record.enabled ? '停用' : '启用' }}
                  </a>
                  <span style="margin:0 8px;color:var(--border)">|</span>
                  <a @click="handleResetCounter(record)" style="color:#faad14">重置计数器</a>
                </td>
              </tr>
              <tr v-if="rateLimitRules.length === 0">
                <td colspan="7" style="text-align:center;color:#999">暂无数据</td>
              </tr>
            </tbody>
          </table>
          <div v-if="rateLimitRules.length > 0" class="table-footer">共 {{ rateLimitRules.length }} 条</div>
        </div>
      </div>
    </div>

    <!-- 新增指令弹窗 -->
    <div v-if="cmdModalVisible" class="modal-overlay" @click.self="cmdModalVisible = false">
      <div class="modal-panel">
        <div class="modal-header">
          <span class="modal-title">新增指令</span>
          <button class="modal-close" @click="cmdModalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleCmdSave">
            <div class="form-group">
              <label>指令名 <span class="required">*</span></label>
              <input type="text" v-model="cmdForm.command" placeholder="/help" />
            </div>
            <div class="form-group">
              <label>描述 <span class="required">*</span></label>
              <input type="text" v-model="cmdForm.description" placeholder="指令描述" />
            </div>
            <div class="form-group">
              <label>Handler <span class="required">*</span></label>
              <input type="text" v-model="cmdForm.handler" placeholder="handler函数名" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="cmdModalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleCmdSave" :disabled="cmdSaving">{{ cmdSaving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 新增/编辑模板弹窗 -->
    <div v-if="tplModalVisible" class="modal-overlay" @click.self="tplModalVisible = false">
      <div class="modal-panel">
        <div class="modal-header">
          <span class="modal-title">{{ isTplEdit ? '编辑模板' : '新增模板' }}</span>
          <button class="modal-close" @click="tplModalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleTplSave">
            <div class="form-group">
              <label>模板Code <span class="required">*</span></label>
              <input type="text" v-model="tplForm.code" :disabled="isTplEdit" placeholder="如: NOTIFY_LOGIN" />
            </div>
            <div class="form-group">
              <label>模板名称 <span class="required">*</span></label>
              <input type="text" v-model="tplForm.name" placeholder="模板显示名称" />
            </div>
            <div class="form-group">
              <label>内容 <span class="required">*</span></label>
              <textarea v-model="tplForm.content" rows="6" placeholder="支持 {变量} 占位符，如：您好 {name}，您的验证码为 {code}"></textarea>
            </div>
            <div class="form-group">
              <label>备注</label>
              <input type="text" v-model="tplForm.remark" placeholder="可选备注" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="tplModalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleTplSave" :disabled="tplSaving">{{ tplSaving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 新增限流规则弹窗 -->
    <div v-if="ruleModalVisible" class="modal-overlay" @click.self="ruleModalVisible = false">
      <div class="modal-panel">
        <div class="modal-header">
          <span class="modal-title">新增限流规则</span>
          <button class="modal-close" @click="ruleModalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleRuleSave">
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
          <button class="btn" @click="ruleModalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleRuleSave" :disabled="ruleSaving">{{ ruleSaving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import {
  listCommands, registerCommand, toggleCommand,
  listTemplates, createTemplate, updateTemplate,
  getDeliveryLog,
  listRateLimitRules, createRateLimitRule, toggleRateLimitRule, resetRateLimit,
} from '@/api/tgbot'

const activeTab = ref('commands')

// ─── 指令管理 ────────────────────────────────────────────────────────────────
const cmdLoading = ref(false)
const cmdSaving = ref(false)
const cmdModalVisible = ref(false)
const cmdSearch = ref('')
const commands = ref<any[]>([])
const cmdForm = reactive({ command: '', description: '', handler: '' })
const filteredCmds = computed(() =>
  cmdSearch.value ? commands.value.filter(c => c.command.includes(cmdSearch.value) || c.description.includes(cmdSearch.value)) : commands.value
)
const paginatedCmds = computed(() => filteredCmds.value.slice(0, 10))
const cmdColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
  { title: '指令名', dataIndex: 'command', key: 'command', width: 110 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: 'Handler', dataIndex: 'handler', key: 'handler' },
  { title: '状态', key: 'enabled', width: 80 },
  { title: '注册人', dataIndex: 'registeredBy', key: 'registeredBy', width: 90 },
  { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 155 },
  { title: '操作', key: 'action', width: 90 },
]
async function fetchCommands() {
  cmdLoading.value = true
  try {
    const res = await listCommands()
    commands.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { cmdLoading.value = false }
}
function openCmdAdd() { Object.assign(cmdForm, { command: '', description: '', handler: '' }); cmdModalVisible.value = true }
async function handleCmdSave() {
  if (!cmdForm.command) { toast.error('请输入指令名，以/开头'); return }
  if (!cmdForm.description) { toast.error('请输入描述'); return }
  if (!cmdForm.handler) { toast.error('请输入Handler'); return }
  cmdSaving.value = true
  try {
    await registerCommand({ ...cmdForm })
    toast.success('指令注册成功')
    cmdModalVisible.value = false
    fetchCommands()
  } catch (e: any) {
    toast.error(`指令注册失败: ${e?.message || e}`)
  } finally { cmdSaving.value = false }
}
async function handleToggleCmd(record: any) {
  try {
    await toggleCommand(record.id)
    record.enabled = !record.enabled
    toast.success(record.enabled ? '已启用' : '已停用')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

// ─── 消息模板 ────────────────────────────────────────────────────────────────
const tplLoading = ref(false)
const tplSaving = ref(false)
const tplModalVisible = ref(false)
const isTplEdit = ref(false)
const templates = ref<any[]>([])
const tplForm = reactive({ id: 0, code: '', name: '', content: '', remark: '' })
const tplColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
  { title: '模板Code', dataIndex: 'code', key: 'code', width: 150 },
  { title: '模板名称', dataIndex: 'name', key: 'name', width: 140 },
  { title: '内容预览', key: 'content', ellipsis: true },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 120 },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 155 },
  { title: '操作', key: 'action', width: 70 },
]
async function fetchTemplates() {
  tplLoading.value = true
  try {
    const res = await listTemplates()
    templates.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { tplLoading.value = false }
}
function openTplAdd() { isTplEdit.value = false; Object.assign(tplForm, { id: 0, code: '', name: '', content: '', remark: '' }); tplModalVisible.value = true }
function openTplEdit(record: any) { isTplEdit.value = true; Object.assign(tplForm, record); tplModalVisible.value = true }
async function handleTplSave() {
  if (!tplForm.code) { toast.error('请输入模板Code'); return }
  if (!tplForm.name) { toast.error('请输入模板名称'); return }
  if (!tplForm.content) { toast.error('请输入模板内容'); return }
  tplSaving.value = true
  try {
    if (isTplEdit.value) {
      await updateTemplate(tplForm.id, tplForm)
    } else {
      await createTemplate(tplForm)
    }
    toast.success(isTplEdit.value ? '模板更新成功' : '模板创建成功')
    tplModalVisible.value = false
    fetchTemplates()
  } catch (e: any) {
    toast.error(`保存失败: ${e?.message || e}`)
  } finally { tplSaving.value = false }
}

// ─── 投递日志 ────────────────────────────────────────────────────────────────
const logLoading = ref(false)
const deliveryLogs = ref<any[]>([])
const logSearch = reactive({ telegramId: '', status: '' as string })
const logBadgeClass: Record<string, string> = { SENT: 'badge-green', FAILED: 'badge-red', PENDING: 'badge-gold' }
const logColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
  { title: 'TG用户ID', dataIndex: 'telegramId', key: 'telegramId', width: 120 },
  { title: '模板Code', dataIndex: 'templateCode', key: 'templateCode', width: 140 },
  { title: '内容', key: 'content', ellipsis: true },
  { title: '状态', key: 'status', width: 90 },
  { title: '发送时间', dataIndex: 'sentAt', key: 'sentAt', width: 155 },
  { title: '失败原因', key: 'failReason', width: 160 },
]
async function fetchDeliveryLog() {
  logLoading.value = true
  try {
    const res = await getDeliveryLog({ page: 1, size: 20, ...logSearch })
    deliveryLogs.value = (res as any)?.records ?? []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { logLoading.value = false }
}
function resetLogSearch() { Object.assign(logSearch, { telegramId: '', status: '' }); fetchDeliveryLog() }

// ─── 限流规则 ────────────────────────────────────────────────────────────────
const ruleLoading = ref(false)
const ruleSaving = ref(false)
const ruleModalVisible = ref(false)
const rateLimitRules = ref<any[]>([])
const ruleForm = reactive({ endpoint: '', maxCount: 100, windowSeconds: 60, empNo: '' })
const ruleColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
  { title: '接口端点', dataIndex: 'endpoint', key: 'endpoint' },
  { title: '最大次数', dataIndex: 'maxCount', key: 'maxCount', width: 90 },
  { title: '时间窗口(秒)', dataIndex: 'windowSeconds', key: 'windowSeconds', width: 110 },
  { title: '员工工号', key: 'empNo', width: 100 },
  { title: '状态', key: 'enabled', width: 80 },
  { title: '操作', key: 'action', width: 160 },
]
async function fetchRateLimitRules() {
  ruleLoading.value = true
  try {
    const res = await listRateLimitRules()
    rateLimitRules.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { ruleLoading.value = false }
}
function openRuleAdd() { Object.assign(ruleForm, { endpoint: '', maxCount: 100, windowSeconds: 60, empNo: '' }); ruleModalVisible.value = true }
async function handleRuleSave() {
  if (!ruleForm.endpoint) { toast.error('请输入接口端点'); return }
  if (!ruleForm.maxCount) { toast.error('请输入最大次数'); return }
  if (!ruleForm.windowSeconds) { toast.error('请输入时间窗口'); return }
  ruleSaving.value = true
  try {
    await createRateLimitRule({ ...ruleForm })
    toast.success('规则创建成功')
    ruleModalVisible.value = false
    fetchRateLimitRules()
  } catch (e: any) {
    toast.error(`规则创建失败: ${e?.message || e}`)
  } finally { ruleSaving.value = false }
}
async function handleToggleRule(record: any) {
  try {
    await toggleRateLimitRule(record.id)
    record.enabled = !record.enabled
    toast.success(record.enabled ? '已启用' : '已停用')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}
async function handleResetCounter(record: any) {
  try {
    await resetRateLimit(record.endpoint)
    toast.success(`端点 ${record.endpoint} 计数器已重置`)
  } catch (e: any) {
    toast.error(`重置失败: ${e?.message || e}`)
  }
}

onMounted(() => {
  fetchCommands()
  fetchTemplates()
  fetchDeliveryLog()
  fetchRateLimitRules()
})
</script>

<style scoped>
.page-container { padding: 0; }

.tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  margin-bottom: 16px;
}
.tab {
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-secondary, #666);
  border-bottom: 2px solid transparent;
  transition: color 0.2s, border-color 0.2s;
  user-select: none;
}
.tab:hover { color: var(--primary, #1677ff); }
.tab.active {
  color: var(--primary, #1677ff);
  border-bottom-color: var(--primary, #1677ff);
  font-weight: 500;
}

.tab-panel { padding: 4px 0; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.table-footer { text-align: right; padding: 8px 0; font-size: 13px; color: #999; }

.truncate {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}

.required { color: #ff4d4f; }
</style>
