<template>
  <div class="workbench-page">
    <!-- 加载中 -->
    <div v-if="store.loading" style="padding:40px;text-align:center">
      加载中...
    </div>

    <template v-else>
      <!-- 通用工作台内容（始终显示） -->
      <GeneralWorkbenchView />

      <!-- 已启用的功能模块快捷入口 -->
      <div v-if="enabledWidgets.length > 0" style="margin-top:16px">
        <div style="font-size:13px;color:#999;font-weight:500;margin-bottom:8px">已启用功能</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">
          <div
            v-for="mod in enabledWidgets"
            :key="mod.moduleKey"
            class="widget-card"
            @click="router.push(mod.route)"
          >
            <div class="widget-icon">{{ mod.icon }}</div>
            <div class="widget-body">
              <div class="widget-name">{{ mod.moduleName }}</div>
              <div class="widget-desc">{{ mod.desc }}</div>
            </div>
            <span class="widget-arrow">›</span>
          </div>
        </div>
      </div>

      <!-- 模块配置（折叠区） -->
      <div v-if="dedicatedTabs.length > 0" class="config-collapse" style="margin-top:16px">
        <div class="config-collapse-header" @click="configExpanded = !configExpanded">
          <span>⚙️ 模块配置</span>
          <span class="config-arrow" :class="{ open: configExpanded }">›</span>
        </div>
        <div v-show="configExpanded" style="padding-top:12px">
          <!-- 多岗位切换 tab -->
          <div v-if="dedicatedTabs.length > 1" class="wb-tabs" style="margin-bottom:12px">
            <div
              v-for="wb in dedicatedTabs"
              :key="wb.id"
              class="wb-tab"
              :class="{ active: activeId === wb.id }"
              :style="tabStyle(wb.sequenceType)"
              @click="switchTab(wb.id)"
            >
              <span class="seq-label">{{ seqLabel(wb.sequenceType) }}</span>
              <span class="pos-name">{{ wb.positionName }}</span>
            </div>
          </div>
          <!-- 模块开关 -->
          <div v-if="activeWorkbench">
            <ModuleSection
              title="核心功能"
              tier="CORE"
              :modules="coreModules"
              :position-code="activeWorkbench.positionCode"
              @toggle="onToggle"
            />
            <ModuleSection
              title="可选功能"
              tier="OPTIONAL"
              :modules="optionalModules"
              :position-code="activeWorkbench.positionCode"
              @toggle="onToggle"
            />
            <ModuleSection
              v-if="restrictedModules.length > 0"
              title="受限功能（需 TOTP 验证）"
              tier="RESTRICTED"
              :modules="restrictedModules"
              :position-code="activeWorkbench.positionCode"
              @toggle="onToggle"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- TOTP 验证弹窗（Restricted 模块开启时弹出）-->
    <div v-if="totpVisible" class="modal-overlay" @click.self="cancelTotp">
      <div class="modal-panel" style="max-width:400px">
        <div class="modal-title">身份验证（TOTP）</div>
        <p style="color:#666;margin-bottom:12px">
          启用【{{ pendingModule?.moduleName }}】需要 TOTP 二次验证。
        </p>
        <input
          v-model="totpInput"
          placeholder="请输入 6 位动态码（开发模式：000000）"
          maxlength="6"
          style="font-size:18px;letter-spacing:6px;text-align:center"
          @keyup.enter="confirmTotp"
        />
        <div class="modal-footer">
          <button class="btn" @click="cancelTotp">取消</button>
          <button class="btn btn-primary" @click="confirmTotp">验证并启用</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from '@/utils/toast'
import { useWorkbenchStore } from '@/store/workbench'
import { toggleModule, saveGeneralWorkbench } from '@/api/workbench'
import type { ModuleDefinition, DedicatedWorkbench } from '@/api/workbench'
import GeneralWorkbenchView from './GeneralWorkbenchView.vue'

// --- 模块分组子组件 ---
const ModuleSection = defineComponent({
  name: 'ModuleSection',
  props: {
    title: String,
    tier: String,
    modules: { type: Array as () => ModuleDefinition[], default: () => [] },
    positionCode: String,
  },
  emits: ['toggle'],
  setup(props, { emit }) {
    return () => {
      if (props.modules.length === 0) return null
      return h('div', { style: 'margin-bottom:16px' }, [
        h('div', { style: 'font-size:13px;color:#999;margin:12px 0 8px;font-weight:500' }, props.title),
        h('div', { style: 'display:flex;flex-wrap:wrap;gap:12px' },
          props.modules.map(mod =>
            h('div', {
              key: mod.moduleKey,
              style: [
                'position:relative;width:200px;border-radius:8px;padding:14px 16px;',
                props.tier === 'CORE'
                  ? 'background:#f5f5f5;border:1px solid #e0e0e0'
                  : 'background:#fff;border:1px solid #d9d9d9;box-shadow:0 1px 4px rgba(0,0,0,.06)',
              ].join(''),
            }, [
              props.tier === 'RESTRICTED'
                ? h('span', { style: 'position:absolute;top:10px;right:12px;color:#faad14;font-size:14px' }, '🔒')
                : null,
              h('div', { style: 'font-size:14px;font-weight:500;margin-bottom:6px' }, mod.moduleName),
              h('div', {
                style: 'display:flex;align-items:center;justify-content:space-between',
              }, [
                h('span', { style: 'font-size:11px;color:#bbb' },
                  props.tier === 'CORE' ? '核心功能·不可关闭' : mod.description ?? ''
                ),
                props.tier !== 'CORE'
                  ? h('label', {
                      style: 'position:relative;display:inline-block;width:28px;height:16px;cursor:pointer',
                    }, [
                      h('input', {
                        type: 'checkbox',
                        checked: mod.enabled,
                        style: 'opacity:0;width:0;height:0;position:absolute',
                        onChange: (e: Event) => emit('toggle', mod, (e.target as HTMLInputElement).checked),
                      }),
                      h('span', {
                        style: [
                          'position:absolute;inset:0;border-radius:8px;transition:background 0.2s;',
                          mod.enabled ? 'background:#1677ff' : 'background:#ccc',
                        ].join(''),
                      }),
                      h('span', {
                        style: [
                          'position:absolute;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left 0.2s;',
                          mod.enabled ? 'left:14px' : 'left:2px',
                        ].join(''),
                      }),
                    ])
                  : null,
              ]),
            ])
          )
        ),
      ])
    }
  },
})

// --- Store & State ---
const router = useRouter()
const store = useWorkbenchStore()
const activeId = computed(() => store.activeId)
const configExpanded = ref(false)

const dedicatedTabs = computed(() => store.dedicated)

const activeWorkbench = computed<DedicatedWorkbench | undefined>(() =>
  store.dedicated.find(w => w.id === activeId.value)
)

const coreModules = computed(() =>
  activeWorkbench.value?.enabledModules.filter(m => m.tier === 'CORE') ?? []
)
const optionalModules = computed(() =>
  activeWorkbench.value?.enabledModules.filter(m => m.tier === 'OPTIONAL') ?? []
)
const restrictedModules = computed(() =>
  activeWorkbench.value?.enabledModules.filter(m => m.tier === 'RESTRICTED') ?? []
)

// moduleKey → { icon, route, desc }
const MODULE_META: Record<string, { icon: string; route: string; desc: string }> = {
  ORG_CHART:    { icon: '🏢', route: '/org',           desc: '查看部门组织架构图' },
  PERF_BOARD:   { icon: '📊', route: '/perf/cycle',    desc: '下级绩效评分看板' },
  HC_APPLY:     { icon: '📋', route: '/hc/apply',      desc: '发起或查看 HC 申请' },
  PERF_SCORING: { icon: '✏️', route: '/perf/cycle',    desc: '打开当前绩效打分窗口' },
  SALARY_BRIEF: { icon: '💰', route: '/salary/payroll',desc: '本月薪酬概览与明细' },
  BONUS_ALLOC:  { icon: '🎁', route: '/salary/payroll',desc: '奖金分配（需 TOTP）' },
}

// 当前专属工作台所有已启用的非核心模块 → 用于在内容区展示功能快捷卡片
const enabledWidgets = computed(() => {
  if (!activeWorkbench.value) return []
  return activeWorkbench.value.enabledModules
    .filter(m => m.enabled && m.tier !== 'CORE' && MODULE_META[m.moduleKey])
    .map(m => ({ ...m, ...MODULE_META[m.moduleKey] }))
})

// --- Tab 样式 ---
const SEQ_COLOR: Record<string, string> = {
  Z: '#388BFD',
  Y: '#D4A017',
  J: '#E3B341',
}
const SEQ_LABEL: Record<string, string> = {
  Z: '综合部',
  Y: '编制单位',
  J: '敏捷阵地',
}

function tabStyle(seq: string) {
  const color = SEQ_COLOR[seq] ?? '#888'
  return { borderLeft: `3px solid ${color}` }
}
function seqLabel(seq: string) {
  return SEQ_LABEL[seq] ?? seq
}

// --- TOTP 弹窗逻辑 ---
const totpVisible = ref(false)
const totpInput = ref('')
const pendingModule = ref<ModuleDefinition | null>(null)
const pendingEnabled = ref(false)

function onToggle(mod: ModuleDefinition, enabled: boolean) {
  if (mod.tier === 'RESTRICTED' && enabled) {
    pendingModule.value = mod
    pendingEnabled.value = enabled
    totpInput.value = ''
    totpVisible.value = true
  } else {
    doToggle(mod, enabled)
  }
}

async function confirmTotp() {
  if (!pendingModule.value || !activeWorkbench.value) return
  await doToggle(pendingModule.value, pendingEnabled.value, totpInput.value)
  totpVisible.value = false
  pendingModule.value = null
}

function cancelTotp() {
  pendingModule.value = null
  totpVisible.value = false
}

async function doToggle(mod: ModuleDefinition, enabled: boolean, totpCode?: string) {
  if (!activeWorkbench.value) return
  try {
    await toggleModule(activeWorkbench.value.positionCode, mod.moduleKey, enabled, totpCode)
    mod.enabled = enabled
    toast.success(enabled ? `已启用「${mod.moduleName}」` : `已关闭「${mod.moduleName}」`)
  } catch {
    toast.error('操作失败，请重试')
  }
}

function switchTab(id: string) {
  store.switchWorkbench(id)
}

// --- Init ---
onMounted(async () => {
  await store.fetchMyWorkbenches()
  // 默认选第一个专属工作台供模块配置区使用（通用内容始终显示，不依赖 activeId）
  if (store.dedicated.length > 0) {
    store.switchWorkbench(store.dedicated[0].id)
  }
})
</script>

<style scoped>
.workbench-page {
  padding: 0;
  min-height: 100%;
}

/* 功能卡片 */
.widget-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
}
.widget-card:hover { background: #f0f5ff; border-color: #91caff; box-shadow: 0 2px 8px rgba(22,119,255,.1); }
.widget-icon { font-size: 22px; flex-shrink: 0; }
.widget-body { flex: 1; min-width: 0; }
.widget-name { font-size: 13px; font-weight: 600; color: #333; }
.widget-desc { font-size: 11px; color: #999; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.widget-arrow { font-size: 16px; color: #bbb; font-weight: 700; }

/* 折叠区 */
.config-collapse {
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  overflow: hidden;
  background: #fafafa;
}

.config-collapse-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #555;
  user-select: none;
}
.config-collapse-header:hover { background: #f0f5ff; }

.config-arrow {
  font-size: 16px;
  font-weight: 700;
  color: #aaa;
  transition: transform 0.15s;
  transform: rotate(0deg);
}
.config-arrow.open { transform: rotate(90deg); }

/* 折叠内容区 tab */
.wb-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 16px;
  flex-wrap: nowrap;
  overflow-x: auto;
}

.wb-tab {
  display: flex;
  flex-direction: column;
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid #e8e8e8;
  background: #fff;
  transition: all 0.15s;
  min-width: 100px;
  border-left: 3px solid transparent;
}
.wb-tab:hover { background: #f0f5ff; border-color: #d0e4ff; }
.wb-tab.active { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
.wb-tab .seq-label { font-size: 10px; color: #999; }
.wb-tab .pos-name { font-size: 12px; font-weight: 500; color: #333; margin-top: 2px; }
</style>
