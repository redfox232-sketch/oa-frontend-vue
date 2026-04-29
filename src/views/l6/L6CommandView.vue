<template>
  <div class="page-container">
    <!-- Header -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">L6指令控制台</span>
          <span class="badge-red">最高权限</span>
          <span class="badge-gold">需TOTP验证</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <span style="font-size:12px;color:var(--text2)">已执行 {{ executionHistory.length }} 条指令</span>
        </div>
      </div>
    </div>

    <!-- Command Grid -->
    <div class="cmd-grid">
      <div v-for="cmd in commands" :key="cmd.id" class="card cmd-card" @click="openCommand(cmd)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px">
          <span style="font-size:24px">{{ cmd.icon }}</span>
          <span :class="'badge-' + dangerColor[cmd.danger]">{{ dangerLabel[cmd.danger] }}</span>
        </div>
        <div style="font-weight:600;font-size:13px;margin-bottom:4px">{{ cmd.name }}</div>
        <div style="font-size:12px;color:var(--text2);line-height:1.5">{{ cmd.desc }}</div>
      </div>
    </div>

    <!-- Execution History -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">
        <span>指令执行记录</span>
        <span class="badge-gray">{{ executionHistory.length }} 条</span>
      </div>
      <div v-if="historyLoading" class="empty-state">加载中...</div>
      <template v-else-if="executionHistory.length > 0">
        <table>
          <thead>
            <tr>
              <th style="width:130px">执行时间</th>
              <th style="width:130px">指令</th>
              <th style="width:90px">目标EID</th>
              <th>原因</th>
              <th style="width:80px">危险等级</th>
              <th style="width:80px">状态</th>
              <th style="width:90px">执行人</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(h, i) in executionHistory" :key="i">
              <td>{{ h.executedAt }}</td>
              <td style="font-weight:500">{{ h.commandName }}</td>
              <td class="font-mono">{{ h.targetEid }}</td>
              <td class="truncate" style="max-width:200px">{{ h.reason }}</td>
              <td><span :class="'badge-' + dangerColor[h.danger]">{{ dangerLabel[h.danger] }}</span></td>
              <td><span :class="h.success ? 'badge-green' : 'badge-red'">{{ h.success ? '成功' : '失败' }}</span></td>
              <td>{{ h.executor }}</td>
            </tr>
          </tbody>
        </table>
      </template>
      <div v-else class="empty-state">暂无执行记录</div>
    </div>

    <!-- Command Execution Modal -->
    <div v-if="showExec" class="modal-overlay" @click.self="showExec = false">
      <div class="modal-panel" style="width:500px">
        <div class="modal-title">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:20px">{{ activeCmd.icon }}</span>
            <span>{{ activeCmd.name }}</span>
            <span :class="'badge-' + dangerColor[activeCmd.danger]">{{ dangerLabel[activeCmd.danger] }}</span>
          </div>
          <button class="btn-sm" @click="showExec = false">&times;</button>
        </div>

        <div v-if="activeCmd.danger === 'critical'" class="alert alert-error" style="margin-bottom:16px">
          <strong>极高风险操作</strong>
          <div style="font-size:12px;margin-top:4px">此操作不可逆，请确认目标信息准确无误后再执行。</div>
        </div>
        <div v-else-if="activeCmd.danger === 'high'" class="alert alert-warning" style="margin-bottom:16px">
          <strong>高风险操作</strong>
          <div style="font-size:12px;margin-top:4px">执行后将立即生效，请谨慎操作。</div>
        </div>

        <div class="form-group">
          <label>目标员工EID <span style="color:red">*</span></label>
          <input v-model="execForm.targetEid" placeholder="请输入目标员工工号" />
        </div>
        <div class="form-group" v-if="activeCmd.id === 'hc-reconfig'">
          <label>HC调整参数 <span style="color:red">*</span></label>
          <input v-model="execForm.param" placeholder="如：dept=TECH,delta=+2" />
        </div>
        <div class="form-group" v-if="activeCmd.id === 'appoint-proxy' || activeCmd.id === 'revoke-proxy'">
          <label>代理人EID</label>
          <input v-model="execForm.proxyEid" placeholder="代理人员工工号" />
        </div>
        <div class="form-group">
          <label>执行原因 <span style="color:red">*</span></label>
          <textarea v-model="execForm.reason" rows="3" placeholder="请说明执行原因"></textarea>
        </div>
        <div class="form-group">
          <label>TOTP验证码 <span style="color:red">*</span></label>
          <input v-model="execForm.totp" placeholder="6位动态验证码" maxlength="6" style="width:160px;letter-spacing:4px;font-weight:600;font-size:16px" />
        </div>

        <div class="modal-footer">
          <button class="btn" @click="showExec = false">取消</button>
          <button :class="['btn', activeCmd.danger === 'critical' ? 'btn-red' : 'btn-primary']" @click="executeCommand" :disabled="executing">
            {{ executing ? '执行中...' : '确认执行' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface Command {
  id: string; name: string; desc: string; icon: string
  danger: 'critical' | 'high' | 'medium' | 'low'; endpoint: string
}

const dangerLabel: Record<string, string> = { critical: '极高', high: '高', medium: '中', low: '低' }
const dangerColor: Record<string, string> = { critical: 'red', high: 'gold', medium: 'blue', low: 'green' }

const commands: Command[] = [
  { id: 'fire', name: '解雇指令', desc: '立即终止目标员工劳动关系，冻结所有权限', icon: '\u{1F6D1}', danger: 'critical', endpoint: '/api/l6-command/fire' },
  { id: 'freeze', name: '冻结账号', desc: '冻结目标员工所有系统权限，禁止登录', icon: '\u{2744}\u{FE0F}', danger: 'high', endpoint: '/api/l6-command/freeze' },
  { id: 'unfreeze-l6', name: '解冻账号', desc: '恢复被冻结账号的所有系统权限', icon: '\u{1F525}', danger: 'medium', endpoint: '/api/l6-command/unfreeze-l6' },
  { id: 'emergency-freeze', name: '紧急冻结', desc: '紧急状态下冻结全域或指定范围账号', icon: '\u{26A0}\u{FE0F}', danger: 'critical', endpoint: '/api/l6-command/emergency-freeze' },
  { id: 'lift-freeze', name: '解除紧急冻结', desc: '解除紧急冻结状态，恢复正常运行', icon: '\u{1F513}', danger: 'high', endpoint: '/api/l6-command/lift-freeze' },
  { id: 'hc-reconfig', name: 'HC重配', desc: '重新分配部门HC配额，绕过常规审批', icon: '\u{1F4CA}', danger: 'high', endpoint: '/api/l6-command/hc-reconfig' },
  { id: 'appoint-proxy', name: '委任代理', desc: '为指定岗位委任临时代理人', icon: '\u{1F465}', danger: 'medium', endpoint: '/api/l6-command/appoint-proxy' },
  { id: 'revoke-proxy', name: '撤销代理', desc: '撤销已委任的代理人权限', icon: '\u{1F6AB}', danger: 'medium', endpoint: '/api/l6-command/revoke-proxy' },
  { id: 'force-score-review', name: '强制评分复核', desc: '强制发起绩效评分复核流程', icon: '\u{1F50D}', danger: 'low', endpoint: '/api/l6-command/force-score-review' },
  { id: 'activate-exec', name: '激活执行', desc: '激活待执行的管理指令或流程', icon: '\u{26A1}', danger: 'medium', endpoint: '/api/l6-command/activate-exec' },
]

const showExec = ref(false)
const executing = ref(false)
const activeCmd = ref<Command>(commands[0])
const execForm = reactive({ targetEid: '', reason: '', totp: '', param: '', proxyEid: '' })

const historyLoading = ref(false)
const executionHistory = ref<any[]>([])

function openCommand(cmd: Command) {
  activeCmd.value = cmd
  Object.assign(execForm, { targetEid: '', reason: '', totp: '', param: '', proxyEid: '' })
  showExec.value = true
}

async function executeCommand() {
  if (!execForm.targetEid.trim()) { toast.warning('请输入目标员工EID'); return }
  if (!execForm.reason.trim()) { toast.warning('请填写执行原因'); return }
  if (!execForm.totp || execForm.totp.length !== 6) { toast.warning('请输入6位TOTP验证码'); return }

  executing.value = true
  try {
    await http.post(activeCmd.value.endpoint, {
      targetEid: execForm.targetEid,
      reason: execForm.reason,
      totp: execForm.totp,
      param: execForm.param || undefined,
      proxyEid: execForm.proxyEid || undefined,
    })
    toast.success(`${activeCmd.value.name} 执行成功`)
    showExec.value = false
    fetchHistory()
  } catch (e: any) {
    toast.error(`执行失败: ${e?.message || e}`)
  } finally { executing.value = false }
}

async function fetchHistory() {
  historyLoading.value = true
  try {
    const data = await http.get<any[]>('/api/l6-command/history')
    executionHistory.value = data
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally { historyLoading.value = false }
}

onMounted(fetchHistory)
</script>

<style scoped>
.page-container { padding: 0; }
.cmd-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}
.cmd-card {
  cursor: pointer;
  transition: all 0.2s;
  padding: 16px;
}
.cmd-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-error { background: var(--red-light); color: var(--red); border: 1px solid var(--red-border); }
.alert-warning { background: var(--gold-light); color: var(--gold2); border: 1px solid var(--gold-border); }
</style>
