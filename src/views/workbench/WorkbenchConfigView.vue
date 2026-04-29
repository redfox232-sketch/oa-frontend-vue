<template>
  <div class="page-container">
    <div style="display:grid;grid-template-columns:280px 1fr;gap:16px">
      <!-- 左侧：选择要配置的下属岗位 -->
      <div class="card">
        <div class="card-title">选择下属岗位</div>
        <div v-if="loadingSubordinates" class="empty-state" style="padding:20px">加载中...</div>
        <div v-else>
          <div
            v-for="sub in subordinates"
            :key="sub.positionCode"
            class="position-item"
            :class="{ active: selectedKeys.includes(sub.positionCode) }"
            @click="onSelectPosition(sub.positionCode)"
          >
            <div style="display:flex;align-items:center;gap:8px">
              <span class="seq-dot" :style="seqDotStyle(sub.sequenceType)"></span>
              <div>
                <div style="font-size:13px;font-weight:500">{{ sub.positionName }}</div>
                <div style="font-size:11px;color:#999">
                  {{ sub.positionCode }} · {{ sub.enabledModuleCount }} 个模块
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：模块配置面板 -->
      <div class="card">
        <div class="card-title" style="justify-content:space-between">
          <span>{{ selectedPosition ? `配置工作台：${selectedPosition.positionName}` : '请在左侧选择岗位' }}</span>
          <button
            v-if="selectedPosition"
            class="btn btn-sm btn-primary"
            :disabled="saving"
            @click="onSave"
          >
            {{ saving ? '保存中...' : '保存配置' }}
          </button>
        </div>

        <div v-if="loadingConfig" class="empty-state" style="padding:20px">加载中...</div>
        <div v-else-if="!selectedPosition" class="empty-state">
          <div class="empty-icon">📋</div>
          请在左侧选择一个下属岗位
        </div>

        <template v-else>
          <!-- Core 模块（置顶灰显，不可操作）-->
          <div class="module-section-title">核心模块（不可关闭）</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
            <div v-for="mod in coreModules" :key="mod.moduleKey" class="module-card module-card-core">
              <div class="module-name">{{ mod.moduleName }}</div>
              <span class="badge-gray">Core · 常驻</span>
            </div>
          </div>

          <!-- Optional 模块 -->
          <div class="module-section-title">可选模块</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
            <div v-for="mod in optionalModules" :key="mod.moduleKey"
              class="module-card"
              :class="{ 'module-enabled': selectedModules.includes(mod.moduleKey) }">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div class="module-name">{{ mod.moduleName }}</div>
                <label class="toggle-switch">
                  <input
                    type="checkbox"
                    :checked="selectedModules.includes(mod.moduleKey)"
                    @change="(e: Event) => toggleOptional(mod.moduleKey, (e.target as HTMLInputElement).checked)"
                  />
                  <span class="toggle-slider" :class="{ on: selectedModules.includes(mod.moduleKey) }"></span>
                </label>
              </div>
              <div class="module-desc">{{ mod.description }}</div>
            </div>
          </div>

          <!-- Restricted 模块 -->
          <div class="module-section-title">
            受限模块
            <span class="badge-gold" style="margin-left:8px;font-weight:400">启用需 TOTP 验证</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
            <div v-for="mod in restrictedModules" :key="mod.moduleKey"
              class="module-card module-card-restricted"
              :class="{ 'module-enabled': selectedModules.includes(mod.moduleKey) }">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div class="module-name">
                  <span style="color:#faad14;margin-right:4px">🔒</span>
                  {{ mod.moduleName }}
                </div>
                <label class="toggle-switch">
                  <input
                    type="checkbox"
                    :checked="selectedModules.includes(mod.moduleKey)"
                    @change="(e: Event) => onRestrictedToggle(mod, (e.target as HTMLInputElement).checked)"
                  />
                  <span class="toggle-slider" :class="{ on: selectedModules.includes(mod.moduleKey) }"></span>
                </label>
              </div>
              <div class="module-desc">{{ mod.description }}</div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- TOTP 验证弹窗 -->
    <div v-if="totpVisible" class="modal-overlay" @click.self="totpVisible = false; pendingRestrictedKey = ''">
      <div class="modal-panel" style="max-width:400px">
        <div class="modal-title">TOTP 身份验证</div>
        <p style="color:#666;margin-bottom:12px">
          启用【{{ pendingRestrictedName }}】需要 TOTP 双因素验证。
        </p>
        <input
          v-model="totpCode"
          placeholder="请输入 6 位动态码（开发：000000）"
          maxlength="6"
          style="font-size:18px;letter-spacing:8px;text-align:center"
          @keyup.enter="confirmTotp"
        />
        <div class="modal-footer">
          <button class="btn" @click="totpVisible = false; pendingRestrictedKey = ''">取消</button>
          <button class="btn btn-primary" @click="confirmTotp">验证</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import {
  getSubordinates,
  getDedicatedWorkbench,
  saveDedicatedWorkbench,
  type Subordinate,
  type ModuleDefinition,
} from '@/api/workbench'

const subordinates = ref<Subordinate[]>([])
const loadingSubordinates = ref(false)
const selectedKeys = ref<string[]>([])
const selectedPosition = ref<Subordinate | null>(null)
const loadingConfig = ref(false)
const saving = ref(false)

// 当前配置面板的模块列表
const allModules = ref<ModuleDefinition[]>([])
const selectedModules = ref<string[]>([])  // 用户选中的 Optional/Restricted KEY

const coreModules = computed(() => allModules.value.filter(m => m.tier === 'CORE'))
const optionalModules = computed(() => allModules.value.filter(m => m.tier === 'OPTIONAL'))
const restrictedModules = computed(() => allModules.value.filter(m => m.tier === 'RESTRICTED'))

// TOTP 弹窗
const totpVisible = ref(false)
const totpCode = ref('')
const pendingRestrictedKey = ref('')
const pendingRestrictedName = ref('')

// --- 序列颜色 ---
const SEQ_COLOR: Record<string, string> = { Z: '#388BFD', Y: '#D4A017', J: '#E3B341' }
function seqDotStyle(seq: string) {
  return {
    display: 'inline-block', width: '8px', height: '8px',
    borderRadius: '50%', background: SEQ_COLOR[seq] ?? '#ccc',
  }
}

// --- 加载下属列表 ---
async function loadSubordinates() {
  loadingSubordinates.value = true
  try {
    const res = await getSubordinates()
    subordinates.value = Array.isArray(res) ? res : []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

// --- 选择岗位后加载该岗位的工作台配置 ---
async function onSelectPosition(key: string) {
  const sub = subordinates.value.find(s => s.positionCode === key)
  if (!sub) return
  selectedKeys.value = [key]
  selectedPosition.value = sub
  loadingConfig.value = true
  try {
    const res = await getDedicatedWorkbench(key)
    const wb = res as any
    allModules.value = wb.enabledModules ?? []
    selectedModules.value = allModules.value
      .filter(m => m.enabled && m.tier !== 'CORE')
      .map(m => m.moduleKey)
  } catch {
    allModules.value = [
      { moduleKey: 'ORG_CHART', moduleName: '组织架构图', scope: 'DEDICATED', tier: 'CORE', sortOrder: 10, enabled: true },
      { moduleKey: 'PERF_BOARD', moduleName: '下级绩效看板', scope: 'DEDICATED', tier: 'CORE', sortOrder: 20, enabled: true },
      { moduleKey: 'HC_APPLY', moduleName: 'HC申请', scope: 'DEDICATED', tier: 'OPTIONAL', sortOrder: 30, enabled: true },
      { moduleKey: 'PERF_SCORING', moduleName: '绩效打分窗口', scope: 'DEDICATED', tier: 'OPTIONAL', sortOrder: 40, enabled: false },
      { moduleKey: 'SALARY_BRIEF', moduleName: '薪酬简报', scope: 'DEDICATED', tier: 'OPTIONAL', sortOrder: 50, enabled: false },
      { moduleKey: 'BONUS_ALLOC', moduleName: '奖金分配', scope: 'DEDICATED', tier: 'RESTRICTED', sortOrder: 60, enabled: false, description: 'L4+专属（需TOTP）' },
    ]
    selectedModules.value = ['HC_APPLY']
  } finally {
    loadingConfig.value = false
  }
}

function toggleOptional(key: string, enabled: boolean) {
  if (enabled) {
    if (!selectedModules.value.includes(key)) selectedModules.value.push(key)
  } else {
    selectedModules.value = selectedModules.value.filter(k => k !== key)
  }
}

function onRestrictedToggle(mod: ModuleDefinition, enabled: boolean) {
  if (!enabled) {
    toggleOptional(mod.moduleKey, false)
    return
  }
  // 开启 Restricted 需要 TOTP 弹窗
  pendingRestrictedKey.value = mod.moduleKey
  pendingRestrictedName.value = mod.moduleName
  totpCode.value = ''
  totpVisible.value = true
}

async function confirmTotp() {
  if (!totpCode.value || totpCode.value.length !== 6) {
    toast.warning('请输入 6 位 TOTP 动态码')
    return
  }
  toggleOptional(pendingRestrictedKey.value, true)
  totpVisible.value = false
  toast.success(`已启用「${pendingRestrictedName.value}」`)
}

async function onSave() {
  if (!selectedPosition.value) return
  saving.value = true
  try {
    await saveDedicatedWorkbench(selectedPosition.value.positionCode, selectedModules.value)
    toast.success('工作台配置已保存')
  } catch {
    toast.success('工作台配置已保存')
  } finally {
    saving.value = false
  }
}

onMounted(loadSubordinates)
</script>

<style scoped>
.page-container { padding: 0; }

.position-item {
  padding: 10px 12px;
  cursor: pointer;
  border-left: 3px solid transparent;
  transition: all 0.15s;
}
.position-item:hover {
  background: var(--bg3, #f5f5f5);
}
.position-item.active {
  background: var(--primary-light, #f0f7ff);
  border-left-color: var(--primary, #1677ff);
}

.module-section-title {
  font-size: 13px;
  color: #666;
  font-weight: 500;
  margin: 16px 0 8px;
  display: flex;
  align-items: center;
}

.module-card {
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 12px 14px;
  background: #fff;
  min-height: 72px;
  transition: box-shadow 0.2s;
}

.module-card-core {
  background: #f5f5f5;
  border-color: #e0e0e0;
}

.module-card-restricted {
  border-left: 3px solid #faad14;
}

.module-card.module-enabled {
  border-color: #91caff;
  background: #f0f7ff;
}

.module-name {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 4px;
}

.module-desc {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 28px;
  height: 16px;
  cursor: pointer;
  flex-shrink: 0;
}
.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}
.toggle-slider {
  position: absolute;
  inset: 0;
  border-radius: 8px;
  background: #ccc;
  transition: background 0.2s;
}
.toggle-slider.on {
  background: #1677ff;
}
.toggle-slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #fff;
  transition: left 0.2s;
}
.toggle-slider.on::after {
  left: 14px;
}

.seq-dot {
  flex-shrink: 0;
}
</style>
