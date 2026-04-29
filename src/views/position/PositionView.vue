<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <div class="grid-4" style="gap:16px;margin-bottom:16px">
      <div v-for="s in statCards" :key="s.label" class="card" style="padding:16px 20px">
        <div style="font-size:13px;color:#8c8c8c;margin-bottom:6px">{{ s.label }}</div>
        <div style="font-size:28px;font-weight:700" :style="{ color: s.color }">{{ s.value }}</div>
        <div style="font-size:12px;color:#595959;margin-top:4px">{{ s.desc }}</div>
      </div>
    </div>

    <!-- 过滤栏 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <input v-model="searchText" placeholder="岗位名称/岗位码" style="width:200px" />
        </div>
        <div class="form-group">
          <label>序列</label>
          <select v-model="seqFilter" style="width:110px">
            <option :value="undefined">全部</option>
            <option value="Y">Y 养人单位</option>
            <option value="Z">Z 大综合部</option>
            <option value="J">J 用人单位</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="statusFilter" style="width:110px">
            <option :value="undefined">全部</option>
            <option value="NORMAL">正常</option>
            <option value="VACANT">空缺</option>
            <option value="FILLING">补人中</option>
            <option value="FROZEN">冻结</option>
            <option value="REVOKED">已撤销</option>
          </select>
        </div>
        <div class="form-group">
          <label>层级</label>
          <select v-model="levelFilter" style="width:90px">
            <option :value="undefined">全部</option>
            <option v-for="l in [1,2,3,4,5]" :key="l" :value="l">L{{ l }}</option>
          </select>
        </div>
        <div class="form-group" style="margin-left:auto">
          <button class="btn btn-primary" type="button" @click="openCreate">新建岗位申请</button>
        </div>
      </form>
    </div>

    <!-- 岗位列表 -->
    <div class="card">
      <div class="card-body" style="padding:0">
        <table>
          <thead>
            <tr>
              <th style="width:130px">岗位码</th>
              <th style="width:150px">岗位名称</th>
              <th style="width:80px">序列</th>
              <th style="width:65px">层级</th>
              <th style="width:80px">职能线</th>
              <th style="width:80px">编制上限</th>
              <th style="width:200px">在编/空缺</th>
              <th style="width:90px">状态</th>
              <th style="width:260px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="tableLoading">
              <td colspan="9" style="text-align:center;padding:24px;color:#999">加载中...</td>
            </tr>
            <tr v-for="record in filteredList" :key="record.id">
              <td><a @click="viewDetail(record)" style="color:#1677ff;font-weight:500;cursor:pointer">{{ record.positionCode }}</a></td>
              <td>{{ record.name }}</td>
              <td><span :class="'badge-' + seqBadge[record.seq]">{{ record.seq }}</span></td>
              <td>L{{ record.level }}</td>
              <td><span :class="'badge-' + funcLineBadge[record.funcLine]">{{ record.funcLine }}线</span></td>
              <td>{{ record.headcount }}</td>
              <td>
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:13px;min-width:40px">{{ record.filled }}/{{ record.headcount }}</span>
                  <div class="progress-bar" style="flex:1;min-width:60px">
                    <div class="progress-fill" :style="{ width: (record.headcount > 0 ? Math.round(record.filled / record.headcount * 100) : 0) + '%', background: record.filled >= record.headcount ? '#ff4d4f' : '#52c41a' }"></div>
                  </div>
                  <span style="font-size:11px;color:#8c8c8c">空缺{{ record.headcount - record.filled }}</span>
                </div>
              </td>
              <td><span :class="'badge-' + statusBadge[record.status]">{{ statusText[record.status] }}</span></td>
              <td>
                <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
                  <a @click="viewDetail(record)" style="color:#1677ff;cursor:pointer">详情</a>
                  <span style="color:#ddd">|</span>
                  <a v-if="record.status === 'VACANT'" @click="openFill(record)" style="color:#fa8c16;cursor:pointer">补人</a>
                  <a v-if="record.status === 'NORMAL' || record.status === 'VACANT'" @click="openEdit(record)" style="color:#1677ff;cursor:pointer">编辑</a>
                  <a v-if="record.status !== 'FROZEN' && record.status !== 'REVOKED'" @click="openBudget(record)" style="color:#722ed1;cursor:pointer">调整预算</a>
                  <a @click="openTrend(record)" style="color:#13c2c2;cursor:pointer">趋势</a>
                  <a v-if="record.filled === 0 && record.status !== 'REVOKED'" @click="confirmRevoke(record)" style="color:#ff4d4f;cursor:pointer">撤销</a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 1 新建岗位申请 -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header">
          <span>新建岗位申请</span>
          <button class="modal-close" @click="showCreate = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="submitCreate">
            <div class="form-group">
              <label>序列 <span style="color:red">*</span></label>
              <select v-model="createForm.seq">
                <option :value="undefined">请选择序列</option>
                <option value="Y">Y 养人单位（业务/职能）</option>
                <option value="Z">Z 大综合部（行政/共享）</option>
                <option value="J">J 用人单位（陆地）</option>
              </select>
            </div>
            <div class="form-group">
              <label>层级 <span style="color:red">*</span></label>
              <select v-model="createForm.level">
                <option :value="undefined">请选择层级</option>
                <option v-for="l in [1,2,3,4,5]" :key="l" :value="l">L{{ l }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>职能线 <span style="color:red">*</span></label>
              <div style="display:flex;gap:16px">
                <label class="radio-label"><input type="radio" v-model="createForm.funcLine" value="A" /> A线（业务/行政）</label>
                <label class="radio-label"><input type="radio" v-model="createForm.funcLine" value="B" /> B线（HRBP/政委）</label>
                <label class="radio-label"><input type="radio" v-model="createForm.funcLine" value="C" /> C线（HR/招聘）</label>
              </div>
            </div>
            <div class="form-group">
              <label>岗位名称 <span style="color:red">*</span></label>
              <input v-model="createForm.name" placeholder="如：部门主管" />
            </div>
            <div class="form-group">
              <label>上级节点</label>
              <select v-model="createForm.parentNode">
                <option :value="undefined">请选择上级节点</option>
                <option v-for="p in parentNodes" :key="p.code" :value="p.code">{{ p.name }}（{{ p.code }}）</option>
              </select>
            </div>
            <div class="form-group">
              <label>编制人数 <span style="color:red">*</span></label>
              <input type="number" v-model.number="createForm.headcount" min="1" max="500" />
            </div>
            <div class="form-group">
              <label>岗位描述 <span style="color:red">*</span></label>
              <textarea v-model="createForm.description" rows="3" placeholder="请描述岗位职责（≥20字）" maxlength="500"></textarea>
              <div style="font-size:11px;color:#999;text-align:right">{{ createForm.description.length }}/500</div>
            </div>
            <div class="form-group">
              <label>岗位要求</label>
              <textarea v-model="createForm.requirement" rows="2" placeholder="任职要求（可选）" maxlength="300"></textarea>
              <div style="font-size:11px;color:#999;text-align:right">{{ createForm.requirement.length }}/300</div>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              <button class="btn btn-primary" type="submit" :disabled="createLoading">
                {{ createLoading ? '提交中...' : '提交申请' }}
              </button>
              <button class="btn" type="button" @click="showCreate = false">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- 2 岗位申请已提交 -->
    <div v-if="showSubmitted" class="modal-overlay" @click.self="showSubmitted = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>岗位申请已提交</span>
          <button class="modal-close" @click="showSubmitted = false">&times;</button>
        </div>
        <div class="modal-body" style="text-align:center;padding:24px 0">
          <div style="font-size:48px;margin-bottom:12px">✅</div>
          <div style="font-size:18px;font-weight:600;margin-bottom:4px">工单号：{{ submittedTicketNo }}</div>
          <div style="color:#8c8c8c;margin-bottom:16px">岗位申请已提交，等待 L6 审批</div>
          <div class="descriptions descriptions-sm" style="text-align:left;margin-bottom:16px">
            <div class="desc-item"><span class="desc-label">审批链</span><span class="desc-value">发起人 → HRBP确认 → L6终审</span></div>
            <div class="desc-item"><span class="desc-label">预计时效</span><span class="desc-value">1-3个工作日</span></div>
          </div>
          <button class="btn btn-primary" @click="showSubmitted = false">知道了</button>
        </div>
      </div>
    </div>

    <!-- 3 岗位详情 -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="modal-panel" style="width:640px">
        <div class="modal-header">
          <span>岗位详情</span>
          <button class="modal-close" @click="showDetail = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailRecord">
          <div class="descriptions">
            <div class="desc-item"><span class="desc-label">岗位码</span><span class="desc-value" style="font-weight:600;color:#1677ff">{{ detailRecord.positionCode }}</span></div>
            <div class="desc-item"><span class="desc-label">岗位名称</span><span class="desc-value">{{ detailRecord.name }}</span></div>
            <div class="desc-item"><span class="desc-label">序列</span><span class="desc-value"><span :class="'badge-' + seqBadge[detailRecord.seq]">{{ detailRecord.seq }}</span></span></div>
            <div class="desc-item"><span class="desc-label">层级</span><span class="desc-value">L{{ detailRecord.level }}</span></div>
            <div class="desc-item"><span class="desc-label">职能线</span><span class="desc-value"><span :class="'badge-' + funcLineBadge[detailRecord.funcLine]">{{ detailRecord.funcLine }}线</span></span></div>
            <div class="desc-item"><span class="desc-label">状态</span><span class="desc-value"><span :class="'badge-' + statusBadge[detailRecord.status]">{{ statusText[detailRecord.status] }}</span></span></div>
            <div class="desc-item"><span class="desc-label">编制上限</span><span class="desc-value">{{ detailRecord.headcount }} 人</span></div>
            <div class="desc-item"><span class="desc-label">在编人数</span><span class="desc-value">{{ detailRecord.filled }} 人</span></div>
            <div class="desc-item"><span class="desc-label">空缺人数</span><span class="desc-value">{{ detailRecord.headcount - detailRecord.filled }} 人</span></div>
            <div class="desc-item"><span class="desc-label">HC使用率</span><span class="desc-value">{{ detailRecord.headcount > 0 ? Math.round(detailRecord.filled / detailRecord.headcount * 100) : 0 }}%</span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">岗位描述</span><span class="desc-value">{{ detailRecord.description || '暂无描述' }}</span></div>
          </div>
          <div style="margin-top:12px">
            <div style="font-size:13px;color:#8c8c8c;margin-bottom:8px">任职人员</div>
            <div v-if="!detailRecord.employees?.length" style="text-align:center;padding:16px;color:#999">当前无在职人员</div>
            <div v-else>
              <div v-for="item in detailRecord.employees" :key="item.eid" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
                <span style="font-weight:500">{{ item.flowerName }}</span>
                <span style="color:#8c8c8c">{{ item.eid }}</span>
                <span class="badge-default" style="font-size:11px">{{ item.type }}</span>
              </div>
            </div>
          </div>
          <div v-if="detailRecord.status === 'FROZEN'" class="alert alert-warning" style="margin-top:12px">
            <strong>岗位已冻结</strong>
            <p>原因：{{ detailRecord.freezeReason || '系统自动冻结（补人流程中）' }}<br>解冻条件：补人流程完成或 L6 手动解冻</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 4 编辑岗位 -->
    <div v-if="showEdit" class="modal-overlay" @click.self="showEdit = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>编辑岗位</span>
          <button class="modal-close" @click="showEdit = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>岗位码</label>
            <span style="color:#8c8c8c">{{ editForm.positionCode }}</span>
            <span class="badge-default" style="margin-left:8px;font-size:11px">不可修改</span>
          </div>
          <div class="form-group">
            <label>岗位名称</label>
            <input v-model="editForm.name" />
          </div>
          <div class="form-group">
            <label>编制人数</label>
            <input type="number" v-model.number="editForm.headcount" :min="editForm.filled" />
            <div style="font-size:12px;color:#fa8c16;margin-top:4px">注：编制上限不得低于当前在编人数（{{ editForm.filled }}人）</div>
          </div>
          <div class="form-group">
            <label>岗位描述</label>
            <textarea v-model="editForm.description" rows="3"></textarea>
          </div>
          <div class="form-group">
            <label>岗位要求</label>
            <textarea v-model="editForm.requirement" rows="2"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showEdit = false">取消</button>
          <button class="btn btn-primary" @click="submitEdit">保存修改</button>
        </div>
      </div>
    </div>

    <!-- 5 撤销岗位 确认 -->
    <div v-if="showRevoke1" class="modal-overlay" @click.self="showRevoke1 = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>撤销岗位</span>
          <button class="modal-close" @click="showRevoke1 = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-error" style="margin-bottom:16px">
            <strong>此操作不可撤回</strong>
            <p>撤销后，岗位将永久停用，编制名额释放。如有在职人员需先完成离职手续。</p>
          </div>
          <div style="text-align:right;display:flex;gap:8px;justify-content:flex-end">
            <button class="btn" @click="showRevoke1 = false">取消</button>
            <button class="btn btn-red" @click="() => { showRevoke1 = false; showRevoke2 = true }">确认撤销</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 6 撤销岗位 填写理由 -->
    <div v-if="showRevoke2" class="modal-overlay" @click.self="showRevoke2 = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>填写撤销理由</span>
          <button class="modal-close" @click="showRevoke2 = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>撤销理由</label>
            <textarea v-model="revokeReason" rows="4" placeholder="请填写撤销原因（≥20字）" maxlength="200"></textarea>
            <div style="font-size:11px;color:#999;text-align:right">{{ revokeReason.length }}/200</div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showRevoke2 = false">取消</button>
          <button class="btn btn-primary" @click="submitRevoke">提交撤销</button>
        </div>
      </div>
    </div>

    <!-- 7 补人方式选择 -->
    <div v-if="showFillMethod" class="modal-overlay" @click.self="showFillMethod = false">
      <div class="modal-panel" style="width:440px">
        <div class="modal-header">
          <span>选择补人方式</span>
          <button class="modal-close" @click="showFillMethod = false">&times;</button>
        </div>
        <div class="modal-body" style="padding:8px 0">
          <div class="alert alert-info" style="margin-bottom:16px">
            <strong>空缺岗位：{{ fillTarget?.name }}（{{ fillTarget?.positionCode }}）</strong>
            <p>当前空缺 {{ fillTarget ? fillTarget.headcount - fillTarget.filled : 0 }} 人</p>
          </div>
          <div class="grid-2" style="gap:16px">
            <div class="card" style="text-align:center;cursor:pointer;padding:20px" @click="() => { showFillMethod = false; showHCRecruit = true }">
              <div style="font-size:24px;margin-bottom:8px">📋</div>
              <div style="font-weight:600;margin-bottom:4px">HC 外部招聘</div>
              <div style="font-size:12px;color:#8c8c8c">发起招聘申请，通过外部渠道补入</div>
            </div>
            <div class="card" style="text-align:center;cursor:pointer;padding:20px" @click="() => { showFillMethod = false; showInternalTransfer = true }">
              <div style="font-size:24px;margin-bottom:8px">🔄</div>
              <div style="font-weight:600;margin-bottom:4px">内部调岗</div>
              <div style="font-size:12px;color:#8c8c8c">从现有人员中调配到该岗位</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 8 发起HC招聘申请 -->
    <div v-if="showHCRecruit" class="modal-overlay" @click.self="showHCRecruit = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>发起 HC 招聘申请</span>
          <button class="modal-close" @click="showHCRecruit = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>目标岗位</label>
            <span style="color:#8c8c8c">{{ fillTarget?.name }}（{{ fillTarget?.positionCode }}）</span>
          </div>
          <div class="form-group">
            <label>招聘人数</label>
            <input type="number" v-model.number="hcRecruitForm.count" min="1" max="10" />
          </div>
          <div class="form-group">
            <label>期望入职时间</label>
            <input type="date" v-model="hcRecruitForm.expectDate" />
          </div>
          <div class="form-group">
            <label>岗位要求</label>
            <textarea v-model="hcRecruitForm.requirement" rows="3" placeholder="学历、经验、技能要求" maxlength="500"></textarea>
            <div style="font-size:11px;color:#999;text-align:right">{{ hcRecruitForm.requirement.length }}/500</div>
          </div>
          <div class="form-group">
            <label>招聘渠道</label>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <label class="checkbox-label"><input type="checkbox" value="INTERNAL" v-model="hcRecruitForm.channels" /> 内推</label>
              <label class="checkbox-label"><input type="checkbox" value="BOSS" v-model="hcRecruitForm.channels" /> BOSS直聘</label>
              <label class="checkbox-label"><input type="checkbox" value="LIEPIN" v-model="hcRecruitForm.channels" /> 猎聘</label>
              <label class="checkbox-label"><input type="checkbox" value="HEADHUNTER" v-model="hcRecruitForm.channels" /> 猎头</label>
            </div>
          </div>
          <div class="form-group">
            <label>申请理由</label>
            <textarea v-model="hcRecruitForm.reason" rows="2" placeholder="说明补员原因（≥30字）" maxlength="300"></textarea>
            <div style="font-size:11px;color:#999;text-align:right">{{ hcRecruitForm.reason.length }}/300</div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showHCRecruit = false">取消</button>
          <button class="btn btn-primary" @click="submitHCRecruit">提交申请</button>
        </div>
      </div>
    </div>

    <!-- 9 发起内部调岗 -->
    <div v-if="showInternalTransfer" class="modal-overlay" @click.self="showInternalTransfer = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>发起内部调岗</span>
          <button class="modal-close" @click="showInternalTransfer = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>目标岗位</label>
            <span style="color:#8c8c8c">{{ fillTarget?.name }}（{{ fillTarget?.positionCode }}）</span>
          </div>
          <div class="form-group">
            <label>调岗员工</label>
            <select v-model="transferForm.employeeId">
              <option :value="undefined">请选择调入员工</option>
              <option v-for="e in transferCandidates" :key="e.eid" :value="e.eid">
                {{ e.flowerName }}（{{ e.eid }}）现岗：{{ e.currentPosition }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>生效日期</label>
            <input type="date" v-model="transferForm.effectDate" />
          </div>
          <div class="form-group">
            <label>调岗原因</label>
            <textarea v-model="transferForm.reason" rows="3" placeholder="说明调岗原因（≥30字）" maxlength="300"></textarea>
            <div style="font-size:11px;color:#999;text-align:right">{{ transferForm.reason.length }}/300</div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showInternalTransfer = false">取消</button>
          <button class="btn btn-primary" @click="submitInternalTransfer">提交申请</button>
        </div>
      </div>
    </div>

    <!-- 10 调整预算 -->
    <div v-if="showBudget" class="modal-overlay" @click.self="showBudget = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>调整 HC 预算</span>
          <button class="modal-close" @click="showBudget = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>目标岗位</label>
            <span style="color:#8c8c8c">{{ budgetTarget?.name }}（{{ budgetTarget?.positionCode }}）</span>
          </div>
          <div class="form-group">
            <label>当前 HC 上限</label>
            <span style="color:#8c8c8c;background:#1f1f1f;padding:4px 8px;border-radius:4px">{{ budgetTarget?.headcount }} 人</span>
            <span class="badge-default" style="margin-left:8px;font-size:11px">只读</span>
          </div>
          <div class="form-group">
            <label>申请新 HC 上限</label>
            <input type="number" v-model.number="budgetForm.newHeadcount" :min="budgetTarget?.filled || 1" />
          </div>
          <div class="form-group">
            <label>调整类型</label>
            <span :class="budgetDelta > 0 ? 'badge-green' : budgetDelta < 0 ? 'badge-red' : 'badge-default'">
              {{ budgetDelta > 0 ? `扩编 +${budgetDelta}` : budgetDelta < 0 ? `缩编 ${budgetDelta}` : '无变化' }}
            </span>
          </div>
          <div class="form-group">
            <label>调整理由</label>
            <textarea v-model="budgetForm.reason" rows="3" placeholder="请填写调整理由（≥30字）" maxlength="300"></textarea>
            <div style="font-size:11px;color:#999;text-align:right">{{ budgetForm.reason.length }}/300</div>
          </div>
          <div class="form-group">
            <label>生效期</label>
            <input type="date" v-model="budgetForm.effectDate" placeholder="可选" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showBudget = false">取消</button>
          <button class="btn btn-primary" @click="submitBudget">提交预算调整</button>
        </div>
      </div>
    </div>

    <!-- 11 查看趋势 -->
    <div v-if="showTrend" class="modal-overlay" @click.self="showTrend = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>岗位趋势 · {{ trendTarget?.name }}</span>
          <button class="modal-close" @click="showTrend = false">&times;</button>
        </div>
        <div class="modal-body" v-if="trendTarget">
          <div style="margin-bottom:16px">
            <div style="font-size:13px;color:#8c8c8c;margin-bottom:8px">近30天循环分布</div>
            <div v-for="t in trendData" :key="t.label" style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <span :style="{ width:'8px', height:'8px', borderRadius:'50%', background:t.color, display:'inline-block' }"></span>
              <span style="min-width:60px;font-size:13px">{{ t.label }}</span>
              <div class="progress-bar" style="flex:1">
                <div class="progress-fill" :style="{ width: t.pct + '%', background: t.color }"></div>
              </div>
              <span :style="{ color: t.color, minWidth:'50px', fontSize:'12px' }">{{ t.pct }}%</span>
              <span style="font-size:12px;color:#8c8c8c">{{ t.count }}人</span>
            </div>
          </div>
          <div style="border-top:1px solid var(--border);margin:12px 0"></div>
          <div class="descriptions descriptions-sm">
            <div class="desc-item"><span class="desc-label">当前循环</span><span class="desc-value">1/2 · 状态正常</span></div>
            <div class="desc-item"><span class="desc-label">谏删率</span><span class="desc-value">0</span></div>
            <div class="desc-item"><span class="desc-label">同比岗位率</span><span class="desc-value">+0.1%</span></div>
          </div>
          <div class="alert alert-success" style="margin-top:12px">未触达上限，可正常发起新派驻</div>
          <div style="text-align:right;margin-top:16px">
            <button class="btn btn-primary" @click="showTrend = false">知道了</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const tableLoading = ref(false)
const searchText = ref('')
const seqFilter = ref<string | undefined>()
const statusFilter = ref<string | undefined>()
const levelFilter = ref<number | undefined>()

const showCreate = ref(false)
const showSubmitted = ref(false)
const showDetail = ref(false)
const showEdit = ref(false)
const showRevoke1 = ref(false)
const showRevoke2 = ref(false)
const showFillMethod = ref(false)
const showHCRecruit = ref(false)
const showInternalTransfer = ref(false)
const showBudget = ref(false)
const showTrend = ref(false)
const createLoading = ref(false)

const submittedTicketNo = ref('')
const detailRecord = ref<any>(null)
const fillTarget = ref<any>(null)
const budgetTarget = ref<any>(null)
const trendTarget = ref<any>(null)
const revokeTarget = ref<any>(null)
const revokeReason = ref('')

const seqBadge: Record<string, string> = { Y: 'orange', Z: 'blue', J: 'orange' }
const funcLineBadge: Record<string, string> = { A: 'orange', B: 'red', C: 'green' }
const statusBadge: Record<string, string> = {
  NORMAL: 'green', VACANT: 'orange', FILLING: 'blue', FROZEN: 'default', REVOKED: 'red'
}
const statusText: Record<string, string> = {
  NORMAL: '正常', VACANT: '空缺', FILLING: '补人中', FROZEN: '冻结', REVOKED: '已撤销'
}

const createForm = reactive({
  seq: undefined as string | undefined,
  level: undefined as number | undefined,
  funcLine: 'A',
  name: '',
  parentNode: undefined as string | undefined,
  headcount: 1,
  description: '',
  requirement: '',
})

const editForm = reactive({ positionCode: '', name: '', headcount: 1, filled: 0, description: '', requirement: '' })
const budgetForm = reactive({ newHeadcount: 1, reason: '', effectDate: undefined as any })
const hcRecruitForm = reactive({ count: 1, expectDate: undefined as any, requirement: '', channels: [] as string[], reason: '' })
const transferForm = reactive({ employeeId: undefined as string | undefined, effectDate: undefined as any, reason: '' })

const budgetDelta = computed(() => (budgetForm.newHeadcount || 0) - (budgetTarget.value?.headcount || 0))

const parentNodes = [
  { code: 'Y-L5A1', name: '中心总裁/CEO' },
  { code: 'Y-L4A1', name: '直属业务GM' },
  { code: 'Y-L5C1', name: '行政总监' },
  { code: 'Z-L5A1', name: '大综合部总裁' },
  { code: 'Z-L4A3', name: '财务经理' },
  { code: 'J-L5A1', name: 'CEO' },
  { code: 'J-L4A1', name: '下级公司GM' },
]

const transferCandidates = [
  { eid: 'EID-001', flowerName: '张三', currentPosition: 'Y-L3A1 部门主管' },
  { eid: 'EID-002', flowerName: '李四', currentPosition: 'Y-L2A1 组长' },
  { eid: 'EID-003', flowerName: '王五', currentPosition: 'Z-L3A1 数统组长' },
]

const trendData = [
  { label: '0次（正常）', color: '#52c41a', pct: 94, count: 352 },
  { label: '1次（低循环）', color: '#1677ff', pct: 5, count: 17 },
  { label: '2次（中循环）', color: '#fa8c16', pct: 1, count: 4 },
  { label: '≥3次（高风险）', color: '#ff4d4f', pct: 0.3, count: 1 },
]

const positionList = ref<any[]>([])

const filteredList = computed(() => positionList.value.filter(p => {
  if (searchText.value && !p.name.includes(searchText.value) && !p.positionCode.includes(searchText.value)) return false
  if (seqFilter.value && p.seq !== seqFilter.value) return false
  if (statusFilter.value && p.status !== statusFilter.value) return false
  if (levelFilter.value && p.level !== levelFilter.value) return false
  return true
}))

const statCards = computed(() => {
  const total = positionList.value.length
  const filled = positionList.value.reduce((s, p) => s + (p.filled || 0), 0)
  const vacant = positionList.value.filter(p => p.status === 'VACANT').length
  const frozen = positionList.value.filter(p => p.status === 'FROZEN').length
  return [
    { label: '总岗位数', value: total, color: '#1677ff', desc: '全序列在册岗位' },
    { label: '在编人数', value: filled, color: '#52c41a', desc: '当前在岗总人数' },
    { label: '空缺岗位', value: vacant, color: '#fa8c16', desc: '待补充岗位数' },
    { label: '冻结岗位', value: frozen, color: '#8c8c8c', desc: '补人中/暂停岗位' },
  ]
})

function viewDetail(record: any) { detailRecord.value = record; showDetail.value = true }
function openCreate() {
  Object.assign(createForm, { seq: undefined, level: undefined, funcLine: 'A', name: '', parentNode: undefined, headcount: 1, description: '', requirement: '' })
  showCreate.value = true
}
function openEdit(record: any) {
  Object.assign(editForm, { positionCode: record.positionCode, name: record.name, headcount: record.headcount, filled: record.filled, description: record.description || '', requirement: record.requirement || '' })
  showEdit.value = true
}
function openFill(record: any) { fillTarget.value = record; showFillMethod.value = true }
function openBudget(record: any) { budgetTarget.value = record; budgetForm.newHeadcount = record.headcount; budgetForm.reason = ''; budgetForm.effectDate = undefined; showBudget.value = true }
function openTrend(record: any) { trendTarget.value = record; showTrend.value = true }
function confirmRevoke(record: any) {
  if (!confirm('确认撤销该岗位？')) return
  revokeTarget.value = record; revokeReason.value = ''; showRevoke1.value = true
}

async function submitCreate() {
  if (!createForm.seq || !createForm.level || !createForm.name || !createForm.description) {
    toast.warning('请填写必填项'); return
  }
  if (createForm.description.length < 20) { toast.warning('描述不少于20字'); return }
  createLoading.value = true
  try {
    await http.post('/position/apply', { ...createForm })
    submittedTicketNo.value = `POS-${Date.now().toString().slice(-8)}`
    showCreate.value = false
    showSubmitted.value = true
    fetchPositions()
  } catch {
    toast.error('提交失败，请重试')
  } finally { createLoading.value = false }
}

function submitEdit() {
  const target = positionList.value.find(p => p.positionCode === editForm.positionCode)
  if (target) Object.assign(target, { name: editForm.name, headcount: editForm.headcount, description: editForm.description })
  toast.success('岗位已更新')
  showEdit.value = false
}

async function submitRevoke() {
  if (!revokeReason.value || revokeReason.value.length < 20) { toast.warning('撤销理由不少于20字'); return }
  try {
    await http.post(`/position/${revokeTarget.value?.id}/revoke`, { reason: revokeReason.value })
    const target = positionList.value.find(p => p.id === revokeTarget.value?.id)
    if (target) target.status = 'REVOKED'
    toast.success('岗位撤销申请已提交')
  } catch { toast.error('撤销失败，请重试') }
  showRevoke2.value = false
}

async function submitHCRecruit() {
  try {
    await http.post('/position/hc-recruit', { positionId: fillTarget.value?.id, ...hcRecruitForm })
    const target = positionList.value.find(p => p.id === fillTarget.value?.id)
    if (target) target.status = 'FILLING'
    toast.success('HC招聘申请已提交')
  } catch { toast.error('提交失败，请重试') }
  showHCRecruit.value = false
}

async function submitInternalTransfer() {
  try {
    await http.post('/position/internal-transfer', { positionId: fillTarget.value?.id, ...transferForm })
    const target = positionList.value.find(p => p.id === fillTarget.value?.id)
    if (target) target.status = 'FILLING'
    toast.success('内部调岗申请已提交')
  } catch { toast.error('提交失败，请重试') }
  showInternalTransfer.value = false
}

async function submitBudget() {
  if (!budgetForm.reason || budgetForm.reason.length < 30) { toast.warning('调整理由不少于30字'); return }
  try {
    await http.post('/position/budget-adjust', { positionId: budgetTarget.value?.id, ...budgetForm })
    toast.success('预算调整申请已提交')
  } catch { toast.error('提交失败，请重试') }
  showBudget.value = false
}

async function fetchPositions() {
  tableLoading.value = true
  try {
    const res = await http.get<any>('/position', { page: 1, size: 100 })
    if (res?.records?.length) {
      positionList.value = res.records
      return
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchPositions)
</script>

<style scoped>
.page-container { padding: 0; }
.radio-label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
.checkbox-label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
</style>
