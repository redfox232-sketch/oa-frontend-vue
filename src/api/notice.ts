import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MsgNotification {
  id: number
  userId: number
  title: string
  content: string
  type: 'SYSTEM' | 'WORKFLOW' | 'PERF' | 'SALARY' | 'ALERT'
  isRead: boolean
  relatedBizKey?: string
  createdAt: string
  readAt?: string
}

export interface PageResult<T> {
  records: T[]
  total: number
  size: number
  current: number
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 分页查询我的通知 */
export const getMyNotifications = (params: {
  page?: number
  size?: number
  unreadOnly?: boolean
}) => http.get<PageResult<MsgNotification>>('/notice', params as Record<string, unknown>)

/** 获取未读消息数量 */
export const getUnreadCount = () =>
  http.get<number>('/notice/unread-count')

/** 全部标为已读 */
export const markAllAsRead = () =>
  http.post<void>('/notice/mark-all-read')
