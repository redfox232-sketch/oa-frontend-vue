<template>
  <div class="page-container">
    <!-- L6 最高制裁指令 -->
    <div class="card" style="margin-bottom:16px;border-color:rgba(255,77,79,.3)">
      <div class="card-header">最高制裁指令 (L6专属)</div>
      <div class="card-body">
        <div class="alert alert-error" style="margin-bottom:12px">以下操作仅L6可执行，不可委托、不可副职代签</div>
        <div class="grid grid-4" style="gap:12px">
          <div class="card" style="border-color:rgba(255,77,79,.3);background:rgba(255,77,79,.04)">
            <div class="card-body">
              <div style="color:#ff4d4f;font-weight:600;margin-bottom:6px">账号冻结</div>
              <div style="font-size:12px;color:#999;margin-bottom:10px">立即冻结指定员工所有系统权限</div>
              <select v-model="freezeTarget" style="width:100%;margin-bottom:8px;font-size:12px">
                <option value="">选择员工</option>
                <option value="L005">L005 &middot; 朝霞</option>
                <option value="L008">L008 &middot; 周十</option>
                <option value="L012">L012 &middot; 冷月</option>
              </select>
              <button class="btn btn-red btn-sm" style="width:100%" @click="handleFreeze">冻结账号 (需TOTP)</button>
            </div>
          </div>
          <div class="card" style="border-color:rgba(255,77,79,.3);background:rgba(255,77,79,.04)">
            <div class="card-body">
              <div style="color:#ff4d4f;font-weight:600;margin-bottom:6px">全局薪酬裁决</div>
              <div style="font-size:12px;color:#999;margin-bottom:10px">本月薪酬终审裁决权</div>
              <button class="btn btn-red btn-sm" style="width:100%" @click="handlePayrollDecision">进入终审</button>
            </div>
          </div>
          <div class="card" style="border-color:rgba(255,77,79,.3);background:rgba(255,77,79,.04)">
            <div class="card-body">
              <div style="color:#ff4d4f;font-weight:600;margin-bottom:6px">组织架构调整</div>
              <div style="font-size:12px;color:#999;margin-bottom:10px">Y/Z/J序列组织架构变更终审</div>
              <button class="btn btn-red btn-sm" style="width:100%" @click="handleOrgChange">调整架构</button>
            </div>
          </div>
          <div class="card" style="border-color:rgba(255,77,79,.3);background:rgba(255,77,79,.04)">
            <div class="card-body">
              <div style="color:#ff4d4f;font-weight:600;margin-bottom:6px">熔断覆盖</div>
              <div style="font-size:12px;color:#999;margin-bottom:10px">覆盖极端分差熔断，强制解锁评估</div>
              <button class="btn btn-red btn-sm" style="width:100%" @click="handleCircuitBreak">覆盖熔断</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TOTP 管理 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">双因素认证 (TOTP) 绑定管理</div>
      <div class="card-body">
        <div class="alert alert-info" style="margin-bottom:12px">L3及以上角色必须绑定至少一个 TOTP 渠道 &middot; L6 最高制裁指令强制硬件令牌</div>
        <div class="grid grid-4" style="gap:12px;margin-bottom:12px">
          <div class="card" style="background:#fafafa">
            <div class="card-body">
              <div style="font-weight:600;color:#faad14">Google 令牌</div>
              <div style="font-size:11px;color:#999;margin:4px 0">已绑定</div>
              <div style="font-size:11px;color:#ccc">绑定时间: 2025-12-20</div>
              <span class="badge-green" style="margin-top:6px;display:inline-block">Active</span>
            </div>
          </div>
          <div class="card" style="background:#fafafa">
            <div class="card-body">
              <div style="font-weight:600;color:#13c2c2">短信 SMS</div>
              <div style="font-size:11px;color:#999;margin:4px 0">+86 138****8000</div>
              <div style="font-size:11px;color:#ccc">最近使用: 2小时前</div>
              <span class="badge-green" style="margin-top:6px;display:inline-block">Active</span>
            </div>
          </div>
          <div class="card" style="background:#fafafa">
            <div class="card-body">
              <div style="font-weight:600;color:#722ed1">邮箱</div>
              <div style="font-size:11px;color:#999;margin:4px 0">ban****@l.com</div>
              <div style="font-size:11px;color:#ccc">最近使用: 3天前</div>
              <span class="badge-green" style="margin-top:6px;display:inline-block">Active</span>
            </div>
          </div>
          <div class="card" style="background:rgba(255,77,79,.04);border-color:rgba(255,77,79,.3)">
            <div class="card-body">
              <div style="font-weight:600;color:#ff4d4f">YubiKey 硬件</div>
              <div style="font-size:11px;color:#999;margin:4px 0">序列号: YK-7X2A...F9</div>
              <div style="font-size:11px;color:#ccc">绑定时间: 2025-10-01</div>
              <span class="badge-green" style="margin-top:6px;display:inline-block">Active</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm btn-primary" @click="totpManageVisible = true">管理绑定渠道</button>
          <button class="btn btn-sm" @click="showTotpLog">查看使用日志</button>
          <button class="btn btn-sm btn-red" @click="handleTotpReset">重置密钥</button>
        </div>
      </div>
    </div>

    <!-- 系统配置选项卡 -->
    <div class="card">
      <div class="card-header">系统配置</div>
      <div class="card-body">
        <div class="tabs">
          <button v-for="tab in tabs" :key="tab.key" :class="['tab', { active: activeTab === tab.key }]" @click="activeTab = tab.key">{{ tab.label }}</button>
        </div>

        <!-- 通知模板 -->
        <div v-if="activeTab === 'notify'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:13px;color:#666">通知模板管理 &middot; 支持变量占位符 &middot; 三通道 (TG/Email/站内信)</span>
            <button class="btn btn-sm btn-primary" @click="newTplVisible = true">+ 新建模板</button>
          </div>
          <div class="alert alert-info" style="margin-bottom:12px" v-html="varHelpText"></div>
          <table class="table">
            <thead>
              <tr>
                <th style="width:90px">ID</th>
                <th style="width:160px">触发事件</th>
                <th>通道</th>
                <th style="width:120px">目标角色</th>
                <th>模板内容</th>
                <th style="width:70px">启用</th>
                <th style="width:100px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in notifyTemplates" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.event }}</td>
                <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.channel }}</td>
                <td>{{ record.role }}</td>
                <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.tpl }}</td>
                <td><input type="checkbox" :checked="record.enabled" @change="record.enabled = !record.enabled" /></td>
                <td style="display:flex;gap:8px">
                  <a href="javascript:;" @click="editTemplate(record)">编辑</a>
                  <a href="javascript:;" @click="previewTemplate(record)">预览</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 审批链路 -->
        <div v-if="activeTab === 'approvalchain'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:13px;color:#666">审批链模板管理 (F-B2-060~068) &middot; 工单类型 / 审批流向 / SLA / 签字模式</span>
            <button class="btn btn-sm btn-primary" @click="newChainVisible = true">+ 新建审批链模板</button>
          </div>
          <div class="alert alert-info" style="margin-bottom:12px">
            权限下放: L3~L6均可配置审批链模板，修改后需上级审批。在途隔离: 模板变更后已在途工单不受影响（按创建时版本走完）
          </div>
          <div class="card" style="background:#fafafa;margin-bottom:12px;padding:12px">
            <div style="font-size:12px;color:#666;line-height:1.8">
              <strong>审批链变更冷签示例 (当前启用中)：</strong><br/>
              变更项: 采购审批阈值(>50万&rarr;L6审批) &middot; 变更人: L6 &middot; 生效时间: 2026-04-01 00:00<br/>
              冷签链: L6账号A签 &rarr; 冷却15分钟 &rarr; L6账号B签 &rarr; 冷却15分钟 &rarr; L6账号C签 &rarr; 生效<br/>
              哈希快照: <code>0x8a4f7e2b9d1c3e5f...</code>
            </div>
          </div>
          <table class="table">
            <thead>
              <tr>
                <th style="width:140px">工单类型</th>
                <th>审批流向</th>
                <th style="width:140px">标准时效</th>
                <th style="width:110px">责任人</th>
                <th style="width:130px">备注</th>
                <th style="width:100px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in approvalChains" :key="record.type">
                <td>{{ record.type }}</td>
                <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ record.flow }}</td>
                <td>{{ record.days }}</td>
                <td>{{ record.owner }}</td>
                <td><span :style="{ color: record.note ? '#ff4d4f' : '#ccc' }">{{ record.note || '-' }}</span></td>
                <td style="display:flex;gap:8px">
                  <a href="javascript:;" @click="editChain(record)">编辑</a>
                  <a href="javascript:;" @click="viewChainHistory(record)">历史</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 币种汇率 -->
        <div v-if="activeTab === 'currency'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:13px;color:#666">币种汇率配置 &middot; T-2日09:00自动锁定 &middot; 锁定后不可修改</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm" @click="refreshRates" :disabled="refreshing">{{ refreshing ? '刷新中...' : '刷新汇率' }}</button>
              <button class="btn btn-sm btn-primary" @click="newCurrencyVisible = true">+ 新增币种</button>
            </div>
          </div>
          <div class="card" style="margin-bottom:12px">
            <div class="card-header" style="font-size:13px">已启用币种</div>
            <div class="card-body">
              <table class="table">
                <thead>
                  <tr>
                    <th style="width:80px">代码</th><th style="width:90px">名称</th><th style="width:60px">符号</th>
                    <th>使用场景</th><th>数据源</th><th style="width:70px">主币</th><th style="width:80px">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in currencies" :key="record.code">
                    <td>{{ record.code }}</td><td>{{ record.name }}</td><td>{{ record.symbol }}</td>
                    <td>{{ record.usage }}</td><td>{{ record.source }}</td>
                    <td><span v-if="record.primary" class="badge-green">主币</span><span v-else style="color:#ccc">-</span></td>
                    <td><a href="javascript:;" @click="editCurrency(record)">编辑</a></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="card" style="margin-bottom:12px">
            <div class="card-header" style="font-size:13px">汇率数据源</div>
            <div class="card-body">
              <table class="table">
                <thead>
                  <tr><th style="width:70px">优先级</th><th style="width:160px">数据源</th><th>拉取时间</th><th style="width:100px">状态</th><th style="width:90px">操作</th></tr>
                </thead>
                <tbody>
                  <tr v-for="record in rateSources" :key="record.priority">
                    <td>{{ record.priority }}</td><td>{{ record.name }}</td><td>{{ record.time }}</td>
                    <td><span class="badge-green">{{ record.status }}</span></td>
                    <td><a href="javascript:;" @click="testSource(record)">测试连接</a></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="card" style="border-color:rgba(255,77,79,.3);background:rgba(255,77,79,.04);padding:12px">
            <div style="color:#ff4d4f;font-weight:600;margin-bottom:8px">汇率锁定规则</div>
            <div style="font-size:12px;color:#666;line-height:1.8">
              &middot; 每月T-2日 09:00 自动拉取主数据源汇率并锁定快照，写入薪酬专用库<br/>
              &middot; 锁定后至打款完成，任何修改需 L6+Z-L4A3 双签 + TOTP + 操作理由文本<br/>
              &middot; 数据源故障降级顺序: 中国银行 &rarr; 国家外汇局 &rarr; 历史T-1日汇率 &rarr; 告警L6<br/>
              &middot; USDT双源价差>0.5%时自动锁定并告警，避免结算偏差
            </div>
            <div style="margin-top:10px;display:flex;gap:8px">
              <button class="btn btn-sm">查看锁定历史</button>
              <button class="btn btn-sm btn-red" @click="handleEmergencyUnlock">紧急解锁 (需TOTP)</button>
            </div>
          </div>
        </div>

        <!-- 时区管理 -->
        <div v-if="activeTab === 'timezone'" style="margin-top:16px">
          <div class="alert alert-info" style="margin-bottom:12px">
            SYS_USER.timezone 字段管理 (VARCHAR 50, 默认 Asia/Shanghai) &middot; 控制员工打卡时间显示、绩效周期计算、通知发送时间 &middot; IANA格式验证（无效值 &rarr; 400 PARAM_ERROR）
          </div>
          <div class="card" style="margin-bottom:12px">
            <div class="card-header" style="font-size:13px">当前用户时区</div>
            <div class="card-body">
              <div style="display:flex;gap:8px;align-items:center">
                <select v-model="currentTz" style="width:320px">
                  <option v-for="tz in tzList" :key="tz.tz" :value="tz.tz">{{ tz.label }}</option>
                </select>
                <button class="btn btn-primary" @click="saveTz">保存时区</button>
              </div>
              <div style="font-size:11px;color:#999;margin-top:6px">修改时区后，打卡时间显示和绩效周期截止时间均以新时区计算</div>
            </div>
          </div>
          <div class="card" style="margin-bottom:12px">
            <div class="card-header" style="font-size:13px">全员时区分布</div>
            <div class="card-body">
              <table class="table">
                <thead><tr><th style="width:160px">时区</th><th style="width:70px">人数</th><th style="width:160px">占比</th><th>覆盖地区</th></tr></thead>
                <tbody>
                  <tr v-for="record in tzDistribution" :key="record.tz">
                    <td>{{ record.tz }}</td><td>{{ record.count }}</td>
                    <td>
                      <div style="width:120px;height:6px;background:#f0f0f0;border-radius:3px;overflow:hidden">
                        <div :style="{ width: record.pct + '%', height: '100%', background: '#1677ff', borderRadius: '3px' }"></div>
                      </div>
                    </td>
                    <td>{{ record.region }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header" style="font-size:13px">时区豁免工单 (G-13)</div>
            <div class="card-body">
              <table class="table">
                <thead><tr><th style="width:130px">工号</th><th style="width:80px">花名</th><th style="width:140px">原时区</th><th style="width:140px">豁免时区</th><th>期间</th><th style="width:110px">申请人</th><th style="width:100px">状态</th></tr></thead>
                <tbody>
                  <tr v-for="record in tzExemptions" :key="record.empNo">
                    <td>{{ record.empNo }}</td><td>{{ record.name }}</td><td>{{ record.fromTz }}</td><td>{{ record.toTz }}</td>
                    <td>{{ record.period }}</td><td>{{ record.approver }}</td>
                    <td><span :class="record.status === 'APPROVED' ? 'badge-green' : 'badge-blue'">{{ record.status }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 系统信息 -->
        <div v-if="activeTab === 'sysinfo'" style="margin-top:16px">
          <table class="descriptions">
            <tr><th>系统版本</th><td>v2.0.0-beta</td><th>框架</th><td>Spring Boot 3 (Snowy)</td></tr>
            <tr><th>数据库</th><td>MySQL 8.0</td><th>鉴权</th><td>Sa-Token</td></tr>
            <tr><th>API网关</th><td>Spring Cloud Gateway</td><th>部署</th><td>Docker + K8s</td></tr>
          </table>
        </div>

        <!-- 层级管理 -->
        <div v-if="activeTab === 'level'" style="margin-top:16px">
          <div class="alert alert-info" style="margin-bottom:12px">层级定义 L1~L6 的覆盖序列、TOTP要求及审批权限范围。L6 最高权，L3+ 必须绑定 TOTP。</div>
          <table class="table">
            <thead><tr><th style="width:70px">层级</th><th style="width:120px">名称</th><th style="width:160px">覆盖序列</th><th style="width:100px">TOTP要求</th><th style="width:150px">审批权限上限</th><th>说明</th></tr></thead>
            <tbody>
              <tr v-for="record in levelData" :key="record.level">
                <td>{{ record.level }}</td><td>{{ record.name }}</td>
                <td><span v-for="s in record.seqs" :key="s" :class="'badge-' + ({ Z:'blue', Y:'yellow', J:'orange', L6:'red' }[s] || 'gray')" style="margin-right:4px">{{ s }}</span></td>
                <td><span :class="record.totp === '强制(硬件)' || record.totp === '强制' ? 'badge-red' : record.totp === '推荐' ? 'badge-yellow' : 'badge-gray'">{{ record.totp }}</span></td>
                <td>{{ record.approvalLimit }}</td><td>{{ record.desc }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 菜单权限 -->
        <div v-if="activeTab === 'menuperm'" style="margin-top:16px">
          <div class="grid" style="grid-template-columns:200px 1fr;gap:16px">
            <div>
              <div style="font-size:13px;font-weight:600;margin-bottom:8px">角色码</div>
              <div style="border:1px solid #f0f0f0;border-radius:4px;max-height:400px;overflow-y:auto">
                <div v-for="item in roleCodeList" :key="item.code"
                  style="padding:6px 12px;cursor:pointer;font-size:13px;display:flex;align-items:center;gap:6px"
                  :style="menuPermSelectedRole === item.code ? { background: '#e6f4ff' } : {}"
                  @click="menuPermSelectedRole = item.code">
                  <span :class="'badge-' + ({ Z:'blue', Y:'yellow', J:'orange', L6:'red' }[item.seq] || 'gray')" style="font-size:11px">{{ item.seq }}</span>
                  {{ item.code }}
                </div>
              </div>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                <span style="font-size:13px;font-weight:600">菜单权限配置 &mdash; {{ menuPermSelectedRole || '请选择角色码' }}</span>
                <button class="btn btn-sm btn-primary" @click="saveMenuPerm">保存配置</button>
              </div>
              <div class="tree-container">
                <ul class="tree">
                  <li v-for="node in menuTree" :key="node.key">
                    <label><input type="checkbox" :value="node.key" v-model="menuCheckedKeys" /> {{ node.title }}</label>
                    <ul v-if="node.children">
                      <li v-for="child in node.children" :key="child.key">
                        <label><input type="checkbox" :value="child.key" v-model="menuCheckedKeys" /> {{ child.title }}</label>
                      </li>
                    </ul>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <!-- 数据权限 -->
        <div v-if="activeTab === 'dataperm'" style="margin-top:16px">
          <div class="alert alert-info" style="margin-bottom:12px">数据权限矩阵控制各角色码可见数据范围、薪酬字段可见性及导出权限。修改需 Z-L5B HRBP 总监审批。</div>
          <table class="table">
            <thead><tr><th style="width:110px">角色码</th><th style="width:70px">序列</th><th>数据查看范围</th><th style="width:90px">薪酬字段</th><th style="width:80px">导出</th><th style="width:70px">操作</th></tr></thead>
            <tbody>
              <tr v-for="record in dataPermData" :key="record.roleCode">
                <td>{{ record.roleCode }}</td><td>{{ record.seq }}</td><td>{{ record.viewScope }}</td>
                <td><span :class="record.salaryVisible === '可见' ? 'badge-yellow' : record.salaryVisible === '脱敏' ? 'badge-blue' : 'badge-gray'">{{ record.salaryVisible }}</span></td>
                <td><span :class="record.export ? 'badge-green' : 'badge-gray'">{{ record.export ? '可导出' : '禁止' }}</span></td>
                <td><a href="javascript:;" @click="editDataPerm(record)">编辑</a></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 角色码矩阵 -->
        <div v-if="activeTab === 'rolematrix'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <span style="font-size:13px;color:#666">全量角色码定义 &middot; 格式: {序列}-L{级别}{功能线}{编号} &middot; 共 {{ roleMatrixData.length }} 条</span>
            <button class="btn btn-sm btn-primary" @click="addRoleCode">+ 申请新角色码</button>
          </div>
          <table class="table">
            <thead><tr><th style="width:110px">角色码</th><th style="width:70px">序列</th><th style="width:60px">层级</th><th style="width:80px">功能线</th><th>职能描述</th><th style="width:80px">在岗人数</th><th style="width:90px">状态</th><th style="width:140px">操作</th></tr></thead>
            <tbody>
              <tr v-for="record in roleMatrixData" :key="record.code">
                <td>{{ record.code }}</td>
                <td><span :class="'badge-' + ({ Z:'blue', Y:'yellow', J:'orange', L6:'red' }[record.seq] || 'gray')">{{ record.seq }}</span></td>
                <td>{{ record.level }}</td><td>{{ record.funcLine }}</td><td>{{ record.desc }}</td><td>{{ record.count }}</td>
                <td><span :class="record.status === 'ACTIVE' ? 'badge-green' : 'badge-red'">{{ record.status }}</span></td>
                <td style="display:flex;gap:6px">
                  <a href="javascript:;" @click="viewRoleCode(record)">详情</a>
                  <a href="javascript:;" @click="editRoleCode(record)">编辑</a>
                  <a href="javascript:;" style="color:#ff4d4f" @click="disableRoleCode(record)">停用</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 字段脱敏 -->
        <div v-if="activeTab === 'masking'" style="margin-top:16px">
          <div class="alert alert-warning" style="margin-bottom:12px">字段脱敏规则全局生效。关闭脱敏需 L6+Z-L4A3 双签并留审计日志。敏感字段不可完全关闭脱敏。</div>
          <table class="table">
            <thead><tr><th style="width:140px">字段名</th><th style="width:160px">字段描述</th><th>脱敏规则</th><th style="width:90px">敏感等级</th><th style="width:90px">脱敏开关</th></tr></thead>
            <tbody>
              <tr v-for="record in maskingData" :key="record.field">
                <td>{{ record.field }}</td><td>{{ record.desc }}</td><td>{{ record.rule }}</td>
                <td><span :class="record.sensitive ? 'badge-red' : 'badge-gray'">{{ record.sensitive ? '高敏' : '普通' }}</span></td>
                <td><input type="checkbox" :checked="record.enabled" :disabled="record.sensitive" @change="toggleMask(record, !record.enabled)" /></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 工作台配置 -->
        <div v-if="activeTab === 'wbconfig'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <span style="font-size:13px;color:#666">各角色码工作台模块显示顺序与可见性配置</span>
            <button class="btn btn-sm btn-primary" @click="saveWbConfig">保存配置</button>
          </div>
          <table class="table">
            <thead><tr><th style="width:150px">模块</th><th>适用角色码</th><th style="width:80px">排序</th><th style="width:80px">可见</th></tr></thead>
            <tbody>
              <tr v-for="record in wbConfigData" :key="record.id">
                <td>{{ record.module }}</td><td>{{ record.roles }}</td>
                <td><input type="number" v-model.number="record.order" :min="1" :max="20" style="width:60px" /></td>
                <td><input type="checkbox" :checked="record.visible" @change="record.visible = !record.visible" /></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TOTP日志 -->
        <div v-if="activeTab === 'totplog'" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <div style="display:flex;gap:8px">
              <select v-model="totpLogFilter" style="width:120px;font-size:12px">
                <option value="">全部渠道</option>
                <option value="Google">Google</option>
                <option value="SMS">SMS</option>
                <option value="Email">Email</option>
                <option value="YubiKey">YubiKey</option>
              </select>
              <select v-model="totpLogResult" style="width:100px;font-size:12px">
                <option value="">全部结果</option>
                <option value="SUCCESS">成功</option>
                <option value="FAIL">失败</option>
              </select>
            </div>
            <button class="btn btn-sm" @click="exportTotpLog">导出日志</button>
          </div>
          <table class="table">
            <thead><tr><th style="width:160px">时间</th><th style="width:100px">操作人</th><th style="width:110px">角色码</th><th>操作</th><th style="width:100px">渠道</th><th style="width:130px">IP</th><th style="width:80px">结果</th></tr></thead>
            <tbody>
              <tr v-for="record in totpLogData" :key="record.id">
                <td>{{ record.time }}</td><td>{{ record.user }}</td><td>{{ record.roleCode }}</td><td>{{ record.action }}</td>
                <td>{{ record.channel }}</td><td>{{ record.ip }}</td>
                <td><span :class="record.result === 'SUCCESS' ? 'badge-green' : 'badge-red'">{{ record.result === 'SUCCESS' ? '成功' : '失败' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 新建通知模板弹窗 -->
    <div v-if="newTplVisible" class="modal-overlay" @click.self="newTplVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header"><span>新建通知模板</span><button class="btn-close" @click="newTplVisible = false">&times;</button></div>
        <div class="modal-body">
          <form>
            <div class="form-group"><label>模板名称</label><input v-model="tplForm.event" placeholder="XX事件通知" /></div>
            <div class="form-group"><label>触发事件</label>
              <select v-model="tplForm.trigger">
                <option value="perf">绩效评估发起</option><option value="salary">薪酬打款完成</option>
                <option value="offboard">清退预冻结</option><option value="sanction">最高制裁指令执行</option>
              </select>
            </div>
            <div class="form-group"><label>通知渠道</label>
              <div style="display:flex;gap:12px;flex-wrap:wrap">
                <label><input type="checkbox" value="TG" v-model="tplForm.channels" /> TG Bot</label>
                <label><input type="checkbox" value="EMAIL" v-model="tplForm.channels" /> Email</label>
                <label><input type="checkbox" value="SMS" v-model="tplForm.channels" /> SMS</label>
                <label><input type="checkbox" value="INTERNAL" v-model="tplForm.channels" /> 站内信</label>
              </div>
            </div>
            <div class="form-group"><label>模板内容</label><textarea v-model="tplForm.tpl" rows="4" placeholder="支持变量 {{period}} {{deadline}} {{link}}..."></textarea></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="newTplVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleNewTpl" :disabled="submitting">{{ submitting ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 新建审批链弹窗 -->
    <div v-if="newChainVisible" class="modal-overlay" @click.self="newChainVisible = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header"><span>新建审批链模板</span><button class="btn-close" @click="newChainVisible = false">&times;</button></div>
        <div class="modal-body">
          <form>
            <div class="form-group"><label>工单类型</label><input v-model="chainForm.type" placeholder="如: 采购审批" /></div>
            <div class="form-group"><label>审批流向</label><textarea v-model="chainForm.flow" rows="2" placeholder="申请人 → 部门L4 → Z-L4A4 → L6"></textarea></div>
            <div class="form-group"><label>标准时效</label><input v-model="chainForm.days" placeholder="3天" /></div>
            <div class="form-group"><label>责任人</label><input v-model="chainForm.owner" placeholder="Z-L4A4" /></div>
            <div class="form-group"><label>备注</label><input v-model="chainForm.note" placeholder="特殊说明（可选）" /></div>
            <div class="alert alert-warning">新建模板需提交上级审批，审批通过后生效。在途工单不受影响。</div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="newChainVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleNewChain" :disabled="submitting">{{ submitting ? '提交中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 新增币种弹窗 -->
    <div v-if="newCurrencyVisible" class="modal-overlay" @click.self="newCurrencyVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header"><span>新增币种</span><button class="btn-close" @click="newCurrencyVisible = false">&times;</button></div>
        <div class="modal-body">
          <form>
            <div class="form-group"><label>币种代码</label><input v-model="currencyForm.code" placeholder="三字母 ISO 代码，如 AUD" /></div>
            <div class="form-group"><label>币种名称</label><input v-model="currencyForm.name" placeholder="澳元" /></div>
            <div class="form-group"><label>符号</label><input v-model="currencyForm.symbol" placeholder="A$" /></div>
            <div class="form-group"><label>使用场景</label><input v-model="currencyForm.usage" placeholder="澳洲地区员工" /></div>
            <div class="form-group"><label>数据源</label>
              <select v-model="currencyForm.source">
                <option value="中国银行中间价">中国银行中间价</option>
                <option value="Binance API">Binance API</option>
                <option value="OKX API">OKX API</option>
              </select>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="newCurrencyVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleNewCurrency" :disabled="submitting">{{ submitting ? '提交中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- TOTP 管理弹窗 -->
    <div v-if="totpManageVisible" class="modal-overlay" @click.self="totpManageVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header"><span>管理TOTP绑定渠道</span><button class="btn-close" @click="totpManageVisible = false">&times;</button></div>
        <div class="modal-body">
          <div v-for="item in totpChannels" :key="item.name" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f0f0f0">
            <div>
              <div style="font-weight:600;font-size:13px">{{ item.name }}</div>
              <div style="font-size:12px;color:#999">{{ item.desc }}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <span :class="item.active ? 'badge-green' : 'badge-gray'">{{ item.active ? '已绑定' : '未绑定' }}</span>
              <a v-if="!item.active" href="javascript:;" @click="bindTotp(item)">绑定</a>
              <a v-else href="javascript:;" style="color:#ff4d4f" @click="unbindTotp(item)">解绑</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { toast } from '@/utils/toast'

const activeTab = ref('notify')

const varHelpText = computed(() =>
  '变量说明: {{period}} 周期 · {{deadline}} 截止时间 · {{link}} 操作链接 · {{target}} 目标员工 · {{hash}} 操作哈希'
)

const freezeTarget = ref('')
const refreshing = ref(false)
const submitting = ref(false)
const newTplVisible = ref(false)
const newChainVisible = ref(false)
const newCurrencyVisible = ref(false)
const totpManageVisible = ref(false)
const currentTz = ref('Asia/Shanghai')

const tabs = [
  { key: 'notify', label: '通知模板' },
  { key: 'approvalchain', label: '审批链路' },
  { key: 'currency', label: '币种汇率' },
  { key: 'timezone', label: '时区管理' },
  { key: 'sysinfo', label: '系统信息' },
  { key: 'level', label: '层级管理' },
  { key: 'menuperm', label: '菜单权限' },
  { key: 'dataperm', label: '数据权限' },
  { key: 'rolematrix', label: '角色码矩阵' },
  { key: 'masking', label: '字段脱敏' },
  { key: 'wbconfig', label: '工作台配置' },
  { key: 'totplog', label: 'TOTP日志' },
]

// L6 actions
function handleFreeze() { toast.warning('账号冻结需TOTP二次验证，请使用 Google 令牌确认') }
function handlePayrollDecision() { toast.warning('薪酬终审面板 (L6专属)，需TOTP验证') }
function handleOrgChange() { toast.warning('组织架构调整终审，需 L6 + Z-L5B HRBP总监双签') }
function handleCircuitBreak() { toast.warning('极端分差熔断覆盖，需 TOTP + 审计留痕') }
function handleEmergencyUnlock() { toast.warning('紧急解锁需 L6+Z-L4A3 双签 + TOTP') }

// TOTP
function showTotpLog() { toast.info('近7天 TOTP 验证记录：成功 6 次 / 失败 1 次 · 无异常告警') }
function handleTotpReset() { toast.error('重置密钥高危操作，需 L6 + Z-L4C1 双签，请发起工单') }
function bindTotp(item: any) { toast.success(`${item.name} 绑定申请已发送`) }
function unbindTotp(item: any) { toast.warning(`${item.name} 解绑需二次确认`) }

const totpChannels = ref([
  { name: 'Google Authenticator', desc: '已绑定 · 绑定时间: 2025-12-20', active: true },
  { name: '短信 SMS', desc: '+86 138****8000 · 最近使用: 2小时前', active: true },
  { name: '邮箱', desc: 'ban****@l.com · 最近使用: 3天前', active: true },
  { name: 'YubiKey 硬件令牌', desc: '序列号: YK-7X2A...F9 (L6专属)', active: true },
])

// 通知模板
interface NotifyTpl {
  id: string; event: string; channel: string; role: string; tpl: string; enabled: boolean
}
const notifyTemplates = ref<NotifyTpl[]>([
  { id: 'TPL_001', event: '双周绩效评估发起', channel: 'TG Bot + 站内信', role: '被评估人', tpl: '{{period}}绩效评估已发起，请于{{deadline}}前完成自评', enabled: true },
  { id: 'TPL_002', event: '第一道铡刀催办(Day6)', channel: 'TG Bot', role: '未打分评分人', tpl: '{{period}}评分剩余36小时，未完成将触发连带扣分！', enabled: true },
  { id: 'TPL_003', event: '第二道铡刀锁定(Day7)', channel: 'TG Bot + Email', role: 'L5A1+HRBP', tpl: '{{period}}评分已锁定，缺席评分人{{abort_list}}已进入处罚队列', enabled: true },
  { id: 'TPL_004', event: '极端分差熔断', channel: 'TG Bot', role: 'HRBP', tpl: '{{target}}出现极端分差(S={{score}},σ={{sigma}})，请5工作日内复核', enabled: true },
  { id: 'TPL_005', event: '薪酬打款完成', channel: 'TG Bot', role: '员工本人', tpl: '{{period}}薪酬已发放：底薪¥{{base}} + 奖金¥{{bonus}}', enabled: true },
  { id: 'TPL_006', event: 'USDT死锁告警', channel: 'TG Bot + Email', role: 'L6+Z-L4A3', tpl: 'USDT资金池死锁！可用余额{{available}} < 阈值{{threshold}}', enabled: true },
  { id: 'TPL_007', event: '清退3秒预冻结', channel: '系统拦截', role: '被清退人', tpl: '您的账户已进入3秒预冻结倒计时', enabled: true },
  { id: 'TPL_008', event: '入职工单审批通过', channel: 'Email + TG Bot', role: 'HR+入职人', tpl: '入职工单{{tid}}已审批通过，工号{{eid}}已生成', enabled: true },
  { id: 'TPL_009', event: '最高制裁指令执行', channel: 'TG Bot + Email + SMS', role: '全员广播', tpl: 'L6最高制裁指令已执行：{{action}}，哈希{{hash}}', enabled: true },
  { id: 'TPL_010', event: 'HC招聘到offer', channel: 'TG Bot', role: '招聘经理+用人部门', tpl: '{{candidate}}已接受offer，预计{{date}}入职', enabled: true },
])
const tplForm = reactive({ event: '', trigger: undefined as string | undefined, channels: [] as string[], tpl: '' })
function editTemplate(r: any) { toast.info(`编辑模板 ${r.id}，变更后需 Z-L5B 审批`) }
function previewTemplate(r: any) { toast.info(`测试通知已发送 [TEST] · 模板: ${r.id}`) }
function handleNewTpl() {
  submitting.value = true
  setTimeout(() => { submitting.value = false; newTplVisible.value = false; toast.success('模板已保存并启用') }, 800)
}

// 审批链路
interface Chain { type: string; flow: string; days: string; owner: string; note?: string }
const approvalChains = ref<Chain[]>([
  { type: '入职工单', flow: 'HR发起 → 用人部门L5A1 → Z-L4C1人事经理 → L6(批量签批)', days: '2-3天', owner: 'Z-L4C1' },
  { type: '新增岗位申请', flow: '部门发起(L4) → 序列L5A1 → Z-L5B(ODC) → L6', days: '3-5天', owner: 'Z-L5B' },
  { type: 'HC招聘申请', flow: '用人部门L4 → L5A1 → Z-L4C4招聘经理 → L6', days: '2天', owner: 'Z-L4C4' },
  { type: '内部调岗', flow: '原部门L4 → 目标部门L4 → 双方L5A1 → Z-L4B HRBP经理', days: '3-5天', owner: 'Z-L4B' },
  { type: '薪酬调整', flow: '直属L4 → L5A1 → Z-L4A3财务 → L6', days: '2天', owner: 'Z-L4A3', note: '需冷却期>=6个月' },
  { type: '清退执行(改进期)', flow: 'L4 → L5A1 → Z-L5B HRBP → L6双签', days: '30天改进期+48h执行', owner: 'L6' },
  { type: '快速清退(红线)', flow: 'L5A1 → L6双签 → 3秒预冻结', days: '当日生效', owner: 'L6', note: '仅红线触发' },
  { type: '奖金包切分', flow: 'J-L5A1/Y-L5C1/Z-L5A1 → HRBP复核 → L6终审', days: '3天', owner: '各序列L5A1' },
  { type: '差旅报销', flow: '员工 → 直属L2 → 部门L4 → Z-L3C2行政', days: '5工作日', owner: 'Z-L3C2' },
  { type: '采购审批', flow: '申请人 → 部门L4 → Z-L4A4 → Z-L4A3(>10万) → L6(>50万)', days: '3-7天', owner: 'Z-L4A4' },
  { type: '最高制裁指令', flow: 'L6单点触发 + TOTP二次验证 + 三账号平权冷签', days: '即时', owner: 'L6', note: '不可委托副职' },
])
const chainForm = reactive({ type: '', flow: '', days: '', owner: '', note: '' })
function editChain(r: any) { toast.info(`编辑审批链: ${r.type}，提交后生成新版本，需上级审批`) }
function viewChainHistory(r: any) { toast.info(`查看 ${r.type} 版本历史`) }
function handleNewChain() {
  submitting.value = true
  setTimeout(() => { submitting.value = false; newChainVisible.value = false; toast.success('审批链模板已提交，等待上级审批') }, 800)
}

// 币种汇率
interface Currency { code: string; name: string; symbol: string; usage: string; source: string; primary: boolean }
const currencies = ref<Currency[]>([
  { code: 'CNY', name: '人民币', symbol: '¥', usage: '国内员工主币', source: '-', primary: true },
  { code: 'USD', name: '美元', symbol: '$', usage: '海外员工标价', source: '中国银行中间价', primary: true },
  { code: 'USDT', name: 'Tether', symbol: '₮', usage: '远程员工实际打款', source: 'Binance/OKX双源', primary: true },
  { code: 'HKD', name: '港币', symbol: 'HK$', usage: '香港地区员工', source: '中国银行中间价', primary: false },
  { code: 'EUR', name: '欧元', symbol: '€', usage: '欧洲地区员工', source: '中国银行中间价', primary: false },
  { code: 'JPY', name: '日元', symbol: '¥', usage: '日本地区员工', source: '中国银行中间价', primary: false },
  { code: 'SGD', name: '新加坡元', symbol: 'S$', usage: '东南亚员工', source: '中国银行中间价', primary: false },
])
const rateSources = ref([
  { priority: 1, name: '中国银行中间价', time: '每日09:00自动拉取', status: 'online' },
  { priority: 2, name: 'Binance API', time: '实时(用于USDT)', status: 'online' },
  { priority: 3, name: 'OKX API', time: '实时(USDT备份源)', status: 'online' },
  { priority: 4, name: '国家外汇管理局', time: '每日10:00备份', status: 'online' },
])
const currencyForm = reactive({ code: '', name: '', symbol: '', usage: '', source: '中国银行中间价' })
function refreshRates() {
  refreshing.value = true
  setTimeout(() => { refreshing.value = false; toast.success('已触发主备双源拉取，USD/CNY: 7.1245 · USDT/USD: 1.0012') }, 1000)
}
function editCurrency(r: any) { toast.info(`编辑币种 ${r.code}，主币停用需 L6 审批`) }
function testSource(r: any) { toast.success(`${r.name} 连接测试通过 (延迟 < 200ms)`) }
function handleNewCurrency() {
  submitting.value = true
  setTimeout(() => { submitting.value = false; newCurrencyVisible.value = false; toast.success('新币种已启用，将在下次汇率拉取时更新') }, 800)
}

// 时区
const tzList = [
  { tz: 'Asia/Shanghai', label: 'UTC+8 · 中国标准时间(上海/北京)' },
  { tz: 'Asia/Hong_Kong', label: 'UTC+8 · 香港时间' },
  { tz: 'Asia/Singapore', label: 'UTC+8 · 新加坡时间' },
  { tz: 'Asia/Tokyo', label: 'UTC+9 · 日本标准时间' },
  { tz: 'Europe/London', label: 'UTC+0/+1 · 英国伦敦时间' },
  { tz: 'America/New_York', label: 'UTC-5/-4 · 美国纽约时间' },
  { tz: 'America/Los_Angeles', label: 'UTC-8/-7 · 美国洛杉矶时间' },
  { tz: 'Pacific/Auckland', label: 'UTC+12/+13 · 新西兰奥克兰时间' },
]
const tzDistribution = ref([
  { tz: 'Asia/Shanghai', count: 312, pct: 83, region: '中国大陆' },
  { tz: 'Asia/Hong_Kong', count: 28, pct: 7, region: '香港' },
  { tz: 'Asia/Singapore', count: 18, pct: 5, region: '新加坡' },
  { tz: 'Asia/Tokyo', count: 8, pct: 2, region: '日本' },
  { tz: '其他', count: 8, pct: 2, region: '欧美/其他' },
])
const tzExemptions = ref([
  { empNo: 'EID-20240089', name: '暮光', fromTz: 'Asia/Shanghai', toTz: 'Asia/Tokyo', period: '2026-04-10 ~ 2026-04-20', approver: '星火(HRBP)', status: 'APPROVED' },
  { empNo: 'EID-20240034', name: '星火', fromTz: 'Asia/Shanghai', toTz: 'Asia/Singapore', period: '2026-04-15 ~ 2026-04-30', approver: '飞羽(HRBP)', status: 'PENDING' },
])
function saveTz() { toast.success(`时区已更新为 ${currentTz.value}，立即生效，J1 审计已记录`) }

// 层级管理
const levelData = ref([
  { level: 'L6', name: '集团最高制裁层', seqs: ['L6'], totp: '强制(硬件)', approvalLimit: '全系统无上限', desc: '三账号平权冷签，不可委托副职，不可代签' },
  { level: 'L5', name: '总裁/CEO层', seqs: ['Z', 'Y', 'J'], totp: '强制', approvalLimit: '自序列全部工单', desc: '各序列最高长官，L5A1负制主责' },
  { level: 'L4', name: '总监/经理层', seqs: ['Z', 'Y', 'J'], totp: '强制', approvalLimit: '单笔≤50万', desc: 'L4A/B/C三功能线，负工单一审' },
  { level: 'L3', name: '主管/高级工程师', seqs: ['Z', 'Y', 'J'], totp: '强制', approvalLimit: '单笔≤5万', desc: '基层带队，承接L4下放权限' },
  { level: 'L2', name: '员工/工程师', seqs: ['Z', 'Y', 'J'], totp: '推荐', approvalLimit: '仅自发工单', desc: '无审批权，仅可发起申请' },
  { level: 'L1', name: '实习/外包', seqs: ['Y', 'J'], totp: '不要求', approvalLimit: '无', desc: '权限受限，系统访问白名单制' },
])

// 菜单权限
const menuPermSelectedRole = ref('')
const menuCheckedKeys = ref<string[]>(['dashboard', 'org', 'hcdash', 'position', 'roster'])
const menuTree = ref([
  { title: '工作台', key: 'dashboard', children: [{ title: '数据看板', key: 'dashboard_board' }, { title: '待办事项', key: 'dashboard_todo' }, { title: '快速入口', key: 'dashboard_quick' }] },
  { title: '组织架构', key: 'org', children: [{ title: '架构树形图', key: 'org_tree' }, { title: '派驻管理', key: 'org_dispatch' }, { title: '新建节点', key: 'org_create' }] },
  { title: 'HC管理', key: 'hcdash', children: [{ title: 'A表总览', key: 'hcdash_a' }, { title: 'B表HRBP', key: 'hcdash_b' }, { title: 'D表组织节点', key: 'hcdash_d' }, { title: '预警日志', key: 'hcdash_alert' }] },
  { title: '岗位管理', key: 'position', children: [{ title: '岗位列表', key: 'position_list' }, { title: '岗位创建', key: 'position_create' }, { title: '编制调整', key: 'position_budget' }] },
  { title: '花名册', key: 'roster', children: [{ title: 'D表员工', key: 'roster_d' }, { title: 'A/B表管理', key: 'roster_ab' }, { title: '薪酬字段', key: 'roster_salary' }, { title: '导出功能', key: 'roster_export' }] },
  { title: '绩效', key: 'perf', children: [{ title: '绩效评估', key: 'perf_eval' }, { title: '奖金分配', key: 'perf_bonus' }, { title: '熔断管理', key: 'perf_fuse' }] },
  { title: '薪酬', key: 'salary', children: [{ title: '薪酬发放', key: 'salary_pay' }, { title: 'USDT管理', key: 'salary_usdt' }, { title: '终审裁决', key: 'salary_final' }] },
  { title: '系统设置', key: 'system', children: [{ title: '通知模板', key: 'system_notify' }, { title: '审批链路', key: 'system_chain' }, { title: '层级管理', key: 'system_level' }, { title: 'TOTP日志', key: 'system_totp' }, { title: '最高制裁', key: 'system_l6' }] },
])
const roleCodeList = ref([
  { code: 'L6', seq: 'L6' },
  { code: 'Z-L5A1', seq: 'Z' }, { code: 'Z-L5B', seq: 'Z' }, { code: 'Z-L5C1', seq: 'Z' },
  { code: 'Z-L4A1', seq: 'Z' }, { code: 'Z-L4A2', seq: 'Z' }, { code: 'Z-L4A3', seq: 'Z' }, { code: 'Z-L4A4', seq: 'Z' },
  { code: 'Z-L4B', seq: 'Z' }, { code: 'Z-L4C1', seq: 'Z' }, { code: 'Z-L4C2', seq: 'Z' }, { code: 'Z-L4C3', seq: 'Z' },
  { code: 'Y-L5A1', seq: 'Y' }, { code: 'Y-L5B', seq: 'Y' }, { code: 'Y-L5C1', seq: 'Y' },
  { code: 'Y-L4A1', seq: 'Y' }, { code: 'Y-L4B', seq: 'Y' }, { code: 'Y-L4C1', seq: 'Y' },
  { code: 'J-L5A1', seq: 'J' }, { code: 'J-L5B', seq: 'J' },
  { code: 'J-L4A1', seq: 'J' }, { code: 'J-L4B', seq: 'J' }, { code: 'J-L4C1', seq: 'J' },
])
function saveMenuPerm() { toast.success(`角色码 ${menuPermSelectedRole.value} 菜单权限已保存，下次登录生效`) }

// 数据权限
const dataPermData = ref([
  { roleCode: 'L6', seq: 'L6', viewScope: '全集团所有员工', salaryVisible: '可见', export: true },
  { roleCode: 'Z-L5A1', seq: 'Z', viewScope: '全集团员工（除薪酬明细）', salaryVisible: '脱敏', export: true },
  { roleCode: 'Z-L5B', seq: 'Z', viewScope: 'HRBP管辖范围内全员', salaryVisible: '脱敏', export: true },
  { roleCode: 'Z-L4B', seq: 'Z', viewScope: '所在事业部员工', salaryVisible: '脱敏', export: false },
  { roleCode: 'Z-L4A3', seq: 'Z', viewScope: '全集团薪酬数据', salaryVisible: '可见', export: true },
  { roleCode: 'Y-L5A1', seq: 'Y', viewScope: 'Y序列全员', salaryVisible: '不可见', export: false },
  { roleCode: 'Y-L4A1', seq: 'Y', viewScope: '直属下级员工', salaryVisible: '不可见', export: false },
  { roleCode: 'J-L5A1', seq: 'J', viewScope: 'J序列全员', salaryVisible: '不可见', export: false },
])
function editDataPerm(r: any) { toast.info(`编辑 ${r.roleCode} 数据权限，修改需 Z-L5B 审批`) }

// 角色码矩阵
const roleMatrixData = ref([
  { code: 'L6', seq: 'L6', level: 'L6', funcLine: '-', desc: '集团最高权力层', count: 1, status: 'ACTIVE' },
  { code: 'Z-L5A1', seq: 'Z', level: 'L5', funcLine: 'A', desc: '大综合部总裁', count: 1, status: 'ACTIVE' },
  { code: 'Z-L5B', seq: 'Z', level: 'L5', funcLine: 'B', desc: 'ODC总监/HRBP总监', count: 1, status: 'ACTIVE' },
  { code: 'Z-L5C1', seq: 'Z', level: 'L5', funcLine: 'C', desc: '行政总监', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4A1', seq: 'Z', level: 'L4', funcLine: 'A', desc: '大综合副总裁', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4A2', seq: 'Z', level: 'L4', funcLine: 'A', desc: 'HR总监', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4A3', seq: 'Z', level: 'L4', funcLine: 'A', desc: '财务总监', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4A4', seq: 'Z', level: 'L4', funcLine: 'A', desc: '采购总监', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4B', seq: 'Z', level: 'L4', funcLine: 'B', desc: 'HRBP经理（ODC派驻）', count: 3, status: 'ACTIVE' },
  { code: 'Z-L4C1', seq: 'Z', level: 'L4', funcLine: 'C', desc: '人事经理', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4C2', seq: 'Z', level: 'L4', funcLine: 'C', desc: '法务经理', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4C3', seq: 'Z', level: 'L4', funcLine: 'C', desc: '审计合规经理', count: 1, status: 'ACTIVE' },
  { code: 'Z-L4C4', seq: 'Z', level: 'L4', funcLine: 'C', desc: '招聘经理', count: 1, status: 'ACTIVE' },
  { code: 'Y-L5A1', seq: 'Y', level: 'L5', funcLine: 'A', desc: '养人单位CEO', count: 1, status: 'ACTIVE' },
  { code: 'Y-L5B', seq: 'Y', level: 'L5', funcLine: 'B', desc: 'HRBP总监', count: 1, status: 'ACTIVE' },
  { code: 'Y-L5C1', seq: 'Y', level: 'L5', funcLine: 'C', desc: '行政总监', count: 1, status: 'ACTIVE' },
  { code: 'Y-L4A1', seq: 'Y', level: 'L4', funcLine: 'A', desc: '直属业务GM', count: 4, status: 'ACTIVE' },
  { code: 'Y-L4B', seq: 'Y', level: 'L4', funcLine: 'B', desc: '综合部HRBP（ODC派驻）', count: 2, status: 'ACTIVE' },
  { code: 'Y-L4C1', seq: 'Y', level: 'L4', funcLine: 'C', desc: '行政支持经理', count: 2, status: 'ACTIVE' },
  { code: 'J-L5A1', seq: 'J', level: 'L5', funcLine: 'A', desc: '用人单位CEO', count: 2, status: 'ACTIVE' },
  { code: 'J-L5B', seq: 'J', level: 'L5', funcLine: 'B', desc: 'HRBP总监', count: 2, status: 'ACTIVE' },
  { code: 'J-L4A1', seq: 'J', level: 'L4', funcLine: 'A', desc: '下级公司GM', count: 4, status: 'ACTIVE' },
  { code: 'J-L4B', seq: 'J', level: 'L4', funcLine: 'B', desc: 'HRBP经理', count: 3, status: 'ACTIVE' },
  { code: 'J-L4C1', seq: 'J', level: 'L4', funcLine: 'C', desc: '行政经理', count: 2, status: 'ACTIVE' },
])
function viewRoleCode(r: any) { toast.info(`角色码 ${r.code} 详情：功能线${r.funcLine}，在岗${r.count}人，${r.desc}`) }
function editRoleCode(r: any) { toast.info(`编辑角色码 ${r.code}，修改需 L6 审批`) }
function disableRoleCode(r: any) { toast.warning(`停用 ${r.code} 需确保无在岗员工，需 L6 + Z-L5A1 双签`) }
function addRoleCode() { toast.info('新增角色码申请需提交工单，由 Z-L5B 审批，L6 终签') }

// 字段脱敏
const maskingData = ref([
  { field: 'phone', desc: '手机号码', rule: '前3后4显示，中间****', sensitive: true, enabled: true },
  { field: 'idCard', desc: '身份证号', rule: '前6后4显示，中间****', sensitive: true, enabled: true },
  { field: 'bankAccount', desc: '银行卡号', rule: '后4位显示，其余****', sensitive: true, enabled: true },
  { field: 'email', desc: '邮箱地址', rule: '前3位+@domain显示', sensitive: true, enabled: true },
  { field: 'baseSalary', desc: '底薪', rule: '仅L4A3+L6可见原值，其余****', sensitive: true, enabled: true },
  { field: 'bonus', desc: '奖金包/奖金金额', rule: 'L5A1+L6可见，HRBP可见本序列', sensitive: true, enabled: true },
  { field: 'usdtAddress', desc: 'USDT收款地址', rule: '仅本人+L4A3+L6可见', sensitive: true, enabled: true },
  { field: 'realName', desc: '真实姓名', rule: '仅花名展示，后台按权限可见', sensitive: false, enabled: true },
  { field: 'deptName', desc: '部门名称', rule: '全员可见，无脱敏', sensitive: false, enabled: false },
  { field: 'positionCode', desc: '角色码', rule: '全员可见', sensitive: false, enabled: false },
])
function toggleMask(record: any, v: boolean) {
  if (record.sensitive && !v) {
    toast.error(`${record.field} 为高敏字段，关闭脱敏需 L6+Z-L4A3 双签并发起审计工单`)
    return
  }
  record.enabled = v
  toast.success(`${record.field} 脱敏已${v ? '开启' : '关闭'}`)
}

// 工作台配置
const wbConfigData = ref([
  { id: 1, module: '数据看板', roles: 'L6, Z-L5A1, Z-L5B, Y-L5A1, J-L5A1', order: 1, visible: true },
  { id: 2, module: '待办事项', roles: '全角色码', order: 2, visible: true },
  { id: 3, module: 'HC预警', roles: 'Z-L5A1, Z-L5B, Z-L4B, Y-L5A1, J-L5A1', order: 3, visible: true },
  { id: 4, module: '奖金分配进度', roles: 'L6, Z-L5A1, Y-L5A1, J-L5A1, Z-L5B', order: 4, visible: true },
  { id: 5, module: '绩效评分面板', roles: 'L4及以上', order: 5, visible: true },
  { id: 6, module: '审批工单', roles: '全角色码', order: 6, visible: true },
  { id: 7, module: '最高制裁指令', roles: 'L6', order: 1, visible: true },
  { id: 8, module: '副职授权管理', roles: 'L5A1及以上', order: 7, visible: true },
  { id: 9, module: 'TOTP绑定状态', roles: 'L3及以上', order: 8, visible: true },
  { id: 10, module: '系统公告', roles: '全角色码', order: 9, visible: true },
])
function saveWbConfig() { toast.success('工作台配置已保存，下次刷新后生效') }

// TOTP日志
const totpLogFilter = ref('')
const totpLogResult = ref('')
const totpLogData = ref([
  { id: 1, time: '2026-04-17 09:02:14', user: '墨渊', roleCode: 'Z-L5A1', action: '系统登录', channel: 'Google', ip: '10.0.1.12', result: 'SUCCESS' },
  { id: 2, time: '2026-04-17 08:55:33', user: '星火', roleCode: 'Y-L4A1', action: '导出花名册', channel: 'SMS', ip: '10.0.2.8', result: 'SUCCESS' },
  { id: 3, time: '2026-04-17 08:41:07', user: 'L6账号A', roleCode: 'L6', action: '最高制裁指令-账号冻结', channel: 'YubiKey', ip: '192.168.1.1', result: 'SUCCESS' },
  { id: 4, time: '2026-04-17 08:40:22', user: 'L6账号A', roleCode: 'L6', action: '最高制裁指令(冷签)', channel: 'YubiKey', ip: '192.168.1.1', result: 'SUCCESS' },
  { id: 5, time: '2026-04-16 18:13:55', user: '朝霞', roleCode: 'Z-L4A2', action: '薪酬数据查看', channel: 'Email', ip: '10.0.1.45', result: 'SUCCESS' },
  { id: 6, time: '2026-04-16 17:22:10', user: '织梦', roleCode: 'J-L3C1', action: '系统登录', channel: 'Google', ip: '10.0.3.22', result: 'FAIL' },
  { id: 7, time: '2026-04-16 16:08:44', user: '飞羽', roleCode: 'Y-L4B', action: '派驻工单提交', channel: 'SMS', ip: '10.0.2.15', result: 'SUCCESS' },
  { id: 8, time: '2026-04-16 14:55:01', user: '晨曦', roleCode: 'J-L4C2', action: '导出员工列表', channel: 'Google', ip: '10.0.3.7', result: 'SUCCESS' },
  { id: 9, time: '2026-04-16 11:30:29', user: '清风', roleCode: 'Z-L4C3', action: '审计报告导出', channel: 'YubiKey', ip: '10.0.1.88', result: 'SUCCESS' },
  { id: 10, time: '2026-04-16 10:17:52', user: '暮光', roleCode: 'Y-L4B', action: '系统登录', channel: 'SMS', ip: '10.0.2.33', result: 'SUCCESS' },
])
function exportTotpLog() { toast.success('TOTP使用日志已导出，文件将在30秒内发送至您的邮箱') }
</script>

<style scoped>
.page-container { padding: 0; }
.tree-container { border: 1px solid #f0f0f0; border-radius: 4px; padding: 12px; max-height: 400px; overflow-y: auto; }
.tree { list-style: none; padding-left: 0; }
.tree ul { list-style: none; padding-left: 20px; }
.tree li { padding: 3px 0; }
.tree label { cursor: pointer; font-size: 13px; display: flex; align-items: center; gap: 6px; }
</style>
