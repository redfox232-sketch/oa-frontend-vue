<template>
  <div class="page-container">
    <!-- 顶部 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <h1 style="font-size:18px;font-weight:700;color:var(--text);margin:0">编制大盘 · HC Dashboard</h1>
      <div style="display:flex;gap:8px">
        <button class="btn" @click="showAlertLog = true">HC预警日志</button>
        <button class="btn btn-primary" @click="showNewHCRecruit = true">+ 新建HC申请</button>
      </div>
    </div>

    <!-- ===== HC 预警面板 ===== -->
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div>
          <div style="font-size:14px;font-weight:700;color:var(--text)">HC 预警面板</div>
          <div style="font-size:11px;color:var(--text2);margin-top:2px">HC 按年度编制总额百分比: >=80% 黄色预警 · >=95% 红色告警 · =100% 极度超编通知顾问审计长</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm" @click="showFrozen = true">查看已冻结</button>
          <button class="btn btn-sm" @click="showAlertLog = true">调度历史</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
        <div v-for="c in warnCards" :key="c.label" :style="{ background: c.bg, borderRadius:'12px', padding:'16px 20px', display:'flex', alignItems:'center', gap:'12px' }">
          <span style="font-size:24px">{{ c.icon }}</span>
          <div>
            <div :style="{ fontSize:'28px', fontWeight:800, color: c.color }">{{ c.val }}</div>
            <div :style="{ fontSize:'11px', color: c.color }">{{ c.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 公司编制汇总 ===== -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="padding:16px 20px;border-bottom:1px solid var(--border,#f0f0f0);font-size:14px;font-weight:600;color:var(--text)">公司编制汇总</div>
      <table class="data-table">
        <thead>
          <tr>
            <th>公司</th><th>序列</th><th>预算</th><th>实际</th><th>占比</th><th>HC预警</th><th>预警配置</th><th>负责人</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(c, i) in companySummary" :key="i">
            <td style="font-weight:500;color:var(--text)">{{ c.name }}</td>
            <td>
              <span :style="{ display:'inline-block', width:'20px', height:'20px', borderRadius:'10px', background: c.seq === 'Z' ? '#2C6CFF' : c.seq === 'J' ? '#F84721' : '#FAAD14', color:'#fff', fontSize:'10px', fontWeight:700, textAlign:'center', lineHeight:'20px' }">{{ c.seq }}</span>
            </td>
            <td>{{ c.approved }}</td>
            <td style="font-weight:600">{{ c.used }}</td>
            <td :style="{ fontWeight:700, color: c.rate >= 100 ? '#F84721' : c.rate >= 90 ? '#F84721' : c.rate >= 80 ? '#FAAD14' : '#00B96B' }">{{ c.rate }}%</td>
            <td>
              <span :class="c.rate >= 95 ? 'badge-red' : c.rate >= 80 ? 'badge-gold' : 'badge-green'">
                {{ c.rate >= 100 ? '超标预警' : c.rate >= 95 ? '红色告警' : c.rate >= 80 ? '黄色预警' : '正常' }}
              </span>
            </td>
            <td style="font-size:11px;color:var(--text2)">{{ c.alertConfig || '-' }}</td>
            <td style="font-size:12px;color:var(--text2)">{{ c.manager || '-' }}</td>
            <td><button class="btn btn-sm" @click="openCompanyDetail(c)">查看详情</button></td>
          </tr>
        </tbody>
      </table>
      <div style="padding:10px 20px;font-size:12px;color:var(--text2)">共 {{ companySummary.length }} 条 · L6全量视角</div>
    </div>

    <!-- ===== L6集团总HC预算·占用分析 ===== -->
    <div class="card" style="margin-bottom:16px">
      <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:16px">L6集团总HC预算 · 占用分析</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px">
        <div v-for="k in budgetKpis" :key="k.label" style="text-align:center">
          <div style="font-size:32px;font-weight:800;color:var(--primary,#2C6CFF)">{{ k.val }}</div>
          <div style="font-size:11px;color:var(--text2);margin-top:4px">{{ k.label }}</div>
        </div>
      </div>
      <div style="display:grid;gap:6px;font-size:12px">
        <div v-for="b in budgetBars" :key="b.label" style="display:flex;align-items:center;gap:8px">
          <span style="width:60px;color:var(--text2)">{{ b.label }}</span>
          <div style="flex:1;height:12px;background:var(--bg3,#f0f0f0);border-radius:6px;overflow:hidden">
            <div :style="{ height:'100%', width: (b.val / totalBudget * 100) + '%', background: b.color, borderRadius:'6px' }"></div>
          </div>
          <span style="width:60px;text-align:right;font-weight:600">{{ b.val }}/{{ totalBudget }}</span>
        </div>
      </div>
    </div>

    <!-- ===== HC vs 岗位对比 ===== -->
    <div class="card" style="margin-bottom:16px">
      <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:16px">HC vs 岗位 对比面板 (核心概念: 岗位 != HC)</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:12px">
        <div v-for="k in positionKpis" :key="k.label" class="card" style="text-align:center;padding:20px 16px;margin:0">
          <div style="font-size:32px;font-weight:800;color:var(--primary,#2C6CFF)">{{ k.val }}</div>
          <div style="font-size:11px;color:var(--text2);margin-top:6px">{{ k.label }}</div>
        </div>
      </div>
      <div style="font-size:11px;color:var(--text2)">
        <b style="color:var(--primary,#2C6CFF)">岗位(Position)</b> = 岗位定义本身占0个HC，只有员工入职后占HC。
        <b style="color:var(--primary,#2C6CFF)">HC(Headcount)</b> = 实际招入的人头占比额。匹配率THCR: 岗位总数 > HC消耗总数，有空缺岗位尚未占HC
      </div>
    </div>

    <!-- ===== A/B/D 三表编制联动 ===== -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="display:flex;gap:0;padding:0 20px;border-bottom:1px solid var(--border,#f0f0f0)">
        <button v-for="t in rosterTabs" :key="t.key"
          :style="{ padding:'12px 20px', fontSize:'13px', border:'none', background:'transparent', cursor:'pointer', borderBottom: activeRosterTab === t.key ? '2px solid var(--primary,#2C6CFF)' : '2px solid transparent', color: activeRosterTab === t.key ? 'var(--primary,#2C6CFF)' : 'var(--text2)', fontWeight: activeRosterTab === t.key ? 600 : 400 }"
          @click="switchRosterTab(t.key)">
          {{ t.label }}
        </button>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>花名</th><th>角色码</th><th>序列</th><th>职能线</th><th>部门</th><th>打表</th><th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rosterData.length === 0">
            <td colspan="7" style="text-align:center;padding:24px;color:var(--text2)">无数据</td>
          </tr>
          <tr v-for="(e, i) in rosterData" :key="i">
            <td style="font-weight:500;color:var(--text)">{{ e.alias || e.name || '-' }}</td>
            <td style="font-size:12px">{{ e.roleCode || '-' }}</td>
            <td>
              <span :style="{ color: e.sequence === 'J' ? '#F84721' : '#FAAD14', fontWeight:700 }">{{ e.sequence || 'Y' }}</span>
            </td>
            <td><span class="badge-blue">{{ e.skillLine ? e.skillLine + '线' : 'A线' }}</span></td>
            <td style="font-size:12px;color:var(--text2)">{{ e.department || e.deptName || '-' }}</td>
            <td style="font-size:12px;color:var(--text2)">{{ activeRosterTab }}</td>
            <td>
              <span :class="e.status === 'PENDING_TERMINATION' ? 'badge-gold' : 'badge-green'">
                {{ e.status === 'ACTIVE' ? '在职' : e.status || '在职' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      <div style="padding:10px 20px;font-size:12px;color:var(--text2)">共 {{ rosterData.length }} 条 · L6全量视角</div>
    </div>

    <!-- ===== 四色预警看板 ===== -->
    <div class="card" style="margin-bottom:16px">
      <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:12px">四色预警看板 · 按公司HC占用率</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
        <div v-for="p in fourColorPanels" :key="p.label"
          :style="{ background: p.bg, borderRadius:'12px', padding:'16px', border: '1px solid ' + p.border + '20' }">
          <div :style="{ fontSize:'13px', fontWeight:700, color: p.border, marginBottom:'6px' }">
            ● {{ p.label }}
            <span class="badge-blue" :style="{ marginLeft:'4px', background: p.border + '10', color: p.border, borderColor: p.border + '30' }">{{ p.badge }}</span>
          </div>
          <div style="font-size:11px;color:var(--text2);white-space:pre-line;line-height:1.6">{{ p.sub }}</div>
        </div>
      </div>
    </div>

    <!-- ===== HC招聘申请 ===== -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--border,#f0f0f0)">
        <div>
          <div style="font-size:14px;font-weight:600;color:var(--text)">HC招聘申请（基于空缺岗位匹配入口）</div>
          <div style="font-size:11px;color:var(--text2);margin-top:2px">HC口径: 仅对已存在的空缺岗位匹配成入人 · 新岗位需先到"岗位管理"注册 · 新增通道走审批</div>
        </div>
        <button class="btn btn-primary btn-sm" @click="showNewHCRecruit = true">+ 新建HC招聘</button>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>工单号</th><th>申请公司</th><th>招聘岗位</th><th>职能线</th><th>拟招</th><th>现有/编</th><th>状态</th><th>负责人</th><th>发起时间</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="hcRequests.length === 0">
            <td colspan="10" style="text-align:center;padding:24px;color:var(--text2)">暂无HC招聘申请</td>
          </tr>
          <tr v-for="(r, i) in hcRequests" :key="i">
            <td style="color:var(--primary,#2C6CFF);font-weight:500;font-size:12px">{{ r.hcCode || r.id || r.appNo }}</td>
            <td style="font-size:12px">{{ r.entityCode || r.deptName || '-' }}</td>
            <td style="font-weight:500;color:var(--text)">{{ r.positionName || '-' }}</td>
            <td><span class="badge-blue">{{ r.positionLevel || r.sequenceType || '-' }}</span></td>
            <td style="font-weight:600">{{ r.headcount || 1 }}</td>
            <td style="font-size:12px">{{ r.applicantRole || '-' }}</td>
            <td>
              <span :class="statusBadgeClass(r.status)">{{ statusLabel[r.status] || r.status }}</span>
            </td>
            <td style="font-size:11px;color:var(--text2)">{{ r.applicant || r.applicantRole || '-' }}</td>
            <td style="font-size:11px;color:var(--text2)">{{ formatTime(r.createTime) }}</td>
            <td><button class="btn btn-sm" style="color:var(--primary,#2C6CFF)">查看</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ===== HC合量核对 ===== -->
    <div class="card" style="margin-bottom:16px">
      <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:16px">HC合量核对 · 上月末</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
        <div v-for="k in reconcileKpis" :key="k.label" style="text-align:center">
          <div :style="{ fontSize:'32px', fontWeight:800, color: k.color }">{{ k.val }}</div>
          <div style="font-size:11px;color:var(--text2);margin-top:4px">{{ k.label }}</div>
        </div>
      </div>
    </div>

    <!-- ===== 弹窗：HC预警推送日志 ===== -->
    <div v-if="showAlertLog" class="modal-overlay" @click.self="showAlertLog = false">
      <div class="modal-panel" style="width:720px">
        <div class="modal-header">
          <span class="modal-title">HC 预警推送日志</span>
          <button class="modal-close" @click="showAlertLog = false">&times;</button>
        </div>
        <div style="padding:16px 24px">
          <table class="data-table">
            <thead>
              <tr>
                <th>部门</th><th>告警级别</th><th>使用率</th><th>推送时间</th><th>通知对象</th><th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in alertLogData" :key="record.id">
                <td>{{ record.dept }}</td>
                <td>
                  <span :class="record.level === 'RED' ? 'badge-red' : record.level === 'YELLOW' ? 'badge-gold' : 'badge-green'">
                    {{ record.level === 'RED' ? '红色' : record.level === 'YELLOW' ? '黄色' : '绿色' }}
                  </span>
                </td>
                <td>{{ record.usageRate }}%</td>
                <td>{{ record.pushTime }}</td>
                <td>{{ record.receiver }}</td>
                <td>
                  <span style="display:inline-flex;align-items:center;gap:4px">
                    <span class="status-dot" :style="{ background: record.pushed ? '#52c41a' : '#ff4d4f' }"></span>
                    {{ record.pushed ? '已推送' : '推送失败' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ===== 弹窗：已冻结列表 ===== -->
    <div v-if="showFrozen" class="modal-overlay" @click.self="showFrozen = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span class="modal-title">已冻结 HC 部门</span>
          <button class="modal-close" @click="showFrozen = false">&times;</button>
        </div>
        <div style="padding:16px 24px">
          <div class="alert alert-error" style="margin-bottom:16px">
            <span class="alert-icon">!</span>
            <div>
              <div style="font-weight:600">以下部门 HC 使用率已超 95%，新入职工单已被系统冻结（409 HC_OVERFLOW）</div>
              <div style="margin-top:4px;font-size:13px;color:#666">请联系 Y-L5A1 发起扩编审批，或协调人员流出。</div>
            </div>
          </div>
          <table class="data-table">
            <thead><tr><th>部门</th><th>使用率</th><th>HC上限</th><th>在编</th><th>冻结时间</th></tr></thead>
            <tbody>
              <tr v-for="f in frozenDepts" :key="f.dept">
                <td style="font-weight:500">{{ f.dept }}</td>
                <td style="color:#ff4d4f;font-weight:700">{{ f.rate }}%</td>
                <td>{{ f.limit }}</td>
                <td>{{ f.used }}</td>
                <td style="font-size:12px;color:var(--text2)">{{ f.frozenAt }}</td>
              </tr>
            </tbody>
          </table>
          <div style="text-align:right;margin-top:16px">
            <button class="btn" @click="showFrozen = false">关闭</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 弹窗：公司详情 ===== -->
    <div v-if="showCompanyDetail" class="modal-overlay" @click.self="showCompanyDetail = null">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header">
          <span class="modal-title">{{ showCompanyDetail?.name }} · 编制详情</span>
          <button class="modal-close" @click="showCompanyDetail = null">&times;</button>
        </div>
        <div style="padding:16px 24px">
          <table class="desc-table" style="margin-bottom:16px">
            <tbody>
              <tr><td class="desc-label">公司/部门</td><td>{{ showCompanyDetail?.name }}</td><td class="desc-label">序列</td><td>{{ showCompanyDetail?.seq }}</td></tr>
              <tr><td class="desc-label">HC预算</td><td>{{ showCompanyDetail?.approved }}</td><td class="desc-label">实际在编</td><td>{{ showCompanyDetail?.used }}</td></tr>
              <tr><td class="desc-label">使用率</td><td :style="{ color: showCompanyDetail?.rate >= 95 ? '#ff4d4f' : showCompanyDetail?.rate >= 80 ? '#faad14' : '#52c41a', fontWeight:700 }">{{ showCompanyDetail?.rate }}%</td><td class="desc-label">空缺</td><td>{{ showCompanyDetail?.approved - showCompanyDetail?.used }}</td></tr>
              <tr><td class="desc-label">负责人</td><td>{{ showCompanyDetail?.manager || '-' }}</td><td class="desc-label">预警配置</td><td>{{ showCompanyDetail?.alertConfig || '-' }}</td></tr>
            </tbody>
          </table>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button class="btn" @click="showCompanyDetail = null">关闭</button>
            <button class="btn btn-primary" @click="() => { showCompanyDetail = null; showBudgetAdjustModal = true }">调整预算</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 弹窗：调整HC预算 ===== -->
    <div v-if="showBudgetAdjustModal" class="modal-overlay" @click.self="showBudgetAdjustModal = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span class="modal-title">调整 HC 预算</span>
          <button class="modal-close" @click="showBudgetAdjustModal = false">&times;</button>
        </div>
        <div style="padding:16px 24px">
          <form @submit.prevent="submitBudgetAdjust">
            <div class="form-group">
              <label>目标公司/部门</label>
              <select v-model="budgetForm.targetDept">
                <option disabled value="">请选择</option>
                <option v-for="d in companySummary" :key="d.name" :value="d.name">{{ d.name }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>当前 HC 上限</label>
              <span style="background:var(--bg-secondary,#fafafa);padding:4px 10px;border-radius:4px;color:#8c8c8c">
                {{ budgetForm.currentHeadcount }} 人
              </span>
              <span class="badge-gray" style="margin-left:8px">只读</span>
            </div>
            <div class="form-group">
              <label>申请新 HC 上限</label>
              <input type="number" v-model.number="budgetForm.newHeadcount" min="1" style="width:100%" />
            </div>
            <div class="form-group">
              <label>调整类型</label>
              <span :class="budgetAdjDelta > 0 ? 'badge-green' : budgetAdjDelta < 0 ? 'badge-red' : 'badge-gray'">
                {{ budgetAdjDelta > 0 ? `扩编 +${budgetAdjDelta}` : budgetAdjDelta < 0 ? `缩编 ${budgetAdjDelta}` : '无变化' }}
              </span>
            </div>
            <div class="form-group">
              <label>调整理由</label>
              <textarea v-model="budgetForm.reason" rows="3" placeholder="请填写调整理由（>=30字）" maxlength="300"></textarea>
              <div class="char-count">{{ budgetForm.reason.length }}/300</div>
            </div>
            <div class="form-group">
              <label>生效期</label>
              <input type="date" v-model="budgetForm.effectDate" style="width:100%" />
            </div>
            <div style="text-align:right;margin-top:16px;display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn" @click="showBudgetAdjustModal = false">取消</button>
              <button type="submit" class="btn btn-primary">提交预算调整</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- ===== 弹窗：新建HC招聘申请 ===== -->
    <div v-if="showNewHCRecruit" class="modal-overlay" @click.self="showNewHCRecruit = false">
      <div class="modal-panel" style="max-width:560px;width:90%">
        <div style="display:flex;justify-content:space-between;padding:16px 24px;border-bottom:1px solid var(--border,#f0f0f0)">
          <h3 style="font-size:16px;font-weight:700;color:var(--text);margin:0">新建 HC 招聘申请</h3>
          <button @click="showNewHCRecruit = false" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--text2)">&times;</button>
        </div>
        <div style="padding:16px 24px">
          <div class="alert alert-warning" style="margin-bottom:20px">
            <span class="alert-icon">i</span>
            HC 申请只针对已存在的空缺岗位，请确认岗位状态为 VACANT 后再提交申请。
          </div>
          <form @submit.prevent="submitNewHCRecruit">
            <div class="form-group">
              <label style="color:var(--red,#F84721);font-weight:600">招聘岗位 *</label>
              <input type="text" v-model="recruitForm.position" placeholder="选择空缺岗位" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="form-group">
                <label style="color:var(--red,#F84721);font-weight:600">拟招人数 *</label>
                <select v-model.number="recruitForm.count">
                  <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
                </select>
              </div>
              <div class="form-group">
                <label style="color:var(--red,#F84721);font-weight:600">优先级 *</label>
                <select v-model="recruitForm.priority">
                  <option>P0紧急</option><option>P1高</option><option>P2普通</option><option>P3低</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>预计入职时间</label>
              <input type="date" v-model="recruitForm.expectedDate" />
            </div>
            <div class="form-group">
              <label style="color:var(--red,#F84721);font-weight:600">招聘理由 * <span style="font-weight:400;color:var(--text2);font-size:12px">(>=50字)</span></label>
              <textarea v-model="recruitForm.reason" rows="4" placeholder="业务增长/岗位空缺/人员调整..."></textarea>
              <div class="char-count" :style="{ color: recruitForm.reason.length < 50 ? 'var(--red,#F84721)' : 'var(--text2)' }">{{ recruitForm.reason.length }} / 50</div>
            </div>
            <div style="padding:10px 14px;background:rgba(44,108,255,0.04);border-radius:8px;margin-top:12px;font-size:12px;color:var(--primary,#2C6CFF)">
              i 当前编制: 技术部 {{ totalFilled }}/{{ totalBudget }}人 · 剩余HC: {{ totalVacant }} · 审批流: GM->L5->L6终审
            </div>
            <div style="display:flex;gap:12px;justify-content:center;margin-top:20px;padding-top:16px;border-top:1px solid var(--border,#f0f0f0)">
              <button type="button" class="btn" @click="showNewHCRecruit = false">取消</button>
              <button type="submit" class="btn btn-primary">提交申请</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const showAlertLog = ref(false)
const showNewHCRecruit = ref(false)
const showBudgetAdjustModal = ref(false)
const showFrozen = ref(false)
const showCompanyDetail = ref<any>(null)
const activeRosterTab = ref<'A' | 'B' | 'D'>('A')

interface CompanySummaryItem {
  name: string
  seq: string
  approved: number
  used: number
  rate: number
  alertConfig: string
  manager: string
}

const companySummary = ref<CompanySummaryItem[]>([
  { name: '技术中心', seq: 'Y', approved: 120, used: 115, rate: 96, alertConfig: '>=95% 红色', manager: 'Y-L5A1 银河' },
  { name: '产品中心', seq: 'Y', approved: 60, used: 52, rate: 87, alertConfig: '>=80% 黄色', manager: 'Y-L5A1 银河' },
  { name: '运营部', seq: 'J', approved: 80, used: 78, rate: 98, alertConfig: '>=95% 红色', manager: 'J-L5A1 海浪' },
  { name: '市场部', seq: 'J', approved: 50, used: 38, rate: 76, alertConfig: '-', manager: 'J-L5A1 海浪' },
  { name: '财务中心', seq: 'Z', approved: 40, used: 36, rate: 90, alertConfig: '>=80% 黄色', manager: 'Z-L5A1 月升' },
  { name: '大综合部', seq: 'Z', approved: 30, used: 28, rate: 93, alertConfig: '>=80% 黄色', manager: 'Z-L5A1 月升' },
  { name: 'Z-ODC派驻池', seq: 'Z', approved: 50, used: 49, rate: 98, alertConfig: '>=95% 红色', manager: 'Z-L5A1 月升' },
  { name: '敏捷阵地B', seq: 'J', approved: 70, used: 63, rate: 90, alertConfig: '>=80% 黄色', manager: 'J-L5A1 海浪' },
])

const totalBudget = computed(() => companySummary.value.reduce((s, c) => s + c.approved, 0))
const totalFilled = computed(() => companySummary.value.reduce((s, c) => s + c.used, 0))
const totalVacant = computed(() => totalBudget.value - totalFilled.value)
const fillRate = computed(() => totalBudget.value > 0 ? (totalFilled.value / totalBudget.value * 100).toFixed(1) : '0')

const warnCards = computed(() => {
  const green = companySummary.value.filter(c => c.rate < 80).length
  const gold = companySummary.value.filter(c => c.rate >= 80 && c.rate < 95).length
  const red = companySummary.value.filter(c => c.rate >= 95 && c.rate < 100).length
  const over = companySummary.value.filter(c => c.rate >= 100).length
  return [
    { icon: '\u2705', val: green, label: '正常 (<80%)', bg: '#E8FFF3', color: '#00B96B' },
    { icon: '\u26A0\uFE0F', val: gold, label: '黄色预警 (80%-95%)', bg: '#FFF8E6', color: '#FAAD14' },
    { icon: '\uD83D\uDD34', val: red, label: '红色告警 (95%-100%)', bg: '#FFF1F0', color: '#F84721' },
    { icon: '\uD83D\uDEA8', val: over, label: '超限配额 (>100%)', bg: '#FFF1F0', color: '#F84721' },
  ]
})

const budgetKpis = computed(() => [
  { val: totalBudget.value, label: `L6集团总HC · 100%` },
  { val: totalFilled.value, label: `占用已占 · ${fillRate.value}%` },
  { val: totalVacant.value, label: `可用空间 · ${(100 - Number(fillRate.value)).toFixed(1)}%` },
  { val: pendingOnboard.value, label: `新入职中 · ${totalBudget.value > 0 ? (pendingOnboard.value / totalBudget.value * 100).toFixed(0) : 0}%` },
])

const pendingOnboard = ref(14)

const budgetBars = computed(() => [
  { label: '占用直聘', val: totalFilled.value - pendingOnboard.value, color: '#2C6CFF' },
  { label: '等候入职', val: pendingOnboard.value, color: '#F84721' },
  { label: '剩余空间', val: totalVacant.value, color: '#E9E9E9' },
])

const positionKpis = computed(() => {
  const posTotal = totalBudget.value + 52
  const matchRate = totalBudget.value > 0 ? (totalFilled.value / totalBudget.value * 100).toFixed(1) : '0'
  return [
    { val: posTotal, label: '岗位(Position) 总数' },
    { val: totalFilled.value, label: `合理配额HC 占用HC` },
    { val: posTotal - totalFilled.value, label: '空缺岗位(不占HC)' },
    { val: matchRate + '%', label: `匹配率 · 占用配额 ${totalFilled.value}/${totalBudget.value}` },
  ]
})

const fourColorPanels = computed(() => {
  const byColor = { green: [] as string[], gold: [] as string[], orange: [] as string[], red: [] as string[] }
  for (const c of companySummary.value) {
    const detail = `${c.name} · ${c.used}/${c.approved} (${c.rate}%)`
    if (c.rate >= 100) byColor.red.push(detail)
    else if (c.rate >= 95) byColor.orange.push(detail)
    else if (c.rate >= 80) byColor.gold.push(detail)
    else byColor.green.push(detail)
  }
  return [
    { label: '绿色正常', sub: byColor.green.join('\n') || '无', bg: '#E8FFF3', border: '#00B96B', badge: '<80%' },
    { label: '黄色预警', sub: byColor.gold.join('\n') || '无', bg: '#FFF8E6', border: '#FAAD14', badge: '80~95%' },
    { label: '橙色告警', sub: byColor.orange.join('\n') || '无', bg: '#FFF2E8', border: '#FA8C16', badge: '95~100%' },
    { label: '红色超编', sub: byColor.red.join('\n') || '无', bg: '#FFF1F0', border: '#F84721', badge: '>100%' },
  ]
})

const rosterTabs = computed(() => [
  { key: 'A' as const, label: `A表(直属 · ${rosterData.value.length}人)` },
  { key: 'B' as const, label: 'B表(派驻)' },
  { key: 'D' as const, label: 'D表(全聚合 A+B)' },
])

const rosterData = ref<any[]>([])

function switchRosterTab(tab: 'A' | 'B' | 'D') {
  activeRosterTab.value = tab
  fetchRoster()
}

const hcRequests = ref<any[]>([])

const statusLabel: Record<string, string> = {
  PENDING_L5: 'L5审批中', PENDING_GM: 'GM审批中', APPROVED: '已通过',
  REJECTED: '已驳回', DISPATCHED: '已分派', FILLED: '已招满',
  PENDING: '待审批', HOLD: '搁置中',
}

function statusBadgeClass(s: string) {
  if (s === 'APPROVED' || s === 'FILLED') return 'badge-green'
  if (s === 'REJECTED') return 'badge-red'
  return 'badge-gold'
}

function formatTime(t: string | undefined) {
  if (!t) return '-'
  return t.replace('T', ' ').slice(0, 16)
}

const reconcileKpis = computed(() => [
  { val: totalBudget.value, label: '上月末预算', color: 'var(--primary,#2C6CFF)' },
  { val: totalFilled.value, label: '本月末合量', color: 'var(--primary,#2C6CFF)' },
  { val: 0, label: '净变化量', color: 'var(--green,#00B96B)' },
  { val: '正常', label: '异常状态', color: 'var(--green,#00B96B)' },
])

const alertLogData = ref([
  { id: 1, dept: 'Z-ODC派驻池', level: 'RED', usageRate: 98, pushTime: '2026-04-17 09:15', receiver: 'Y-L5A1 银河', pushed: true },
  { id: 2, dept: '技术中心', level: 'RED', usageRate: 96, pushTime: '2026-04-16 14:30', receiver: 'Y-L5A1 银河', pushed: true },
  { id: 3, dept: '大综合部', level: 'YELLOW', usageRate: 93, pushTime: '2026-04-15 09:00', receiver: 'Z-L5A1 月升', pushed: true },
  { id: 4, dept: '运营部', level: 'YELLOW', usageRate: 86, pushTime: '2026-04-14 16:00', receiver: 'J-L5A1 海浪', pushed: false },
])

const frozenDepts = computed(() =>
  companySummary.value.filter(c => c.rate >= 95).map(c => ({
    dept: c.name, rate: c.rate, limit: c.approved, used: c.used, frozenAt: '2026-04-17 09:00',
  }))
)

const budgetForm = reactive({ targetDept: '', currentHeadcount: 50, newHeadcount: 60, reason: '', effectDate: '' })
const budgetAdjDelta = computed(() => (budgetForm.newHeadcount || 0) - (budgetForm.currentHeadcount || 0))

const recruitForm = reactive({ position: '', count: 1, priority: 'P0紧急', expectedDate: '', reason: '' })

function openCompanyDetail(c: CompanySummaryItem) {
  showCompanyDetail.value = c
}

async function submitBudgetAdjust() {
  if (!budgetForm.reason || budgetForm.reason.length < 30) { toast.warning('调整理由不少于30字'); return }
  try {
    await http.post('/hc/overstaff', null, {
      params: {
        deptId: budgetForm.targetDept,
        sequenceType: 'Y',
        currentHcUsed: budgetForm.currentHeadcount,
        currentHcQuota: budgetForm.currentHeadcount,
        requestedIncrease: budgetAdjDelta.value,
        businessJustification: budgetForm.reason,
        expectedDuration: '6M',
      },
    })
    toast.success('预算调整申请已提交，等待审批')
  } catch { toast.error('提交失败，请重试') }
  showBudgetAdjustModal.value = false
}

async function submitNewHCRecruit() {
  if (!recruitForm.position) { toast.warning('请选择招聘岗位'); return }
  if (recruitForm.reason.length < 50) { toast.warning('招聘理由至少50字'); return }
  try {
    await http.post('/hc/apply', {
      positionCode: recruitForm.position,
      hcCount: recruitForm.count,
      reason: recruitForm.reason,
      recruitType: recruitForm.priority,
    })
    toast.success('HC招聘申请已提交')
    showNewHCRecruit.value = false
    fetchHcRequests()
  } catch { toast.error('提交失败，请重试') }
}

async function fetchDashboard() {
  try {
    const res = await http.get<any>('/hc-dashboard/overview')
    if (res && Array.isArray(res.budgets)) {
      companySummary.value = res.budgets.map((c: any) => ({
        name: c.organizationId || c.name || c.company,
        seq: (c.organizationId || '').startsWith('ORG-Z') ? 'Z' : (c.organizationId || '').startsWith('ORG-J') ? 'J' : 'Y',
        approved: c.approvedHc || c.budget || 0,
        used: c.usedHc || c.filled || 0,
        rate: (c.approvedHc || 1) > 0 ? Math.round((c.usedHc || 0) / (c.approvedHc || 1) * 100) : 0,
        alertConfig: c.alertConfig || '',
        manager: c.manager || '',
      }))
    }
  } catch {}
}

async function fetchHcRequests() {
  try {
    const res = await http.get<any>('/hc/my')
    if (Array.isArray(res)) {
      hcRequests.value = res
    } else if (res?.records) {
      hcRequests.value = res.records
    }
  } catch {}
}

async function fetchRoster() {
  try {
    const table = activeRosterTab.value
    const endpoint = table === 'A' ? '/abcd-table/a-table' : table === 'B' ? '/abcd-table/b-table' : '/abcd-table/d-table'
    const res = await http.get<any>(endpoint, { page: 1, size: 50 })
    if (Array.isArray(res)) {
      rosterData.value = res
    } else if (res?.records) {
      rosterData.value = res.records
    } else {
      rosterData.value = []
    }
  } catch {
    rosterData.value = []
  }
}

onMounted(() => {
  fetchDashboard()
  fetchHcRequests()
  fetchRoster()
})
</script>

<style scoped>
.page-container { padding: 0; }

.card {
  background: var(--card-bg, #fff);
  border: 1px solid var(--border, #f0f0f0);
  border-radius: 8px;
  padding: 16px 20px;
}

.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th { text-align: left; padding: 10px 12px; background: var(--bg-secondary, #fafafa); border-bottom: 1px solid var(--border, #f0f0f0); font-weight: 500; color: #666; }
.data-table td { padding: 10px 12px; border-bottom: 1px solid var(--border, #f0f0f0); }
.data-table tbody tr:hover { background: var(--bg-secondary, #fafafa); }

.desc-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.desc-table td { padding: 8px 12px; border: 1px solid var(--border, #f0f0f0); }
.desc-label { background: var(--bg-secondary, #fafafa); color: #666; font-weight: 500; width: 100px; }

.form-group { margin-bottom: 16px; }
.form-group label { display: block; font-size: 13px; color: #666; margin-bottom: 6px; font-weight: 500; }
.form-group select, .form-group input[type="text"], .form-group input[type="number"], .form-group input[type="date"], .form-group textarea {
  width: 100%; padding: 6px 10px; border: 1px solid var(--border, #d9d9d9); border-radius: 6px; font-size: 13px; background: var(--card-bg, #fff); color: inherit;
}
.form-group textarea { resize: vertical; }
.char-count { font-size: 11px; color: #999; text-align: right; margin-top: 4px; }

.btn { padding: 6px 16px; border: 1px solid var(--border, #d9d9d9); border-radius: 6px; background: var(--card-bg, #fff); cursor: pointer; font-size: 13px; color: inherit; transition: all 0.2s; }
.btn:hover { border-color: #1677ff; color: #1677ff; }
.btn-primary { background: #1677ff; color: #fff; border-color: #1677ff; }
.btn-primary:hover { background: #4096ff; border-color: #4096ff; color: #fff; }
.btn-sm { padding: 3px 10px; font-size: 12px; }

.status-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }

.badge-green { display: inline-block; padding: 0 6px; font-size: 12px; line-height: 20px; border-radius: 4px; background: #f6ffed; color: #52c41a; border: 1px solid #b7eb8f; }
.badge-blue { display: inline-block; padding: 0 6px; font-size: 12px; line-height: 20px; border-radius: 4px; background: #e6f4ff; color: #1677ff; border: 1px solid #91caff; }
.badge-red { display: inline-block; padding: 0 6px; font-size: 12px; line-height: 20px; border-radius: 4px; background: #fff2f0; color: #ff4d4f; border: 1px solid #ffccc7; }
.badge-gold { display: inline-block; padding: 0 6px; font-size: 12px; line-height: 20px; border-radius: 4px; background: #fffbe6; color: #faad14; border: 1px solid #ffe58f; }
.badge-gray { display: inline-block; padding: 0 6px; font-size: 12px; line-height: 20px; border-radius: 4px; background: #fafafa; color: #8c8c8c; border: 1px solid #d9d9d9; }

.alert { display: flex; align-items: flex-start; gap: 8px; padding: 10px 14px; border-radius: 6px; font-size: 13px; }
.alert-icon { flex-shrink: 0; }
.alert-error { background: #fff2f0; border: 1px solid #ffccc7; color: #ff4d4f; }
.alert-warning { background: rgba(250,173,20,0.04); border: 1px solid rgba(250,173,20,0.15); color: #faad14; }

.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal-panel { background: var(--card-bg, #fff); border-radius: 12px; max-height: 85vh; overflow-y: auto; box-shadow: 0 6px 30px rgba(0,0,0,0.12); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid var(--border, #f0f0f0); }
.modal-title { font-size: 16px; font-weight: 600; }
.modal-close { background: none; border: none; font-size: 20px; cursor: pointer; color: #999; padding: 0 4px; }
.modal-close:hover { color: #333; }
</style>
