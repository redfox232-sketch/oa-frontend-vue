<template>
  <header class="the-header">
    <div class="header-breadcrumb">
      <router-link to="/dashboard" class="breadcrumb-link">首页</router-link>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">{{ pageTitle }}</span>
    </div>

    <div class="header-right">
      <span class="status-online">
        <span class="status-dot" />
        <span class="status-text">在线</span>
      </span>

      <span class="role-tag">{{ authStore.positionCode || 'L6' }}</span>

      <span class="header-time">{{ currentTime }}</span>

      <div class="user-block" @click="showDropdown = !showDropdown">
        <div class="user-avatar">{{ avatarChar }}</div>
        <div class="user-meta">
          <div class="user-name">{{ authStore.userInfo?.flowerName || '用户' }}</div>
          <div class="user-code">{{ authStore.positionCode || '' }}</div>
        </div>
        <span class="user-arrow">▼</span>

        <div v-if="showDropdown" class="dropdown-menu" @click.stop>
          <div class="dropdown-item" @click="goProfile">个人信息</div>
          <div class="dropdown-divider" />
          <div class="dropdown-item dropdown-danger" @click="handleLogout">退出登录</div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/store/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const showDropdown = ref(false)
const currentTime = ref('')
let timer: ReturnType<typeof setInterval>

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': '工作台',
  '/org': '组织架构',
  '/hc/roster': '花名册管理',
  '/position': '岗位管理',
  '/hcdash': '编制大盘',
  '/deployment': '派驻管理',
  '/deputy': '副职管理',
  '/workflow/approvals': '审批中心',
  '/system/settings': '系统设置',
  '/performance/scoring': '绩效评估',
  '/performance/admin-eval': '月度行政考核',
  '/performance/biz-review': '月度业务评语',
  '/performance/grade': '职级流转',
  '/recruit': 'HC招聘',
  '/offboarding/cases': '清退管理',
  '/salary/payroll': '薪酬结算',
  '/salary/bonus': '奖金包管理',
  '/audit/logs': '审计日志',
  '/audit/penetration': '穿透看板',
  '/tgbot': 'TG Bot',
  '/stats': '统计面板',
  '/audit/sla-monitor': 'SLA监控',
  '/workflow/my-applications': '工作流',
  '/profile': '个人信息',
}

const pageTitle = computed(() => {
  for (const [path, title] of Object.entries(PAGE_TITLES)) {
    if (route.path === path || route.path.startsWith(path + '/')) return title
  }
  const matched = route.matched.find(r => r.meta?.title)
  if (matched) return matched.meta.title as string
  return route.path.slice(1).replace(/[/-]/g, ' ')
})

const avatarChar = computed(() => {
  const name = authStore.userInfo?.flowerName
  return name ? name.charAt(0) : 'U'
})

function updateTime() {
  const now = new Date()
  currentTime.value = now.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
    + ' ' + now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function handleClickOutside(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('.user-block')) showDropdown.value = false
}

function goProfile() {
  showDropdown.value = false
  router.push('/profile')
}

async function handleLogout() {
  showDropdown.value = false
  await authStore.logout()
  router.push('/login')
}

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  clearInterval(timer)
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.the-header {
  height: 52px;
  min-height: 52px;
  background: #fff;
  border-bottom: 1px solid #E9E9E9;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.header-breadcrumb {
  font-size: 13px;
  color: var(--text2);
}
.breadcrumb-link {
  color: var(--text2);
  text-decoration: none;
}
.breadcrumb-link:hover {
  color: var(--primary);
}
.breadcrumb-sep {
  margin: 0 6px;
}
.breadcrumb-current {
  color: var(--text);
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: var(--text2);
}

.status-online {
  display: flex;
  align-items: center;
  gap: 5px;
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green);
  display: inline-block;
}
.status-text {
  color: var(--green);
  font-weight: 500;
}

.role-tag {
  padding: 2px 10px;
  background: var(--bg);
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--primary);
}

.header-time {
  font-variant-numeric: tabular-nums;
}

.user-block {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
  transition: background 0.15s;
  position: relative;
}
.user-block:hover {
  background: var(--bg3);
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2C6CFF, #00B4FF);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.user-meta {
  line-height: 1.2;
}
.user-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
}
.user-code {
  font-size: 10px;
  color: var(--text2);
}

.user-arrow {
  font-size: 10px;
  color: var(--text2);
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 4px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: var(--shadow-md);
  min-width: 140px;
  z-index: 100;
  animation: fadeIn 0.15s ease;
}
.dropdown-item {
  padding: 8px 16px;
  font-size: 13px;
  color: var(--text3);
  cursor: pointer;
  transition: background 0.1s;
}
.dropdown-item:first-child { border-radius: 8px 8px 0 0; }
.dropdown-item:last-child { border-radius: 0 0 8px 8px; }
.dropdown-item:hover {
  background: var(--bg3);
  color: var(--primary);
}
.dropdown-danger {
  color: var(--red);
}
.dropdown-danger:hover {
  background: var(--red-light);
  color: var(--red);
}
.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}
</style>
