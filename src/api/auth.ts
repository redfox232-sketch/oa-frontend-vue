import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  username: string
  password?: string
}

export interface TotpVerifyRequest {
  challengeToken: string
  totpCode: string
}

export interface UserInfoVO {
  userId: number
  username: string
  flowerName: string
  empNo: string
  positionCode: string
  sequenceType: string
  gradeLevel: string
  regionCode?: string
  avatar?: string
  roles: string[]
  permissions: string[]
}

export interface LoginVO {
  accessToken: string
  refreshToken?: string
  expiresAt: number
  userInfo: UserInfoVO
}

// ─── API ──────────────────────────────────────────────────────────────────────

/**
 * 登录入口（Dev 模式 POST /auth/login → 后端转发 devLogin 直接返回 LoginVO）
 * Prod 模式走 TG OAuth：GET /auth/tg/login → redirect → POST /auth/tg/callback
 */
export const authLogin = (data: LoginRequest) =>
  http.post<LoginVO>('/auth/login', null, { params: { username: data.username } })

/** TOTP 高权限验证（L6 敏感操作/副职变更专用，非普通登录步骤） */
export const authVerifyTotp = (data: TotpVerifyRequest) =>
  http.post<LoginVO>('/auth/totp/verify', data)

/** 获取 TG OAuth 登录链接（Prod 模式） */
export const getTgLoginUrl = () =>
  http.get<string>('/auth/tg/login')

/** 刷新 Token */
export const authRefresh = () =>
  http.post<string>('/auth/refresh')

/** 登出 */
export const authLogout = () =>
  http.post<void>('/auth/logout')
