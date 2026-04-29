import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { title: '登录', hidden: true },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/403View.vue'),
    meta: { title: '无权限', hidden: true },
  },
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/error/404View.vue'),
    meta: { title: '页面不存在', hidden: true },
  },
]

// 权限控制的动态路由，由 auth store 按权限过滤后动态挂载
export const asyncRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/components/Layout/BasicLayout.vue'),
    redirect: '/dashboard',
    children: [
      // 工作台
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: { title: '仪表盘', icon: '🏠', group: '首页' },
      },
      {
        path: 'workbench',
        name: 'Workbench',
        component: () => import('@/views/workbench/WorkbenchView.vue'),
        meta: { title: '我的工作台', icon: '🖥️', group: '首页', permission: 'workbench:view' },
      },
      {
        path: 'workbench/config',
        name: 'WorkbenchConfig',
        component: () => import('@/views/workbench/WorkbenchConfigView.vue'),
        meta: { title: '工作台配置', icon: '⚙️', hidden: true, permission: 'workbench:config' },
      },
      // ── HR 模块 ──────────────────────────────────────────────────────────────
      {
        path: 'hr/employees',
        name: 'EmployeeList',
        component: () => import('@/views/hr/EmployeeListView.vue'),
        meta: { title: '员工档案', icon: '👥', group: '员工管理', permission: 'hr:employee:list' },
      },
      {
        path: 'hr/onboarding',
        name: 'Onboarding',
        component: () => import('@/views/hr/OnboardingView.vue'),
        meta: { title: '入职管理', icon: '📋', group: '员工管理', permission: 'hr:onboard:list' },
      },
      {
        // JEF-73 #16: USDT收款地址变更三方并行联审
        path: 'hr/usdt-approval',
        name: 'UsdtAddressApproval',
        component: () => import('@/views/hr/UsdtAddressApprovalView.vue'),
        meta: { title: 'USDT地址变更审批(#16)', icon: '🔐', group: 'USDT财务', permission: 'hr:usdt:approve' },
      },
      {
        path: 'org',
        name: 'OrgChart',
        component: () => import('@/views/org/OrgView.vue'),
        meta: { title: '组织架构', icon: '🏢', group: '组织架构', permission: 'org:chart:view' },
      },
      {
        path: 'position',
        name: 'Position',
        component: () => import('@/views/position/PositionView.vue'),
        meta: { title: '岗位管理', icon: '🗂️', group: '组织架构', permission: 'position:manage:view' },
      },
      {
        // P-A3-07: A3岗位管理列表（含状态机/Badge/审批入口，JEF-96）
        path: 'org/positions',
        name: 'A3PositionList',
        component: () => import('@/views/position/A3PositionListView.vue'),
        meta: { title: 'A3岗位管理', icon: '📍', group: '组织架构', permission: 'a3:position:view' },
      },
      {
        // P-A3-09: HC配额看板（JEF-96）
        path: 'org/hc-quota',
        name: 'A3HCQuota',
        component: () => import('@/views/position/A3HCQuotaView.vue'),
        meta: { title: 'HC配额看板', icon: '📊', group: 'HC编制', permission: 'a3:hc:view' },
      },
      // ── HC 编制 ──────────────────────────────────────────────────────────────
      {
        path: 'hc/roster',
        name: 'HCRoster',
        component: () => import('@/views/hc/RosterView.vue'),
        meta: { title: '花名册', icon: '📋', group: 'HC编制', permission: 'hc:roster:list' },
      },
      {
        path: 'hc/pool',
        name: 'HCPool',
        component: () => import('@/views/hc/PoolView.vue'),
        meta: { title: '编制池', icon: '📊', group: 'HC编制', permission: 'hc:pool:list' },
      },
      {
        path: 'hcdash',
        name: 'HCDash',
        component: () => import('@/views/hcdash/HCDashView.vue'),
        meta: { title: '编制大盘', icon: '📈', group: 'HC编制', permission: 'hc:dash:view' },
      },
      {
        path: 'hc/apply',
        name: 'HCApply',
        component: () => import('@/views/hc/ApplyView.vue'),
        meta: { title: 'HC申请', icon: '🔍', group: 'HC编制', permission: 'hc:apply:list' },
      },
      {
        path: 'recruit',
        name: 'Recruit',
        component: () => import('@/views/recruit/RecruitView.vue'),
        meta: { title: '招聘管理', icon: '🎯', group: 'HC编制', permission: 'recruit:hc:list' },
      },
      // ── 绩效 ─────────────────────────────────────────────────────────────────
      {
        path: 'performance/self-eval',
        name: 'SelfEval',
        component: () => import('@/views/performance/SelfEvalView.vue'),
        meta: { title: '员工自评', icon: '📝', group: '绩效考核', permission: 'perf:self:view' },
      },
      {
        path: 'performance/scoring',
        name: 'PerfScoring',
        component: () => import('@/views/performance/ScoringView.vue'),
        meta: { title: '绩效打分(6-3-1)', icon: '🎯', group: '绩效考核', permission: 'perf:scoring:view' },
      },
      {
        path: 'performance/admin-eval',
        name: 'AdminEval',
        component: () => import('@/views/performance/AdminEvalView.vue'),
        meta: { title: '行政考核(F2)', icon: '📑', group: '绩效考核', permission: 'perf:admin:view' },
      },
      {
        path: 'performance/biz-review',
        name: 'BizReview',
        component: () => import('@/views/performance/BizReviewView.vue'),
        meta: { title: '业务评语(F3)', icon: '📄', group: '绩效考核', permission: 'perf:bizreview:view' },
      },
      {
        path: 'performance/tripartite',
        name: 'Tripartite',
        component: () => import('@/views/performance/TripartiteView.vue'),
        meta: { title: '三方评估', icon: '🤝', group: '绩效考核', permission: 'perf:tripartite:view' },
      },
      {
        path: 'performance/result',
        name: 'PerfResult',
        component: () => import('@/views/performance/ResultView.vue'),
        meta: { title: '绩效结果', icon: '📊', group: '绩效与晋升', permission: 'perf:result:view' },
      },
      {
        path: 'performance/grade',
        name: 'Grade',
        component: () => import('@/views/performance/GradeView.vue'),
        meta: { title: '职级流转(G2)', icon: '🎖️', group: '绩效与晋升', permission: 'perf:grade:view' },
      },
      {
        path: 'performance/promotion',
        name: 'Promotion',
        component: () => import('@/views/performance/PromotionView.vue'),
        meta: { title: '晋升管理', icon: '🚀', group: '绩效与晋升', permission: 'perf:promotion:view' },
      },
      // ── 薪酬 ─────────────────────────────────────────────────────────────────
      {
        path: 'salary/payroll',
        name: 'Payroll',
        component: () => import('@/views/salary/PayrollView.vue'),
        meta: { title: '薪酬结算', icon: '💰', group: '薪酬管理', permission: 'salary:payroll:view' },
      },
      {
        path: 'salary/payment',
        name: 'Payment',
        component: () => import('@/views/salary/PaymentView.vue'),
        meta: { title: '打款管理', icon: '💳', group: '薪酬管理', permission: 'salary:payment:view' },
      },
      {
        path: 'salary/bonus',
        name: 'Bonus',
        component: () => import('@/views/salary/BonusView.vue'),
        meta: { title: '奖金包(I1)', icon: '💎', group: '薪酬管理', permission: 'salary:bonus:view' },
      },
      {
        path: 'salary/exchange',
        name: 'Exchange',
        component: () => import('@/views/salary/ExchangeView.vue'),
        meta: { title: '汇率管理', icon: '💱', group: '薪酬管理', permission: 'salary:exchange:view' },
      },
      // ── 日常办公 ─────────────────────────────────────────────────────────────
      {
        path: 'workflow/approvals',
        name: 'ApprovalList',
        component: () => import('@/views/workflow/ApprovalListView.vue'),
        meta: { title: '审批中心', icon: '✅', group: '审批中心', permission: 'workflow:approval:list' },
      },
      {
        path: 'workflow/leave',
        name: 'LeaveApply',
        component: () => import('@/views/workflow/LeaveApplyView.vue'),
        meta: { title: '请假申请', icon: '📅', group: '考勤管理', permission: 'workflow:leave:apply' },
      },
      {
        path: 'workflow/my-applications',
        name: 'MyApplications',
        component: () => import('@/views/workflow/MyApplicationsView.vue'),
        meta: { title: '我的申请', icon: '📋', group: '审批中心', permission: 'workflow:my:view' },
      },
      {
        path: 'workflow/trip',
        name: 'TripApply',
        component: () => import('@/views/workflow/TripApplyView.vue'),
        meta: { title: '出差申请', icon: '✈️', group: '考勤管理', permission: 'workflow:leave:apply' },
      },
      {
        // JEF-85 #41a/#41b: 跨序列调动 & 工号注销
        path: 'workflow/transfer-approval',
        name: 'TransferApproval',
        component: () => import('@/views/workflow/TransferApprovalView.vue'),
        meta: { title: '调动/注销审批(#41)', icon: '🔄', group: '人员调配', permission: 'workflow:transfer:manage' },
      },
      {
        path: 'attendance/checkin',
        name: 'CheckIn',
        component: () => import('@/views/attendance/CheckInView.vue'),
        meta: { title: '打卡签到', icon: '📍', group: '考勤管理', permission: 'attendance:checkin:view' },
      },
      {
        path: 'attendance/report',
        name: 'AttendanceReport',
        component: () => import('@/views/attendance/ReportView.vue'),
        meta: { title: '考勤报表', icon: '📊', group: '考勤管理', permission: 'attendance:report:view' },
      },
      {
        path: 'expense/apply',
        name: 'ExpenseApply',
        component: () => import('@/views/expense/ExpenseApplyView.vue'),
        meta: { title: '费用报销', icon: '💳', group: '费用报销', permission: 'expense:apply:view' },
      },
      {
        path: 'notice',
        name: 'Notice',
        component: () => import('@/views/notice/NoticeView.vue'),
        meta: { title: '消息通知', icon: '🔔', group: '通知工单', permission: 'notice:view' },
      },
      // ── 清退 ─────────────────────────────────────────────────────────────────
      {
        path: 'offboarding/cases',
        name: 'OffboardingCases',
        component: () => import('@/views/offboarding/CasesView.vue'),
        meta: { title: '清退执行(H2)', icon: '⚠️', group: '清退离职', permission: 'offboard:case:list' },
      },
      {
        path: 'offboarding/dual-sign',
        name: 'DualSign',
        component: () => import('@/views/offboarding/DualSignView.vue'),
        meta: { title: '双签确认', icon: '✍️', group: '清退离职', permission: 'offboard:dualsign:view' },
      },
      // ── 审计合规 ─────────────────────────────────────────────────────────────
      {
        path: 'audit/penetration',
        name: 'Penetration',
        component: () => import('@/views/audit/PenetrationView.vue'),
        meta: { title: '穿透看板(J2)', icon: '👁️', group: '审计合规', permission: 'audit:penetration:view' },
      },
      {
        path: 'audit/logs',
        name: 'AuditLogs',
        component: () => import('@/views/audit/LogsView.vue'),
        meta: { title: '审计日志(J1)', icon: '🔒', group: '审计合规', permission: 'audit:log:view' },
      },
      {
        path: 'audit/isolation',
        name: 'IsolationAudit',
        component: () => import('@/views/audit/IsolationAuditView.vue'),
        meta: { title: 'B表隔离审计(E1)', icon: '🛡️', group: '审计合规', permission: 'j1:audit:query' },
      },
      {
        path: 'audit/alerts',
        name: 'AuditAlerts',
        component: () => import('@/views/audit/AlertsView.vue'),
        meta: { title: '告警中心', icon: '⚠️', group: '风控预警', permission: 'audit:alert:view' },
      },
      {
        path: 'audit/contract',
        name: 'Contract',
        component: () => import('@/views/audit/ContractView.vue'),
        meta: { title: '合同模板库(J4)', icon: '📜', group: '风控预警', permission: 'audit:contract:view' },
      },
      {
        path: 'audit/blackswan',
        name: 'BlackSwan',
        component: () => import('@/views/audit/BlackSwanView.vue'),
        meta: { title: '黑天鹅雷达', icon: '🦢', group: '风控预警', permission: 'audit:blackswan:view' },
      },
      {
        path: 'audit/sla-monitor',
        name: 'SlaMonitor',
        component: () => import('@/views/audit/SlaMonitorView.vue'),
        meta: { title: 'SLA健康大盘', icon: '📡', group: '风控预警', permission: 'audit:sla:view' },
      },
      {
        // JEF-86 #34: J1审计签批工单
        path: 'audit/signoff',
        name: 'AuditSignoff',
        component: () => import('@/views/audit/SignoffView.vue'),
        meta: { title: '审计签批(#34)', icon: '✍️', group: '审计合规', permission: 'audit:signoff:view' },
      },
      {
        // JEF-86 #35: 敏感数据导出申请
        path: 'audit/export-apply',
        name: 'AuditExportApply',
        component: () => import('@/views/audit/ExportApplyView.vue'),
        meta: { title: '数据导出申请(#35)', icon: '📤', group: '审计合规', permission: 'audit:export:apply' },
      },
      {
        // JEF-86 #36: 月度审计报告
        path: 'audit/monthly-report',
        name: 'AuditMonthlyReport',
        component: () => import('@/views/audit/MonthlyReportView.vue'),
        meta: { title: '月度审计报告(#36)', icon: '📅', group: '审计合规', permission: 'audit:report:view' },
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('@/views/stats/StatsView.vue'),
        meta: { title: '统计面板', icon: '📊', group: '风控预警', permission: 'stats:view' },
      },
      // ── 系统管理 ──────────────────────────────────────────────────────────────
      {
        path: 'system/users',
        name: 'UserManage',
        component: () => import('@/views/system/UserManageView.vue'),
        meta: { title: '用户管理', icon: '👤', group: '系统管理', permission: 'system:user:list' },
      },
      {
        path: 'system/roles',
        name: 'RoleManage',
        component: () => import('@/views/system/RoleManageView.vue'),
        meta: { title: '角色管理', icon: '🛡️', group: '系统管理', permission: 'system:role:list' },
      },
      {
        path: 'system/depts',
        name: 'DeptManage',
        component: () => import('@/views/system/DeptManageView.vue'),
        meta: { title: '部门管理', icon: '🏗️', group: '系统管理', permission: 'system:dept:list' },
      },
      {
        path: 'system/menus',
        name: 'MenuManage',
        component: () => import('@/views/system/MenuManageView.vue'),
        meta: { title: '菜单管理', icon: '📑', group: '系统管理', permission: 'system:menu:list' },
      },
      {
        path: 'system/hrbp-assist',
        name: 'HrbpAssist',
        component: () => import('@/views/system/HrbpAssistView.vue'),
        meta: { title: 'HRBP辅助绑定', icon: '🔗', group: '系统管理', permission: 'system:hrbp:assist' },
      },
      {
        path: 'system/settings',
        name: 'SystemSettings',
        component: () => import('@/views/system/SystemSettingsView.vue'),
        meta: { title: '系统配置(L6)', icon: '🔐', group: '系统管理', permission: 'system:settings:view' },
      },
      {
        path: 'system/devices',
        name: 'DeviceManage',
        component: () => import('@/views/system/DeviceView.vue'),
        meta: { title: 'BYOD设备管理(E6)', icon: '📱', group: '设备管理', permission: 'device:list' },
      },
      // ── L6 特殊审批通道（JEF-84 #37-40）──────────────────────────────────────
      {
        path: 'l6/sanction',
        name: 'L6Sanction',
        component: () => import('@/views/l6/L6SanctionView.vue'),
        meta: { title: 'L6制裁指令(#37)', icon: '🚨', group: 'L6管理', permission: 'l6:sanction:manage' },
      },
      {
        path: 'l6/hc-override',
        name: 'L6HcOverride',
        component: () => import('@/views/l6/L6HcOverrideView.vue'),
        meta: { title: 'L6超编裁决(#38)', icon: '⚖️', group: 'L6管理', permission: 'l6:hc:override' },
      },
      {
        path: 'l6/rate-override',
        name: 'L6RateOverride',
        component: () => import('@/views/l6/L6RateOverrideView.vue'),
        meta: { title: 'L6汇率覆盖(#39)', icon: '💱', group: 'L6管理', permission: 'l6:rate:override' },
      },
      {
        path: 'l6/deadlock-unlock',
        name: 'L6DeadlockUnlock',
        component: () => import('@/views/l6/L6DeadlockUnlockView.vue'),
        meta: { title: 'USDT死锁解除(#40)', icon: '🔓', group: 'L6管理', permission: 'l6:deadlock:unlock' },
      },
      // ── TG Bot 管理 ──────────────────────────────────────────────────────────
      {
        path: 'tgbot',
        name: 'TgBotManage',
        component: () => import('@/views/tgbot/TgBotView.vue'),
        meta: { title: 'TG Bot管理', icon: '🤖', group: 'TG Bot', permission: 'tg-bot:query' },
      },
      // ── 费用报销（扩展）─────────────────────────────────────────────────────
      {
        path: 'expense/travel',
        name: 'TravelApply',
        component: () => import('@/views/expense/TravelView.vue'),
        meta: { title: '差旅申请', icon: '✈️', group: '费用报销', permission: 'travel:query' },
      },
      {
        path: 'expense/purchase',
        name: 'PurchaseApply',
        component: () => import('@/views/expense/PurchaseView.vue'),
        meta: { title: '采购申请', icon: '🛒', group: '费用报销', permission: 'purchase:query' },
      },
      {
        path: 'expense/contract',
        name: 'ContractManage',
        component: () => import('@/views/expense/ContractView.vue'),
        meta: { title: '合同管理', icon: '📄', group: '费用报销', permission: 'legal-contract:query' },
      },
      {
        path: 'expense/reimbursement',
        name: 'ReimbursementApply',
        component: () => import('@/views/expense/ReimbursementView.vue'),
        meta: { title: '报销申请', icon: '💰', group: '费用报销', permission: 'reimbursement:query' },
      },
      // ── 派驻 & 副职 ────────────────────────────────────────────────────────────
      {
        path: 'deployment',
        name: 'Deployment',
        component: () => import('@/views/deployment/DeploymentView.vue'),
        meta: { title: '派驻管理', icon: '🔗', group: '人员调配', permission: 'deployment:view' },
      },
      {
        path: 'deputy',
        name: 'Deputy',
        component: () => import('@/views/deputy/DeputyView.vue'),
        meta: { title: '副职管理', icon: '👤', group: '人员调配', permission: 'deputy:view' },
      },
      {
        path: 'deputy/permissions',
        name: 'DeputyPermission',
        component: () => import('@/views/deputy/DeputyPermissionView.vue'),
        meta: { title: '副职权限配置', icon: '🔐', group: '人员调配', permission: 'deputy:permission:view' },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/profile/ProfileView.vue'),
        meta: { title: '个人信息', icon: '👤', group: '首页' },
      },
      // ── 系统扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'system/data-scope',
        name: 'DataScope',
        component: () => import('@/views/system/DataScopeView.vue'),
        meta: { title: '数据范围配置', icon: '🔒', group: '系统管理', permission: 'system:datascope:view' },
      },
      {
        path: 'system/exception-route',
        name: 'ExceptionRoute',
        component: () => import('@/views/system/ExceptionRouteView.vue'),
        meta: { title: '异常路由', icon: '⚠️', group: '安全认证', permission: 'system:exception:view' },
      },
      {
        path: 'system/totp-recovery',
        name: 'TotpRecovery',
        component: () => import('@/views/system/TotpRecoveryView.vue'),
        meta: { title: 'TOTP恢复', icon: '🔑', group: '安全认证', permission: 'system:totp:manage' },
      },
      {
        path: 'system/identity',
        name: 'Identity',
        component: () => import('@/views/system/IdentityView.vue'),
        meta: { title: '身份验证', icon: '🪪', group: '安全认证', permission: 'system:identity:view' },
      },
      {
        path: 'system/sessions',
        name: 'SessionManage',
        component: () => import('@/views/system/SessionView.vue'),
        meta: { title: '会话管理', icon: '📡', group: '安全认证', permission: 'system:session:view' },
      },
      {
        path: 'system/permissions',
        name: 'PermissionConfig',
        component: () => import('@/views/system/PermissionConfigView.vue'),
        meta: { title: '权限配置', icon: '🛡️', group: '系统管理', permission: 'system:permission:config' },
      },
      // ── 工作流扩展 ──────────────────────────────────────────────────────────────
      {
        path: 'workflow/approval-chain',
        name: 'ApprovalChain',
        component: () => import('@/views/workflow/ApprovalChainView.vue'),
        meta: { title: '审批链配置', icon: '🔗', group: '审批配置', permission: 'workflow:chain:view' },
      },
      {
        path: 'workflow/form-template',
        name: 'ApprovalFormTemplate',
        component: () => import('@/views/workflow/ApprovalFormTemplateView.vue'),
        meta: { title: '审批表单模板', icon: '📋', group: '审批配置', permission: 'workflow:template:view' },
      },
      {
        path: 'workflow/approval-group',
        name: 'ApprovalGroup',
        component: () => import('@/views/workflow/ApprovalGroupView.vue'),
        meta: { title: '审批组', icon: '👥', group: '审批配置', permission: 'workflow:group:view' },
      },
      {
        path: 'workflow/batch-approve',
        name: 'BatchApprove',
        component: () => import('@/views/workflow/BatchApproveView.vue'),
        meta: { title: '批量审批', icon: '✅', group: '审批中心', permission: 'workflow:batch:approve' },
      },
      {
        path: 'workflow/proxy',
        name: 'ProxyApproval',
        component: () => import('@/views/workflow/ProxyApprovalView.vue'),
        meta: { title: '代理审批', icon: '🔄', group: '审批中心', permission: 'workflow:proxy:view' },
      },
      {
        path: 'workflow/chain-template',
        name: 'ChainTemplate',
        component: () => import('@/views/workflow/ChainTemplateView.vue'),
        meta: { title: '审批链模板库', icon: '📦', group: '审批配置', permission: 'workflow:chain:template' },
      },
      // ── 绩效扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'performance/score-engine',
        name: 'ScoreEngine',
        component: () => import('@/views/performance/ScoreEngineView.vue'),
        meta: { title: '评分引擎', icon: '⚙️', group: '绩效考核', permission: 'perf:engine:view' },
      },
      {
        path: 'performance/admin-score',
        name: 'AdminScore',
        component: () => import('@/views/performance/AdminScoreView.vue'),
        meta: { title: '行政评分', icon: '📝', group: '绩效考核', permission: 'perf:admin:score' },
      },
      {
        path: 'performance/grade-change',
        name: 'GradeChange',
        component: () => import('@/views/performance/GradeChangeView.vue'),
        meta: { title: '职级变更', icon: '📊', group: '绩效与晋升', permission: 'perf:grade:change' },
      },
      {
        path: 'performance/monthly-comment',
        name: 'MonthlyComment',
        component: () => import('@/views/performance/MonthlyCommentView.vue'),
        meta: { title: '月度评语', icon: '💬', group: '绩效考核', permission: 'perf:comment:view' },
      },
      // ── 清退 & 离职扩展 ─────────────────────────────────────────────────────────
      {
        path: 'termination',
        name: 'Termination',
        component: () => import('@/views/termination/TerminationView.vue'),
        meta: { title: '清退管理', icon: '⚠️', group: '清退离职', permission: 'termination:view' },
      },
      {
        path: 'termination/exec',
        name: 'TerminationExec',
        component: () => import('@/views/termination/TerminationExecView.vue'),
        meta: { title: '清退执行', icon: '🔧', group: '清退离职', permission: 'termination:exec' },
      },
      {
        path: 'termination/freeze',
        name: 'ResignationFreeze',
        component: () => import('@/views/termination/ResignationFreezeView.vue'),
        meta: { title: '离职冻结', icon: '🧊', group: '清退离职', permission: 'termination:freeze' },
      },
      {
        path: 'hr/probation',
        name: 'Probation',
        component: () => import('@/views/hr/ProbationView.vue'),
        meta: { title: '试用期管理', icon: '📋', group: '员工管理', permission: 'hr:probation:view' },
      },
      // ── 财务 & USDT ─────────────────────────────────────────────────────────────
      {
        path: 'salary/pipeline',
        name: 'PayrollPipeline',
        component: () => import('@/views/salary/PayrollPipelineView.vue'),
        meta: { title: '薪酬流水线', icon: '🔄', group: '薪酬管理', permission: 'salary:pipeline:view' },
      },
      {
        path: 'finance/usdt-dual-sign',
        name: 'UsdtDualSign',
        component: () => import('@/views/finance/UsdtDualSignView.vue'),
        meta: { title: 'USDT双签', icon: '✍️', group: 'USDT财务', permission: 'finance:usdt:sign' },
      },
      {
        path: 'finance/usdt-change',
        name: 'UsdtChange',
        component: () => import('@/views/finance/UsdtChangeView.vue'),
        meta: { title: 'USDT地址变更', icon: '🔐', group: 'USDT财务', permission: 'finance:usdt:change' },
      },
      {
        path: 'recruit/compete',
        name: 'RecruitCompete',
        component: () => import('@/views/recruit/RecruitCompeteView.vue'),
        meta: { title: '招聘竞争分析', icon: '📊', group: 'HC编制', permission: 'recruit:compete:view' },
      },
      // ── 安全合规 ────────────────────────────────────────────────────────────────
      {
        path: 'audit/chain',
        name: 'AuditChain',
        component: () => import('@/views/audit/AuditChainView.vue'),
        meta: { title: '审计链', icon: '🔗', group: '审计合规', permission: 'audit:chain:view' },
      },
      {
        path: 'compliance/whistleblower',
        name: 'Whistleblower',
        component: () => import('@/views/compliance/WhistleblowerView.vue'),
        meta: { title: '举报通道', icon: '📢', group: '风控预警', permission: 'compliance:whistleblower' },
      },
      // ── 设备 & 运营 ─────────────────────────────────────────────────────────────
      {
        path: 'device/lifecycle',
        name: 'DeviceLifecycle',
        component: () => import('@/views/device/DeviceLifecycleView.vue'),
        meta: { title: '设备生命周期', icon: '📱', group: '设备管理', permission: 'device:lifecycle:view' },
      },
      {
        path: 'device/recovery',
        name: 'DeviceRecovery',
        component: () => import('@/views/device/DeviceRecoveryView.vue'),
        meta: { title: '设备回收', icon: '♻️', group: '设备管理', permission: 'device:recovery:view' },
      },
      {
        path: 'hr/dispatch-role-code',
        name: 'DispatchRoleCode',
        component: () => import('@/views/hr/DispatchRoleCodeView.vue'),
        meta: { title: '派遣角色代码', icon: '🏷️', group: '人员调配', permission: 'hr:dispatch:view' },
      },
      {
        path: 'hr/eid',
        name: 'Eid',
        component: () => import('@/views/hr/EidView.vue'),
        meta: { title: '电子工牌', icon: '🪪', group: '员工管理', permission: 'hr:eid:view' },
      },
      {
        path: 'hr/alias',
        name: 'Alias',
        component: () => import('@/views/hr/AliasView.vue'),
        meta: { title: '花名管理', icon: '🌸', group: '员工管理', permission: 'hr:alias:view' },
      },
      // ── 高级功能 ────────────────────────────────────────────────────────────────
      {
        path: 'analytics/team-health',
        name: 'TeamHealth',
        component: () => import('@/views/analytics/TeamHealthView.vue'),
        meta: { title: '团队健康看板', icon: '❤️', group: '风控预警', permission: 'analytics:health:view' },
      },
      {
        path: 'hr/suspend',
        name: 'Suspend',
        component: () => import('@/views/hr/SuspendView.vue'),
        meta: { title: '停职管理', icon: '⏸️', group: '人员调配', permission: 'hr:suspend:view' },
      },
      {
        path: 'hr/cross-region',
        name: 'CrossRegion',
        component: () => import('@/views/hr/CrossRegionView.vue'),
        meta: { title: '跨区域调动', icon: '🌏', group: '人员调配', permission: 'hr:crossregion:view' },
      },
      {
        path: 'analytics/abcd',
        name: 'AbcdRanking',
        component: () => import('@/views/analytics/AbcdView.vue'),
        meta: { title: 'ABCD排名', icon: '🏆', group: '绩效与晋升', permission: 'analytics:abcd:view' },
      },
      {
        path: 'analytics/c-line',
        name: 'CLine',
        component: () => import('@/views/analytics/CLineView.vue'),
        meta: { title: 'C线分析', icon: '📉', group: '绩效与晋升', permission: 'analytics:cline:view' },
      },
      // ── 工单 & 杂项 ─────────────────────────────────────────────────────────────
      {
        path: 'ticket',
        name: 'Ticket',
        component: () => import('@/views/ticket/TicketView.vue'),
        meta: { title: '工单系统', icon: '🎫', group: '通知工单', permission: 'ticket:view' },
      },
      {
        path: 'ticket/advanced',
        name: 'TicketAdv',
        component: () => import('@/views/ticket/TicketAdvView.vue'),
        meta: { title: '高级工单', icon: '🎫', group: '通知工单', permission: 'ticket:adv:view' },
      },
      {
        path: 'hr/onboarding-step',
        name: 'OnboardingStep',
        component: () => import('@/views/hr/OnboardingStepView.vue'),
        meta: { title: '入职步骤', icon: '📝', group: '员工管理', permission: 'hr:onboard:step' },
      },
      {
        path: 'hr/talent-profile',
        name: 'TalentProfile',
        component: () => import('@/views/hr/TalentProfileView.vue'),
        meta: { title: '人才画像', icon: '🎯', group: '员工管理', permission: 'hr:talent:view' },
      },
      {
        path: 'workbench/general',
        name: 'GeneralWorkbench',
        component: () => import('@/views/workbench/GeneralWorkbenchView.vue'),
        meta: { title: '通用工作台', icon: '🖥️', hidden: true },
      },
      // ── 组织变更 ────────────────────────────────────────────────────────────────
      {
        path: 'org/change',
        name: 'OrgChange',
        component: () => import('@/views/org/OrgChangeView.vue'),
        meta: { title: '组织变更管理', icon: '🏗️', group: '组织架构', permission: 'org:change:view' },
      },
      // ── L6 指令扩展 ──────────────────────────────────────────────────────────────
      {
        path: 'l6/command',
        name: 'L6Command',
        component: () => import('@/views/l6/L6CommandView.vue'),
        meta: { title: 'L6指令控制台', icon: '🎛️', group: 'L6管理', permission: 'l6:command:execute' },
      },
      // ── HR 扩展 ─────────────────────────────────────────────────────────────────
      {
        path: 'hr/career-track',
        name: 'CareerTrack',
        component: () => import('@/views/hr/CareerTrackView.vue'),
        meta: { title: '职业轨迹', icon: '📈', group: '员工管理', permission: 'hr:career:view' },
      },
      {
        path: 'hr/lifecycle',
        name: 'LifecycleTimeline',
        component: () => import('@/views/hr/LifecycleTimelineView.vue'),
        meta: { title: '员工生命周期', icon: '🔄', group: '员工管理', permission: 'hr:lifecycle:view' },
      },
      {
        path: 'hr/temp-leader',
        name: 'TempLeader',
        component: () => import('@/views/hr/TempLeaderView.vue'),
        meta: { title: '临时主管', icon: '👑', group: '人员调配', permission: 'hr:templeader:view' },
      },
      {
        path: 'hr/reinstatement',
        name: 'Reinstatement',
        component: () => import('@/views/hr/ReinstatementView.vue'),
        meta: { title: '复职管理', icon: '🔙', group: '人员调配', permission: 'hr:reinstate:view' },
      },
      // ── 绩效扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'performance/pip',
        name: 'Pip',
        component: () => import('@/views/performance/PipView.vue'),
        meta: { title: 'PIP绩效改进', icon: '📋', group: '绩效与晋升', permission: 'perf:pip:view' },
      },
      {
        path: 'performance/cycle-approval',
        name: 'PerfCycleApproval',
        component: () => import('@/views/performance/PerfCycleApprovalView.vue'),
        meta: { title: '绩效周期审批', icon: '🔄', group: '绩效与晋升', permission: 'perf:cycle:manage' },
      },
      {
        path: 'performance/grade-init',
        name: 'PerfGradeInit',
        component: () => import('@/views/performance/PerfGradeInitView.vue'),
        meta: { title: '绩效定级', icon: '🎯', group: '绩效与晋升', permission: 'perf:grade:init' },
      },
      // ── 薪酬扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'salary/adj',
        name: 'SalaryAdj',
        component: () => import('@/views/salary/SalaryAdjView.vue'),
        meta: { title: '薪资调整', icon: '💵', group: '薪酬管理', permission: 'salary:adj:view' },
      },
      {
        path: 'salary/bonus-confirm',
        name: 'BonusConfirm',
        component: () => import('@/views/salary/BonusConfirmView.vue'),
        meta: { title: '奖金确认', icon: '✅', group: '薪酬管理', permission: 'salary:bonus:confirm' },
      },
      {
        path: 'salary/bonus-package',
        name: 'BonusPackage',
        component: () => import('@/views/salary/BonusPackageView.vue'),
        meta: { title: '奖金包方案', icon: '📦', group: '薪酬管理', permission: 'salary:bonus:package' },
      },
      // ── 考勤扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'attendance/leave-balance',
        name: 'LeaveBalance',
        component: () => import('@/views/attendance/LeaveBalanceView.vue'),
        meta: { title: '假期余额', icon: '🏖️', group: '考勤管理', permission: 'attendance:leave:view' },
      },
      {
        path: 'attendance/overtime',
        name: 'Overtime',
        component: () => import('@/views/attendance/OvertimeView.vue'),
        meta: { title: '加班管理', icon: '⏰', group: '考勤管理', permission: 'attendance:overtime:view' },
      },
      {
        path: 'attendance/schedule',
        name: 'Schedule',
        component: () => import('@/views/attendance/ScheduleView.vue'),
        meta: { title: '排班管理', icon: '📅', group: '考勤管理', permission: 'attendance:schedule:view' },
      },
      // ── 费用扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'expense/advanced',
        name: 'ExpenseAdv',
        component: () => import('@/views/expense/ExpenseAdvView.vue'),
        meta: { title: '高级报销', icon: '💳', group: '费用报销', permission: 'expense:adv:view' },
      },
      // ── HC 扩展 ─────────────────────────────────────────────────────────────────
      {
        path: 'hc/roster-adv',
        name: 'RosterAdv',
        component: () => import('@/views/hc/RosterAdvView.vue'),
        meta: { title: '高级花名册', icon: '📊', group: 'HC编制', permission: 'hc:roster:adv' },
      },
      {
        path: 'hc/roster-export',
        name: 'RosterExport',
        component: () => import('@/views/hc/RosterExportView.vue'),
        meta: { title: '花名册导出', icon: '📤', group: 'HC编制', permission: 'hc:roster:export' },
      },
      {
        path: 'hc/region-binding',
        name: 'RegionBinding',
        component: () => import('@/views/hc/RegionBindingView.vue'),
        meta: { title: 'Z区域绑定', icon: '🗺️', group: 'HC编制', permission: 'region:binding:read' },
      },
      // ── 审计扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'audit/anti-bypass',
        name: 'AntiBypass',
        component: () => import('@/views/audit/AntiBypassView.vue'),
        meta: { title: '反绕过检查', icon: '🛡️', group: '审计合规', permission: 'audit:antibypass:view' },
      },
      {
        path: 'audit/cross-domain',
        name: 'CrossDomain',
        component: () => import('@/views/audit/CrossDomainView.vue'),
        meta: { title: '跨域审计', icon: '🌐', group: '审计合规', permission: 'audit:crossdomain:view' },
      },
      // ── 系统扩展 ────────────────────────────────────────────────────────────────
      {
        path: 'system/docs',
        name: 'DocManage',
        component: () => import('@/views/system/DocManageView.vue'),
        meta: { title: '文档管理', icon: '📁', group: '系统管理', permission: 'system:docs:view' },
      },
      {
        path: 'system/role-change',
        name: 'RoleCodeChange',
        component: () => import('@/views/system/RoleCodeChangeView.vue'),
        meta: { title: '角色码变更', icon: '🔄', group: '系统管理', permission: 'system:rolechange:view' },
      },
      // ── TG Bot 扩展 ─────────────────────────────────────────────────────────────
      {
        path: 'tgbot/rate-limit',
        name: 'TgRateLimit',
        component: () => import('@/views/tgbot/TgRateLimitView.vue'),
        meta: { title: 'TG限流管理', icon: '⏱️', group: 'TG Bot', permission: 'tg:ratelimit:view' },
      },
      // ── 工作流扩展 ──────────────────────────────────────────────────────────────
      {
        path: 'workflow/shortcut',
        name: 'ApprovalShortcut',
        component: () => import('@/views/workflow/ApprovalShortcutView.vue'),
        meta: { title: '审批快捷入口', icon: '⚡', group: '审批中心', permission: 'workflow:shortcut:view' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/404' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
  scrollBehavior: () => ({ top: 0 }),
})

export default router
