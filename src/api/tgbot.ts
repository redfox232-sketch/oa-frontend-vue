import { http } from '@/utils/request'

// 指令管理
export const listCommands = () => http.get<any[]>('/tg/tg-bot/commands')
export const registerCommand = (data: { command: string; description: string; handler: string }) =>
  http.post<any>('/tg/tg-bot/commands/register', data)
export const toggleCommand = (id: number) => http.post<void>(`/tg/tg-bot/commands/${id}/toggle-enable`, null)

// 消息模板
export const listTemplates = () => http.get<any[]>('/tg/tg-bot/templates')
export const createTemplate = (data: any) => http.post<any>('/tg/tg-bot/templates', data)
export const updateTemplate = (id: number, data: any) => http.put<any>(`/tg/tg-bot/templates/${id}`, data)

// 投递日志
export const getDeliveryLog = (params: any) => http.get<any>('/tg/tg-bot/delivery-log', params)

// 限流规则（后端路径 /tg/tg-rate-limit，非 /tg/rate-limit）
export const listRateLimitRules = () => http.get<any[]>('/tg/tg-rate-limit/rules')
export const createRateLimitRule = (data: any) => http.post<any>('/tg/tg-rate-limit/rules', data)
export const updateRateLimitRule = (id: number, data: any) => http.put<any>(`/tg/tg-rate-limit/rules/${id}`, data)
export const toggleRateLimitRule = (id: number) => http.post<void>(`/tg/tg-rate-limit/rules/${id}/toggle`, null)
export const resetRateLimit = (endpoint: string) => http.post<void>('/tg/tg-rate-limit/reset', null, { params: { endpoint } })
