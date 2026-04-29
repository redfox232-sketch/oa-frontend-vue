import axios from 'axios'
import type { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { toast } from '@/utils/toast'
import router from '@/router'

const BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''

/** 统一响应结构 */
interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
  timestamp: number
}

// ─── 工作台错误码 → 中文提示（JEF-31）────────────────────────────────────────
const WORKBENCH_ERROR_MESSAGES: Record<number, string> = {
  40301: '非直属上级正职，无权配置该下属工作台',
  40302: '所配置的模块超出该角色权限矩阵允许范围',
  40303: '副职账号无权配置下属工作台权限',
  40304: '不允许跨实体配置工作台权限',
  40305: '该工作台已冻结，请联系直属上级',
  40306: '所选快捷入口超出当前账号权限范围',
  40307: '工作台切换失败，权限令牌已失效，请重新登录',
  40308: '副职账号禁止执行该操作（三大死锁限制）',
  40309: 'B序列（HRBP）不允许设置副职',
  40310: 'C序列L5以下岗位实行扁平化，不允许设置副职',
  40311: '该岗位副职配额已满，无法继续委任',
  40312: '开启受限模块需完成 TOTP 身份验证',
  40313: '当前账号层级禁止访问 PC 端工作台，请使用 TG Bot',
  40314: '正职账号失联超过24小时，副职工作台已降级为只读',
  40901: '该岗位工作台实例已存在，请勿重复创建',
}

const request = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 30_000,
  withCredentials: true,  // 携带 Cookie（Refresh Token，HttpOnly）
  headers: {
    'Content-Type': 'application/json;charset=UTF-8',
  },
})

// ─── 请求拦截：自动附加 Access Token ─────────────────────────────────────────
request.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // ✅ Fix P2: 从 Pinia store 读取内存中的 accessToken，不再从 localStorage 读取
    const { useAuthStore } = await import('@/store/auth')
    const authStore = useAuthStore()
    const token = authStore.accessToken
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ─── 响应拦截：统一处理错误码 ─────────────────────────────────────────────────
// 认证端点：401 时不尝试刷新 Token
const AUTH_ENDPOINTS = ['/auth/dev/login', '/auth/login', '/auth/tg/callback', '/auth/refresh', '/auth/totp/verify']
function isAuthEndpoint(url?: string): boolean {
  if (!url) return false
  return AUTH_ENDPOINTS.some(ep => url.includes(ep))
}

let isRefreshing = false
let pendingRequests: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

// 网络错误 toast：整个会话只弹一次，避免页面切换反复提示
let _netErrShown = false
function showNetworkError() {
  if (!_netErrShown) {
    _netErrShown = true
    toast.error('后端服务未启动，已切换为演示数据')
  }
}

request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    const { code, message: msg, data } = response.data
    if (code === 200) {
      return data as any
    }
    // 业务错误：显示提示
    toast.error(msg || '操作失败')
    return Promise.reject(new Error(msg))
  },
  async (error) => {
    const { response } = error
    if (!response) {
      showNetworkError()
      return Promise.reject(error)
    }

    // 401：Token 过期，尝试刷新（但认证端点自身的 401 不触发刷新）
    if (response.status === 401) {
      if (isAuthEndpoint(error.config?.url)) {
        return Promise.reject(error)
      }
      if (!isRefreshing) {
        isRefreshing = true
        try {
          const newToken = await refreshAccessToken()
          const { useAuthStore } = await import('@/store/auth')
          const authStore = useAuthStore()
          authStore.accessToken = newToken
          // 重放所有等待的请求
          pendingRequests.forEach(({ resolve }) => resolve(newToken))
          pendingRequests = []
          // 重试原请求
          error.config.headers.Authorization = `Bearer ${newToken}`
          return request(error.config)
        } catch (refreshErr) {
          // 刷新失败：reject 所有等待中的请求，防止永久 loading
          pendingRequests.forEach(({ reject }) => reject(refreshErr))
          pendingRequests = []
          const { useAuthStore: getAuthStore } = await import('@/store/auth')
          const store = getAuthStore()
          store.accessToken = null
          toast.error('登录已过期，请重新登录')
          router.push(`/login?redirect=${router.currentRoute.value.fullPath}`)
          return Promise.reject(error)
        } finally {
          isRefreshing = false
        }
      }

      // 已在刷新中，将请求加入队列等待
      return new Promise((resolve, reject) => {
        pendingRequests.push({
          resolve: (token: string) => {
            error.config.headers.Authorization = `Bearer ${token}`
            resolve(request(error.config))
          },
          reject,
        })
      })
    }

    // 403：无权限，先检查是否为工作台专用错误码
    if (response.status === 403) {
      const bizCode = response.data?.code as number | undefined
      if (bizCode && WORKBENCH_ERROR_MESSAGES[bizCode]) {
        toast.error(WORKBENCH_ERROR_MESSAGES[bizCode])
        return Promise.reject(error)
      }
      router.push('/403')
      return Promise.reject(error)
    }

    // 409：冲突（工作台重复创建等）
    if (response.status === 409) {
      const bizCode = response.data?.code as number | undefined
      const msg = (bizCode && WORKBENCH_ERROR_MESSAGES[bizCode])
        ?? response.data?.message
        ?? '操作冲突，请刷新后重试'
      toast.error(msg)
      return Promise.reject(error)
    }

    // 其他错误
    const errMsg = response.data?.message || `请求失败 (${response.status})`
    toast.error(errMsg)
    return Promise.reject(error)
  }
)

async function refreshAccessToken(): Promise<string> {
  const resp = await axios.post(`${BASE_URL}/api/v1/auth/refresh`, {}, { withCredentials: true })
  return resp.data.data as string
}

export default request

/** 带类型的便捷方法 */
export const http = {
  get<T>(url: string, params?: Record<string, unknown>, config?: AxiosRequestConfig): Promise<T> {
    return request.get(url, { params, ...config })
  },
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return request.post(url, data, config)
  },
  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return request.put(url, data, config)
  },
  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return request.delete(url, config)
  },
  upload<T>(url: string, file: File, onProgress?: (percent: number) => void): Promise<T> {
    const formData = new FormData()
    formData.append('file', file)
    return request.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      },
    })
  },
}
