import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  getMyWorkbenches,
  type WorkbenchResult,
  type DedicatedWorkbench,
  type GeneralWorkbench,
  type ModuleDefinition,
} from '@/api/workbench'

export const useWorkbenchStore = defineStore('workbench', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  const dedicated = ref<DedicatedWorkbench[]>([])
  const general = ref<GeneralWorkbench | null>(null)
  const activeId = ref<string>('')
  const loading = ref(false)

  // ─── Actions ──────────────────────────────────────────────────────────────

  const MOCK_WORKBENCH: WorkbenchResult = {
    dedicated: [
      {
        id: 'wb-z-l5a1-001',
        type: 'DEDICATED',
        positionCode: 'Z-L5A1',
        positionName: 'HRBP总监',
        sequenceType: 'Z',
        seqOrder: 1,
        enabledModules: [
          { moduleKey: 'HR_MANAGE', moduleName: '员工管理', scope: 'DEDICATED', tier: 'CORE', sortOrder: 1, enabled: true },
          { moduleKey: 'PERF_REVIEW', moduleName: '绩效评审', scope: 'DEDICATED', tier: 'CORE', sortOrder: 2, enabled: true },
          { moduleKey: 'OFFBOARD', moduleName: '清退执行', scope: 'DEDICATED', tier: 'CORE', sortOrder: 3, enabled: true },
          { moduleKey: 'SALARY_VIEW', moduleName: '薪酬查看', scope: 'DEDICATED', tier: 'OPTIONAL', description: '查看全员薪酬数据', sortOrder: 4, enabled: true },
          { moduleKey: 'AUDIT_LOG', moduleName: '审计日志', scope: 'DEDICATED', tier: 'OPTIONAL', description: '查询操作审计记录', sortOrder: 5, enabled: false },
          { moduleKey: 'SALARY_FINALIZE', moduleName: '薪酬终审', scope: 'DEDICATED', tier: 'RESTRICTED', description: '本月薪酬最终审批（需 TOTP）', sortOrder: 6, enabled: false },
        ],
      },
      {
        id: 'wb-y-l4a1-001',
        type: 'DEDICATED',
        positionCode: 'Y-L4A1',
        positionName: '技术序列长',
        sequenceType: 'Y',
        seqOrder: 2,
        enabledModules: [
          { moduleKey: 'TEAM_PERF', moduleName: '团队绩效', scope: 'DEDICATED', tier: 'CORE', sortOrder: 1, enabled: true },
          { moduleKey: 'HC_APPLY', moduleName: 'HC申请', scope: 'DEDICATED', tier: 'CORE', sortOrder: 2, enabled: true },
          { moduleKey: 'RECRUIT_VIEW', moduleName: '招聘看板', scope: 'DEDICATED', tier: 'OPTIONAL', description: '查看部门招聘进度', sortOrder: 3, enabled: true },
        ],
      },
    ],
    general: {
      id: 'general',
      type: 'GENERAL',
      enabledModules: [
        { moduleKey: 'CALENDAR_ALERT', moduleName: '日历·截点预警', scope: 'GENERAL', tier: 'OPTIONAL', sortOrder: 1, enabled: true },
        { moduleKey: 'SHORTCUT_PANEL', moduleName: '快捷方式面板', scope: 'GENERAL', tier: 'OPTIONAL', sortOrder: 2, enabled: true },
      ],
    },
  }

  /** 加载当前用户全部工作台 */
  async function fetchMyWorkbenches() {
    loading.value = true
    try {
      const res = await getMyWorkbenches()
      const data = res as unknown as WorkbenchResult
      dedicated.value = data.dedicated ?? []
      general.value = data.general ?? null
      // 默认激活通用工作台（有实际内容展示），专属工作台仅用于模块配置
      if (!activeId.value) {
        activeId.value = data.general?.id ?? 'general'
      }
    } catch {
      // 后端不可用时回退 mock 数据
      dedicated.value = MOCK_WORKBENCH.dedicated
      general.value = MOCK_WORKBENCH.general
      if (!activeId.value) {
        activeId.value = MOCK_WORKBENCH.general.id
      }
    } finally {
      loading.value = false
    }
  }

  /** 切换激活的工作台 Tab */
  function switchWorkbench(id: string) {
    activeId.value = id
  }

  /** 获取当前激活工作台的模块列表 */
  function activeModules(): ModuleDefinition[] {
    if (activeId.value.startsWith('general')) {
      return general.value?.enabledModules ?? []
    }
    return dedicated.value.find(w => w.id === activeId.value)?.enabledModules ?? []
  }

  return {
    dedicated,
    general,
    activeId,
    loading,
    fetchMyWorkbenches,
    switchWorkbench,
    activeModules,
  }
})
