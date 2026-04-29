<template>
  <aside class="sidebar">
    <div class="sidebar-logo">
      <div class="logo-icon">L</div>
      <div class="logo-text">
        <div class="logo-title">L集团OA系统</div>
        <div class="logo-sub">Enterprise Management</div>
      </div>
    </div>

    <div class="sidebar-role">
      <select v-model="currentRole" class="role-select">
        <option v-for="r in roles" :key="r.value" :value="r.value">{{ r.label }}</option>
      </select>
    </div>

    <nav class="sidebar-nav">
      <template v-for="group in navGroups" :key="group.name">
        <div class="nav-group-header" @click="toggleGroup(group.name)">
          <span class="nav-group-icon">{{ group.icon }}</span>
          <span class="nav-group-label">{{ group.name }}</span>
          <span class="nav-group-arrow" :class="{ open: expandedGroups[group.name] }">›</span>
        </div>
        <div v-show="expandedGroups[group.name]" class="nav-group-items">
          <router-link
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="nav-item"
            :class="{ active: isActive(item.path) }"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.badge" class="nav-badge">{{ pendingCount > 99 ? '99+' : pendingCount }}</span>
          </router-link>
        </div>
      </template>
    </nav>

    <div class="sidebar-footer">v2.0 · 白皮书4.0</div>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/store/auth'
import { asyncRoutes } from '@/router/index'
import { toast } from '@/utils/toast'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const pendingCount = ref(5)

const currentRole = computed({
  get: () => authStore.positionCode || 'Y-L4A1',
  set: async (newCode: string) => {
    try {
      await authStore.switchRole(newCode)
      toast.success(`已切换为 ${newCode}`)
      // 用 in-app 导航刷新当前页（避免 router.go(0) 清空内存 accessToken）
      await router.replace({ path: route.path, query: { ...route.query, _t: String(Date.now()) } })
    } catch (e: any) {
      toast.error(`角色切换失败: ${e?.message || e}`)
    }
  },
})

const roles = [
  { value: 'L6', label: 'L6 集团总裁' },
  { value: 'Y-L5A1', label: 'Y-L5A1 中心总裁' },
  { value: 'Y-L5B', label: 'Y-L5B HRBP总监' },
  { value: 'Y-L5C1', label: 'Y-L5C1 行政总监' },
  { value: 'Y-L4A1', label: 'Y-L4A1 GM(业务一号位)' },
  { value: 'Y-L4B', label: 'Y-L4B 综合HRBP' },
  { value: 'Y-L3A1', label: 'Y-L3A1 组长' },
  { value: 'Z-L5A1', label: 'Z-L5A1 大综合部总裁' },
  { value: 'Z-L4A4', label: 'Z-L4A4 行政开支审核主管' },
  { value: 'J-L5A1', label: 'J-L5A1 用人单位总裁' },
  { value: 'J-L4A1', label: 'J-L4A1 业务GM' },
]

const GROUP_ORDER = [
  '首页', '组织架构', '员工管理', '人员调配',
  'HC编制', '绩效考核', '绩效与晋升', '薪酬管理', 'USDT财务',
  '审批中心', '审批配置', '考勤管理', '费用报销',
  '清退离职', '审计合规', '风控预警',
  'L6管理', '系统管理', '安全认证', '设备管理',
  '通知工单', 'TG Bot',
]

const GROUP_ICONS: Record<string, string> = {
  '首页': '🏠',
  '组织架构': '🏢',
  '员工管理': '👥',
  '人员调配': '🔗',
  'HC编制': '📊',
  '绩效考核': '📝',
  '绩效与晋升': '🎯',
  '薪酬管理': '💰',
  'USDT财务': '🔐',
  '审批中心': '✅',
  '审批配置': '⚙️',
  '考勤管理': '📅',
  '费用报销': '💳',
  '清退离职': '⚠️',
  '审计合规': '🔒',
  '风控预警': '🛡️',
  'L6管理': '🚨',
  '系统管理': '⚙️',
  '安全认证': '🔑',
  '设备管理': '📱',
  '通知工单': '🔔',
  'TG Bot': '🤖',
}

interface NavItem {
  path: string
  icon: string
  label: string
  badge?: boolean
}

interface NavGroup {
  name: string
  icon: string
  items: NavItem[]
}

const navGroups = computed<NavGroup[]>(() => {
  const grouped: Record<string, NavItem[]> = {}

  const layout = asyncRoutes.find(r => r.path === '/')
  if (!layout?.children) return []

  for (const child of layout.children) {
    const meta = child.meta as Record<string, unknown> | undefined
    if (!meta || meta.hidden) continue

    const group = (meta.group as string) || '其他'
    const perm = meta.permission as string | undefined
    if (perm && !authStore.hasPermission(perm)) continue

    if (!grouped[group]) grouped[group] = []
    grouped[group].push({
      path: '/' + (child.path || ''),
      icon: (meta.icon as string) || '📄',
      label: (meta.title as string) || child.path || '',
      badge: child.path === 'workflow/approvals' ? true : undefined,
    })
  }

  return GROUP_ORDER
    .filter(name => grouped[name]?.length)
    .map(name => ({
      name,
      icon: GROUP_ICONS[name] || '📁',
      items: grouped[name],
    }))
})

const expandedGroups = reactive<Record<string, boolean>>({
  '首页': true,
  '审批中心': true,
})

function toggleGroup(name: string) {
  expandedGroups[name] = !expandedGroups[name]
}

// 自动展开当前路由所在分组
watchEffect(() => {
  for (const g of navGroups.value) {
    if (g.items.some(i => isActive(i.path))) {
      expandedGroups[g.name] = true
    }
  }
})

function isActive(path: string): boolean {
  if (path === '/dashboard') return route.path === '/dashboard'
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
.sidebar {
  width: 220px;
  min-width: 220px;
  background: #EBF2FF;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100vh;
  border-right: 1px solid #D3E4FF;
}

.sidebar-logo {
  padding: 16px 16px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  box-shadow: 0 2px 8px rgba(44, 108, 255, 0.3);
  flex-shrink: 0;
}

.logo-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.logo-sub {
  font-size: 9px;
  color: var(--text2);
}

.sidebar-role {
  padding: 0 10px 10px;
}

.role-select {
  width: 100%;
  background: #fff;
  color: var(--text);
  border: 1px solid #D3E4FF;
  padding: 6px 8px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
  outline: none;
}
.role-select:focus {
  border-color: var(--primary);
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 8px;
}

.nav-group-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px 6px;
  cursor: pointer;
  user-select: none;
  font-size: 11px;
  font-weight: 600;
  color: var(--text2);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.nav-group-header:hover {
  color: var(--text);
}

.nav-group-icon {
  font-size: 12px;
  width: 16px;
  text-align: center;
}

.nav-group-label {
  flex: 1;
}

.nav-group-arrow {
  font-size: 14px;
  font-weight: 700;
  transition: transform 0.15s;
  transform: rotate(0deg);
  color: #aaa;
}
.nav-group-arrow.open {
  transform: rotate(90deg);
}

.nav-group-items {
  padding-bottom: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px 7px 22px;
  margin: 1px 8px;
  cursor: pointer;
  font-size: 12px;
  color: #3B4A68;
  font-weight: 400;
  background: transparent;
  border-radius: 8px;
  transition: all 0.12s;
  text-decoration: none;
  line-height: 1.3;
}
.nav-item:hover {
  background: rgba(44, 108, 255, 0.08);
}
.nav-item.active {
  color: #fff;
  font-weight: 600;
  background: var(--primary);
}

.nav-icon {
  font-size: 13px;
  width: 18px;
  text-align: center;
  flex-shrink: 0;
}

.nav-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-badge {
  background: #F84721;
  color: #fff;
  font-size: 9px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 8px;
  min-width: 16px;
  text-align: center;
}

.sidebar-footer {
  padding: 8px 14px;
  border-top: 1px solid #D3E4FF;
  font-size: 10px;
  color: var(--text2);
}
</style>
