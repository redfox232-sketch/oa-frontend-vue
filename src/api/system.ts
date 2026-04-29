import { http } from '@/utils/request'

// ─── 用户管理 ─────────────────────────────────────────────────────────────────

export interface SysUserDTO {
  id?: number
  username: string
  flowerName?: string
  email?: string
  phone?: string
  deptId?: number
  empNo: string
  positionCode: string
  sequenceType: 'Z' | 'Y' | 'J'
  gradeLevel?: string
  regionCode?: string
  status: 0 | 1
  roleIds?: number[]
}

/** 分页查询用户 */
export const getUserPage = (params: { page?: number; size?: number; deptId?: number; keyword?: string; status?: number }) =>
  http.get('/system/users', params)

/** 获取用户详情 */
export const getUserById = (id: number) =>
  http.get(`/system/users/${id}`)

/** 新增用户 */
export const createUser = (data: SysUserDTO) =>
  http.post('/system/users', data)

/** 修改用户 */
export const updateUser = (id: number, data: SysUserDTO) =>
  http.put(`/system/users/${id}`, data)

/** 删除用户 */
export const deleteUser = (id: number) =>
  http.delete(`/system/users/${id}`)

/** 启用/禁用账号 */
export const updateUserStatus = (id: number, status: 0 | 1) =>
  http.put(`/system/users/${id}/status`, null, { params: { status } })

/** 分配角色 */
export const assignRoles = (id: number, roleIds: number[]) =>
  http.put(`/system/users/${id}/roles`, roleIds)

/** 重置TOTP */
export const resetTotp = (id: number) =>
  http.put(`/system/users/${id}/reset-totp`)

/** 重置密码（默认密码 Oa@123456） */
export const resetPassword = (id: number, newPassword: string) =>
  http.put(`/system/users/${id}/reset-password`, null, { params: { newPassword } })

// ─── 部门管理 ─────────────────────────────────────────────────────────────────

/** 查询部门树（路径已修正：/system/depts/tree） */
export const getDeptTree = (sequenceType?: string) =>
  http.get('/system/depts/tree', { sequenceType })

/** 获取部门详情 */
export const getDeptById = (id: number) =>
  http.get(`/system/depts/${id}`)

/** 新增部门 */
export const createDept = (data: Record<string, unknown>) =>
  http.post('/system/depts', data)

/** 修改部门 */
export const updateDept = (id: number, data: Record<string, unknown>) =>
  http.put(`/system/depts/${id}`, data)

/** 删除部门 */
export const deleteDept = (id: number) =>
  http.delete(`/system/depts/${id}`)

// ─── 角色管理 ─────────────────────────────────────────────────────────────────

/** 查询角色列表（路径已修正：/system/roles） */
export const getRoleList = () =>
  http.get('/system/roles')

/** 获取角色详情 */
export const getRoleById = (roleId: number) =>
  http.get(`/system/roles/${roleId}`)

/** 获取角色关联菜单 ID 列表 */
export const getRoleMenuIds = (roleId: number) =>
  http.get<number[]>(`/system/roles/${roleId}/menus`)

/** 新增角色 */
export const createRole = (data: Record<string, unknown>) =>
  http.post('/system/roles', data)

/** 更新角色（含菜单权限） */
export const updateRole = (roleId: number, data: Record<string, unknown>) =>
  http.put(`/system/roles/${roleId}`, data)

/** 删除角色 */
export const deleteRole = (roleId: number) =>
  http.delete(`/system/roles/${roleId}`)

/** 更新角色菜单权限 */
export const updateRoleMenus = (roleId: number, menuIds: number[]) =>
  http.put(`/system/roles/${roleId}`, { menuIds })

// ─── 菜单管理 ─────────────────────────────────────────────────────────────────

export interface SysMenu {
  id?: number
  parentId?: number
  menuName: string
  menuType: 'M' | 'C' | 'F'   // 目录/菜单/按钮
  path?: string
  component?: string
  icon?: string
  permission?: string
  sortOrder?: number
  visible?: number
  status?: number
  children?: SysMenu[]
}

/** 获取完整菜单树 */
export const getMenuTree = () =>
  http.get('/system/menus/tree')

/** 获取当前用户动态路由菜单 */
export const getUserRoutes = () =>
  http.get('/system/menus/user-routes')

/** 获取菜单详情 */
export const getMenuById = (menuId: number) =>
  http.get(`/system/menus/${menuId}`)

/** 新增菜单/按钮 */
export const createMenu = (data: SysMenu) =>
  http.post('/system/menus', data)

/** 更新菜单 */
export const updateMenu = (menuId: number, data: SysMenu) =>
  http.put(`/system/menus/${menuId}`, data)

/** 删除菜单 */
export const deleteMenu = (menuId: number) =>
  http.delete(`/system/menus/${menuId}`)
