import router from '.'
import { useAuthStore } from '@/store/auth'

const WHITE_LIST = ['/login', '/403', '/404']

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // 白名单直接放行
  if (WHITE_LIST.includes(to.path)) {
    return next()
  }

  // 未登录 → 跳转登录页
  if (!authStore.isLoggedIn) {
    return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }

  // T-265 死令：J-L1（极客/组员）PC 网页端物理拦截，强制使用 TG Bot
  const posCode = authStore.positionCode
  if (posCode && /^J-L1/i.test(posCode)) {
    return next('/403')
  }

  // 动态路由：首次访问从后端加载菜单
  if (!authStore.routesLoaded) {
    await authStore.loadUserMenus()
    return next(to.fullPath)  // 用 fullPath 字符串重新触发，避免传入未匹配的 route 对象
  }

  // 检查页面级权限
  const requiredPerm = to.meta.permission as string | undefined
  if (requiredPerm && !authStore.hasPermission(requiredPerm)) {
    return next('/403')
  }

  next()
})

// 设置页面标题
router.afterEach((to) => {
  const appTitle = import.meta.env.VITE_APP_TITLE || 'OA系统'
  document.title = to.meta.title ? `${to.meta.title} - ${appTitle}` : appTitle
})
