import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import axios from 'axios'
import { http } from '@/utils/request'
import type { LoginRequest, TotpVerifyRequest, LoginVO, UserInfoVO } from '@/api/auth'

const AUTH_BASE = `${import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''}/api/v1`

export const useAuthStore = defineStore('auth', () => {
  // ─── State ────────────────────────────────────────────────────────────────
  // ✅ Fix P2: accessToken 改为仅存内存（Pinia state），不再写 localStorage
  // 防止 XSS 攻击通过 document.cookie/localStorage 窃取 Token
  // Refresh Token 由后端设置 HttpOnly Cookie，前端不可读（withCredentials: true）
  const accessToken = ref<string | null>(null)

  // userInfo 和 permissions 不含敏感凭据，仍可存 localStorage 用于刷新后恢复状态
  const userInfo = ref<UserInfoVO | null>(
    JSON.parse(localStorage.getItem('userInfo') || 'null')
  )
  const routesLoaded = ref(false)
  const permissions = ref<string[]>(
    JSON.parse(localStorage.getItem('permissions') || '[]')
  )

  // ─── Getters ──────────────────────────────────────────────────────────────
  const isLoggedIn = computed(() => !!accessToken.value)
  const currentUser = computed(() => userInfo.value)
  /** 当前用户岗位编号（如 Y-L5A1）*/
  const positionCode = computed(() => userInfo.value?.positionCode ?? '')
  /** ZYJ序列 */
  const sequenceType = computed(() => userInfo.value?.sequenceType ?? '')

  // ─── Actions ──────────────────────────────────────────────────────────────
  /**
   * 登录（Dev模式：按username直接颁发JWT；Prod模式：TG OAuth）
   */
  async function login(payload: LoginRequest) {
    const resp = await axios.post(`${AUTH_BASE}/auth/dev/login`, null, {
      params: { username: payload.username },
      withCredentials: true,
    })
    const res = resp.data.data as LoginVO
    accessToken.value = res.accessToken
    userInfo.value = res.userInfo
    permissions.value = [
      ...(res.userInfo.roles ?? []),
      ...(res.userInfo.permissions ?? []),
    ]
    localStorage.setItem('userInfo', JSON.stringify(res.userInfo))
    localStorage.setItem('permissions', JSON.stringify(permissions.value))
    return res
  }

  /**
   * 第二步：TOTP验证，完成登录
   * ✅ Fix: accessToken 只存内存，不写 localStorage
   */
  async function verifyTotp(payload: TotpVerifyRequest) {
    const res = await http.post<LoginVO>('/auth/totp/verify', payload)

    // accessToken 仅存内存（Pinia ref），避免 XSS 泄露
    accessToken.value = res.accessToken
    userInfo.value = res.userInfo

    // 合并 roles + permissions，确保 ROLE_L6 等角色码在权限列表中（路由过滤用）
    permissions.value = [
      ...(res.userInfo.roles ?? []),
      ...(res.userInfo.permissions ?? []),
    ]

    // userInfo 和 permissions 不含凭据，存 localStorage 用于页面刷新后恢复用户信息展示
    // （页面刷新后 accessToken 会丢失，会触发 /auth/refresh 用 HttpOnly Cookie 重新获取）
    localStorage.setItem('userInfo', JSON.stringify(res.userInfo))
    localStorage.setItem('permissions', JSON.stringify(permissions.value))
    return res
  }

  /**
   * 刷新 Access Token
   * 页面刷新后 accessToken 内存丢失，通过 HttpOnly Refresh Token Cookie 换取新 Token
   */
  async function refreshToken() {
    try {
      const newToken = await http.post<string>('/auth/refresh')
      // ✅ 只存内存
      accessToken.value = newToken
      return true
    } catch {
      return false
    }
  }

  /**
   * 初始化：页面刷新后尝试用 Cookie 中的 Refresh Token 恢复会话
   * 在 App.vue 的 onMounted 中调用
   */
  async function initSession() {
    if (!accessToken.value && userInfo.value) {
      // 有用户信息说明之前已登录，尝试静默刷新 Token
      await refreshToken()
    }
  }

  /**
   * 登出
   */
  async function logout() {
    try {
      await http.post('/auth/logout')
    } catch {
      // 忽略登出接口失败
    } finally {
      _clearAuth()
    }
  }

  /**
   * 判断是否有某权限
   */
  function hasPermission(perm: string): boolean {
    if (!perm) return true
    // L6 超级管理员拥有全部权限
    if (permissions.value.includes('ROLE_L6')) return true
    return permissions.value.includes(perm)
  }

  /**
   * 动态加载菜单路由（首次访问时从后端加载，按权限过滤后挂载到 router）
   */
  async function loadUserMenus() {
    try {
      const { default: routerInstance, asyncRoutes } = await import('@/router/index')
      const accessibleRoutes = _filterAsyncRoutes(asyncRoutes, permissions.value)
      accessibleRoutes.forEach(route => routerInstance.addRoute(route))
    } catch (e) {
      console.error('[AuthStore] 动态路由加载失败', e)
    } finally {
      routesLoaded.value = true
    }
  }

  function _filterAsyncRoutes(routes: RouteRecordRaw[], perms: string[]): RouteRecordRaw[] {
    const isAdmin = perms.includes('ROLE_L6')
    return routes
      .filter(route => {
        const perm = route.meta?.permission as string | undefined
        return !perm || isAdmin || perms.includes(perm)
      })
      .map(route => {
        if (route.children && route.children.length > 0) {
          return { ...route, children: _filterAsyncRoutes(route.children, perms) }
        }
        return route
      })
  }

  function _clearAuth() {
    accessToken.value = null
    userInfo.value = null
    permissions.value = []
    routesLoaded.value = false
    localStorage.removeItem('userInfo')
    localStorage.removeItem('permissions')
  }

  /**
   * 【Dev-only】以指定 positionCode 重新颁发 JWT，使后端数据权限过滤生效
   */
  async function switchRole(newPositionCode: string) {
    const resp = await axios.post(
      `${AUTH_BASE}/auth/dev/switch-role`,
      null,
      { params: { positionCode: newPositionCode }, withCredentials: true }
    )
    const res = resp.data.data as LoginVO
    accessToken.value = res.accessToken
    userInfo.value = res.userInfo
    permissions.value = [...(res.userInfo.roles ?? []), ...(res.userInfo.permissions ?? [])]
    localStorage.setItem('userInfo', JSON.stringify(res.userInfo))
    localStorage.setItem('permissions', JSON.stringify(permissions.value))
    // 重置路由，下次导航重新过滤权限
    routesLoaded.value = false
  }

  return {
    accessToken,
    userInfo,
    routesLoaded,
    permissions,
    isLoggedIn,
    currentUser,
    positionCode,
    sequenceType,
    login,
    verifyTotp,
    refreshToken,
    initSession,
    logout,
    hasPermission,
    loadUserMenus,
    switchRole,
  }
})
