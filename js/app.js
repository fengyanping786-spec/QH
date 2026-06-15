(function() {
  let currentPage = 'dashboard';
  const currentPrices = {};

  // ============ 初始化 ============
  async function init() {
    console.log('=== 初始化开始 ===');
    const navItems = document.querySelectorAll('.nav-item');
    console.log('找到导航项数量:', navItems.length);
    
    navItems.forEach((item, index) => {
      console.log(`导航项 ${index}:`, item.dataset.page, item.textContent);
      item.addEventListener('click', function() {
        console.log('点击导航:', this.dataset.page);
        navigateTo(this.dataset.page);
      });
    });

    await navigateTo('dashboard');
    console.log('=== 初始化完成 ===');
  }

  // ============ 导航 ============
  async function navigateTo(page) {
    currentPage = page;
    
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    const titles = {
      dashboard: '仪表盘',
      variety: '品种管理',
      buy: '买入记录',
      sell: '卖出记录',
      position: '持仓查询',
      profit: '盈亏统计',
      query: '交易查询'
    };
    document.getElementById('page-title').textContent = titles[page] || '仪表盘';

    await loadPage(page);
  }
  window.navigateToPage = navigateTo;
  window.handleNavClick = navigateTo;

  // ============ 页面加载 ============
  async function loadPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`${page}-page`);
    if (pageEl) pageEl.classList.add('active');

    await renderCurrentPage();
  }

  // ============ 渲染当前页面 ============
  async function renderCurrentPage() {
    switch(currentPage) {
      case 'dashboard':
        await renderDashboard();
        break;
      case 'variety':
        await renderVariety();
        break;
      case 'buy':
        await renderBuyTrades();
        break;
      case 'sell':
        await renderSellTrades();
        break;
      case 'position':
        await renderPositions();
        break;
      case 'profit':
        await renderProfit();
        break;
      case 'query':
        await renderQuery();
        break;
    }
  }
  window.renderCurrentPage = renderCurrentPage;

  // ============ 仪表盘 ============
  async function renderDashboard() {
    const positions = await DataManager.getPositions();
    const profitStats = await DataManager.getProfitStats();
    const trades = await DataManager.getAllTrades();
    
    const buyTrades = trades.filter(t => t.direction === 'buy');
    const sellTrades = trades.filter(t => t.direction === 'sell');
    const totalBuy = buyTrades.reduce((sum, t) => sum + (t.price * t.quantity), 0);
    const totalSell = sellTrades.reduce((sum, t) => sum + (t.price * t.quantity), 0);
    const totalFee = trades.reduce((sum, t) => sum + (t.fee || 0), 0);
    const totalPositions = positions.length;
    const totalMargin = positions.reduce((sum, p) => sum + (p.marginPerLot * p.quantity), 0);
    const totalProfit = profitStats.total;

    document.getElementById('total-buy').textContent = '¥' + totalBuy.toFixed(2);
    document.getElementById('total-sell').textContent = '¥' + totalSell.toFixed(2);
    document.getElementById('total-fee').textContent = '¥' + totalFee.toFixed(2);
    document.getElementById('realized-profit').textContent = '¥' + profitStats.profit.toFixed(2);
    document.getElementById('total-profit').textContent = (totalProfit >= 0 ? '+' : '') + '¥' + totalProfit.toFixed(2);

    let positionHtml = '';
    if (positions.length === 0) {
      positionHtml = `
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <div class="empty-state-title">暂无持仓</div>
          <div class="empty-state-desc">开始记录交易来跟踪您的持仓</div>
        </div>
      `;
    } else {
      positionHtml = `
        <table class="table">
          <thead>
            <tr>
              <th>品种</th>
              <th>方向</th>
              <th>持仓手数</th>
              <th>开仓均价</th>
              <th>占用保证金</th>
            </tr>
          </thead>
          <tbody>
      `;
      positions.forEach(pos => {
        positionHtml += `
          <tr>
            <td>${pos.varietyName || '-'}</td>
            <td><span class="direction ${pos.direction}">${pos.direction === 'buy' ? '多头' : '空头'}</span></td>
            <td>${pos.quantity}</td>
            <td>¥${pos.openPrice.toFixed(2)}</td>
            <td>¥${(pos.marginPerLot * pos.quantity).toFixed(2)}</td>
          </tr>
        `;
      });
      positionHtml += `
          </tbody>
        </table>
      `;
    }
    
    document.getElementById('position-overview').innerHTML = positionHtml;
    
    const profitData = await DataManager.getDailyProfitData();
    if (typeof ChartRenderer !== 'undefined') {
      ChartRenderer.renderProfitChart('profitChart', profitData);
    }
  }

  // ============ 品种管理 ============
  async function renderVariety() {
    const varieties = await DataManager.getAllVarieties();
    
    let html = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>合约代码</th>
              <th>品种名称</th>
              <th>交易单位</th>
              <th>报价精度</th>
              <th>单位价值</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (varieties.length === 0) {
      html += `
        <tr>
          <td colspan="7" class="empty-row">
            <div class="empty-state">
              <div class="empty-state-icon">📦</div>
              <div class="empty-state-title">暂无品种</div>
              <div class="empty-state-desc">点击上方按钮添加第一个品种</div>
            </div>
          </td>
        </tr>
      `;
    } else {
      varieties.forEach(v => {
        html += `
          <tr>
            <td>${v.code}</td>
            <td>${v.name}</td>
            <td>${v.unit || '-'}</td>
            <td>${v.pricePrecision || '-'}</td>
            <td>${v.unitValue || '-'}</td>
            <td>${v.status === 'active' ? '<span class="status active">启用</span>' : '<span class="status inactive">停用</span>'}</td>
            <td>
              <button class="btn btn-sm btn-danger" onclick="deleteVariety(${v.id})">删除</button>
            </td>
          </tr>
        `;
      });
    }

    html += `
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('variety-list').innerHTML = html;
  }

  // ============ 买入记录 ============
  async function renderBuyTrades() {
    const trades = (await DataManager.getAllTrades()).filter(t => t.direction === 'buy');
    
    let html = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>交易日期</th>
              <th>品种编号</th>
              <th>品种名称</th>
              <th>买卖方向</th>
              <th>开仓单价</th>
              <th>开仓手数</th>
              <th>每手保证金</th>
              <th>交易策略</th>
              <th>开仓理由</th>
              <th>平仓条件</th>
              <th>亏损应对策略</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (trades.length === 0) {
      html += `
        <tr>
          <td colspan="12" class="empty-row">
            <div class="empty-state">
              <div class="empty-state-icon">📝</div>
              <div class="empty-state-title">暂无买入记录</div>
              <div class="empty-state-desc">点击上方按钮记录您的第一笔买入</div>
            </div>
          </td>
        </tr>
      `;
    } else {
      trades.forEach(t => {
        html += `
          <tr>
            <td>${t.tradeDate || '-'}</td>
            <td>${t.varietyCode || '-'}</td>
            <td>${t.varietyName || '-'}</td>
            <td><span class="direction buy">买入</span></td>
            <td>¥${t.price.toFixed(2)}</td>
            <td>${t.quantity}</td>
            <td>¥${(t.marginPerLot || 0).toFixed(2)}</td>
            <td>${t.strategy || '-'}</td>
            <td>${t.reason || '-'}</td>
            <td>${t.closeCondition || '-'}</td>
            <td>${t.lossStrategy || '-'}</td>
            <td>
              <button class="btn btn-sm btn-danger" onclick="deleteTrade(${t.id})">删除</button>
            </td>
          </tr>
        `;
      });
    }

    html += `
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('buy-list').innerHTML = html;
  }

  // ============ 卖出记录 ============
  async function renderSellTrades() {
    const trades = (await DataManager.getAllTrades()).filter(t => t.direction === 'sell');
    
    let html = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>交易日期</th>
              <th>品种编号</th>
              <th>品种名称</th>
              <th>买卖方向</th>
              <th>平仓单价</th>
              <th>平仓手数</th>
              <th>交易策略</th>
              <th>平仓理由</th>
              <th>亏损应对策略</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (trades.length === 0) {
      html += `
        <tr>
          <td colspan="10" class="empty-row">
            <div class="empty-state">
              <div class="empty-state-icon">📝</div>
              <div class="empty-state-title">暂无卖出记录</div>
              <div class="empty-state-desc">点击上方按钮记录您的第一笔卖出</div>
            </div>
          </td>
        </tr>
      `;
    } else {
      trades.forEach(t => {
        html += `
          <tr>
            <td>${t.tradeDate || '-'}</td>
            <td>${t.varietyCode || '-'}</td>
            <td>${t.varietyName || '-'}</td>
            <td><span class="direction sell">${t.offset === 'close' ? '平仓' : '卖出'}</span></td>
            <td>¥${t.price.toFixed(2)}</td>
            <td>${t.quantity}</td>
            <td>${t.strategy || '-'}</td>
            <td>${t.reason || '-'}</td>
            <td>${t.lossStrategy || '-'}</td>
            <td>
              <button class="btn btn-sm btn-danger" onclick="deleteTrade(${t.id})">删除</button>
            </td>
          </tr>
        `;
      });
    }

    html += `
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('sell-list').innerHTML = html;
  }

  // ============ 持仓查询 ============
  async function renderPositions() {
    const positions = await DataManager.getPositions();
    
    let html = '';

    if (positions.length === 0) {
      html = `
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <div class="empty-state-title">暂无持仓</div>
          <div class="empty-state-desc">买入开仓后将在这里显示您的持仓</div>
        </div>
      `;
    } else {
      positions.forEach(pos => {
        const variety = await DataManager.getVarietyById(pos.varietyId);
        const code = pos.varietyCode || variety?.code || '-';
        const name = pos.varietyName || variety?.name || '-';
        const margin = (pos.marginPerLot || 0) * pos.quantity;
        
        html += `
          <div class="position-card">
            <div class="position-header">
              <div class="position-info">
                <span class="position-variety">${name}</span>
                <span class="position-code">(${code})</span>
              </div>
              <span class="position-direction ${pos.direction}">${pos.direction === 'buy' ? '多头' : '空头'}</span>
            </div>
            <div class="position-details">
              <div class="position-detail">
                <span class="position-detail-label">持仓手数</span>
                <span class="position-detail-value">${pos.quantity} 手</span>
              </div>
              <div class="position-detail">
                <span class="position-detail-label">开仓均价</span>
                <span class="position-detail-value">¥${pos.openPrice.toFixed(2)}</span>
              </div>
              <div class="position-detail">
                <span class="position-detail-label">占用保证金</span>
                <span class="position-detail-value">¥${margin.toFixed(2)}</span>
              </div>
              <div class="position-detail" style="grid-column: 1 / -1;">
                <span class="position-detail-label">交易策略</span>
                <span class="position-detail-value">${pos.strategy || '-'}</span>
              </div>
              <div class="position-detail" style="grid-column: 1 / -1;">
                <span class="position-detail-label">开仓理由</span>
                <span class="position-detail-value">${pos.reason || '-'}</span>
              </div>
              <div class="position-detail" style="grid-column: 1 / -1;">
                <span class="position-detail-label">平仓条件</span>
                <span class="position-detail-value">${pos.closeCondition || '-'}</span>
              </div>
              <div class="position-detail" style="grid-column: 1 / -1;">
                <span class="position-detail-label">亏损应对策略</span>
                <span class="position-detail-value">${pos.lossStrategy || '-'}</span>
              </div>
            </div>
          </div>
        `;
      });
    }

    document.getElementById('position-list').innerHTML = html;
  }

  // ============ 盈亏统计 ============
  async function renderProfit() {
    const stats = await DataManager.getProfitStats();
    const reasonStats = await DataManager.getReasonStats();
    
    let html = `
      <div class="stats-grid">
        <div class="stat-card ${stats.total >= 0 ? 'profit' : 'loss'}">
          <div class="stat-icon">📈</div>
          <div class="stat-info">
            <div class="stat-value">${stats.total >= 0 ? '+' : ''}¥${stats.total.toFixed(2)}</div>
            <div class="stat-label">总盈亏</div>
          </div>
        </div>
        <div class="stat-card profit">
          <div class="stat-icon">🟢</div>
          <div class="stat-info">
            <div class="stat-value">+¥${stats.profit.toFixed(2)}</div>
            <div class="stat-label">盈利总额</div>
          </div>
        </div>
        <div class="stat-card loss">
          <div class="stat-icon">🔴</div>
          <div class="stat-info">
            <div class="stat-value">-¥${Math.abs(stats.loss).toFixed(2)}</div>
            <div class="stat-label">亏损总额</div>
          </div>
        </div>
      </div>
      <div class="chart-section">
        <h3>盈亏分布图</h3>
        <canvas id="distribution-chart"></canvas>
      </div>
      <div class="chart-section">
        <h3>月度盈亏统计</h3>
        <canvas id="monthly-chart"></canvas>
      </div>
    `;

    document.getElementById('profit-content').innerHTML = html;
    
    if (typeof ChartRenderer !== 'undefined') {
      ChartRenderer.renderDistributionChart('distribution-chart', reasonStats);
      ChartRenderer.renderMonthlyChart('monthly-chart', await DataManager.getMonthlyProfitData());
    }
  }

  // ============ 交易查询 ============
  async function renderQuery() {
    const variety = document.getElementById('query-variety')?.value || '';
    const direction = document.getElementById('query-direction')?.value || '';
    const offset = document.getElementById('query-offset')?.value || '';
    const startDate = document.getElementById('query-start-date')?.value || '';
    const endDate = document.getElementById('query-end-date')?.value || '';

    let trades = await DataManager.getAllTrades();

    if (variety) trades = trades.filter(t => t.varietyId === parseInt(variety));
    if (direction) trades = trades.filter(t => t.direction === direction);
    if (offset) trades = trades.filter(t => t.offset === offset);
    if (startDate) trades = trades.filter(t => t.tradeDate >= startDate);
    if (endDate) trades = trades.filter(t => t.tradeDate <= endDate);

    let html = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>交易日期</th>
              <th>品种</th>
              <th>合约</th>
              <th>方向</th>
              <th>开平</th>
              <th>价格</th>
              <th>数量</th>
              <th>手续费</th>
              <th>理由</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (trades.length === 0) {
      html += `
        <tr>
          <td colspan="10" class="empty-row">
            <div class="empty-state">
              <div class="empty-state-icon">🔍</div>
              <div class="empty-state-title">暂无匹配记录</div>
              <div class="empty-state-desc">调整筛选条件后重新查询</div>
            </div>
          </td>
        </tr>
      `;
    } else {
      trades.forEach(t => {
        html += `
          <tr>
            <td>${t.tradeDate || '-'}</td>
            <td>${t.varietyName || '-'}</td>
            <td>${t.varietyCode || '-'}</td>
            <td><span class="direction ${t.direction}">${t.direction === 'buy' ? '买入' : '卖出'}</span></td>
            <td><span class="offset">${t.offset === 'open' ? '开' : '平'}</span></td>
            <td>¥${t.price.toFixed(2)}</td>
            <td>${t.quantity}</td>
            <td>¥${(t.fee || 0).toFixed(2)}</td>
            <td>${t.reason || '-'}</td>
            <td>
              <button class="btn btn-sm btn-danger" onclick="deleteTrade(${t.id})">删除</button>
            </td>
          </tr>
        `;
      });
    }

    html += `
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('query-result').innerHTML = html;
  }

  // ============ 模态框 ============
  function openModal(title, content) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = content;
    document.getElementById('modal-overlay').style.display = 'flex';
  }

  function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
  }
  window.closeModal = closeModal;

  // ============ 品种模态框 ============
  window.openVarietyModal = function(id) {
    (async function() {
      const variety = id ? await DataManager.getVarietyById(id) : null;
      
      const content = `
        <form id="variety-form">
          <input type="hidden" id="variety-id" value="${id || ''}">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label required">合约代码</label>
              <input type="text" class="form-input" id="variety-code" value="${variety?.code || ''}" 
                pattern="[A-Za-z0-9]+" maxlength="16" title="仅支持英文字母与数字组合，最多16个字符" required>
              <span class="form-hint">如：CU、CU2501、AU2412</span>
            </div>
            <div class="form-group">
              <label class="form-label required">品种名称</label>
              <input type="text" class="form-input" id="variety-name" value="${variety?.name || ''}" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">交易单位</label>
              <input type="text" class="form-input" id="variety-unit" value="${variety?.unit || ''}" placeholder="如：5吨/手">
            </div>
            <div class="form-group">
              <label class="form-label">报价精度</label>
              <input type="number" class="form-input" id="variety-precision" value="${variety?.pricePrecision || ''}" min="0">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">单位价值</label>
            <input type="number" class="form-input" id="variety-unit-value" value="${variety?.unitValue || '1'}" min="0.01" step="0.01">
            <span class="form-hint">每手合约的价值乘数，用于计算盈亏</span>
          </div>
          <div class="form-group">
            <label class="form-label">状态</label>
            <select class="form-select" id="variety-status">
              <option value="active" ${variety?.status !== 'inactive' ? 'selected' : ''}>启用</option>
              <option value="inactive" ${variety?.status === 'inactive' ? 'selected' : ''}>停用</option>
            </select>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
            <button type="submit" class="btn btn-primary">${id ? '更新' : '保存'}</button>
          </div>
        </form>
      `;

      openModal(id ? '修改品种' : '添加品种', content);

      document.getElementById('variety-code').addEventListener('input', function() {
        this.value = this.value.replace(/[^A-Za-z0-9]/g, '');
      });

      document.getElementById('variety-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const code = document.getElementById('variety-code').value;
        if (!/^[A-Za-z0-9]+$/.test(code)) {
          alert('合约代码仅允许英文字母与数字组合');
          return;
        }

        const data = {
          code: document.getElementById('variety-code').value,
          name: document.getElementById('variety-name').value,
          unit: document.getElementById('variety-unit').value,
          pricePrecision: parseFloat(document.getElementById('variety-precision').value) || 0,
          unitValue: parseFloat(document.getElementById('variety-unit-value').value) || 1,
          status: document.getElementById('variety-status').value
        };

        if (id) {
          await DataManager.updateVariety(id, data);
        } else {
          await DataManager.addVariety(data);
        }

        closeModal();
        await renderCurrentPage();
      });
    })();
  };

  // ============ 交易模态框 ============
  window.openTradeModal = function(direction, offsetType = 'open') {
    (async function() {
      const varieties = await DataManager.getActiveVarieties();
      const titleSuffix = offsetType === 'close' ? '平仓' : '开仓';
      const title = direction === 'buy' ? `买入${titleSuffix}` : `卖出${titleSuffix}`;

      const getAvailableVarieties = async () => {
        if (offsetType !== 'close') return varieties;
        const positions = await DataManager.getPositions();
        const positionVarietyIds = new Set(positions.filter(p => p.direction === 'buy').map(p => p.varietyId));
        return varieties.filter(v => positionVarietyIds.has(v.id));
      };

      const availableVarieties = await getAvailableVarieties();
      const varietyOptions = availableVarieties.map(v =>
        `<option value="${v.id}" data-code="${v.code}" data-name="${v.name}">${v.name} (${v.code})</option>`
      ).join('');

      const strategyOptions = [
        '未指定',
        '趋势跟踪系统',
        '均值回归系统',
        '套利交易系统',
        '波段交易系统',
        '日内突破系统',
        '网格交易系统',
        '人工判断'
      ].map(s => `<option value="${s}">${s}</option>`).join('');

      if (offsetType === 'close') {
        const content = `
          <form id="trade-form">
            <input type="hidden" id="trade-direction" value="${direction}">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label required">选择品种</label>
                <select class="form-select" id="trade-variety" required>
                  <option value="">请选择持仓品种</option>
                  ${varietyOptions}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label required">买卖方向</label>
                <select class="form-select" id="trade-direction-select" required disabled>
                  <option value="sell" selected>平仓</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label required">品种编号</label>
                <input type="text" class="form-input" id="trade-variety-code" placeholder="选择品种后自动填充" readonly>
              </div>
              <div class="form-group">
                <label class="form-label required">品种名称</label>
                <input type="text" class="form-input" id="trade-variety-name" placeholder="选择品种后自动填充" readonly>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label required">平仓日期</label>
              <div style="display: flex; gap: 8px; align-items: stretch;">
                <input type="date" class="form-input" id="trade-date" value="${new Date().toISOString().split('T')[0]}" required style="flex: 1;">
                <button type="button" class="btn btn-secondary btn-icon" id="trade-date-btn" title="打开日历表">📅</button>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label required">开仓单价</label>
                <input type="number" class="form-input" id="trade-open-price" step="0.01" placeholder="选择品种后自动填充" readonly>
              </div>
              <div class="form-group">
                <label class="form-label required">平仓单价</label>
                <input type="number" class="form-input" id="trade-price" step="0.01" placeholder="请输入平仓单价" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label required">可平仓手数</label>
                <input type="number" class="form-input" id="trade-max-quantity" min="1" placeholder="选择品种后自动填充" readonly>
              </div>
              <div class="form-group">
                <label class="form-label required">平仓手数</label>
                <input type="number" class="form-input" id="trade-quantity" min="1" placeholder="请输入平仓手数" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">平仓盈亏</label>
              <input type="text" class="form-input" id="trade-profit" placeholder="选择品种并输入平仓价后自动计算" readonly>
            </div>
            <div class="form-group">
              <label class="form-label required">采用的交易策略（系统）</label>
              <select class="form-select" id="trade-strategy" required>
                <option value="">请选择交易策略</option>
                ${strategyOptions}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label required">平仓理由</label>
              <textarea class="form-textarea" id="trade-reason" rows="3" placeholder="请描述本次平仓的依据、信号或研判逻辑" required></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">如果平仓亏损的应对策略</label>
              <textarea class="form-textarea" id="trade-loss-strategy" rows="3" placeholder="例如：止损后暂停交易、等待回踩确认、或减仓观望等策略"></textarea>
            </div>
            <div class="modal-footer" style="padding: 0; border: none; margin-top: 20px;">
              <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
              <button type="submit" class="btn btn-primary">保存</button>
            </div>
          </form>
        `;

        openModal(title, content);

        document.getElementById('trade-variety').addEventListener('change', async function() {
          const select = this;
          const option = select.options[select.selectedIndex];
          if (option.value) {
            document.getElementById('trade-variety-code').value = option.getAttribute('data-code') || '';
            document.getElementById('trade-variety-name').value = option.getAttribute('data-name') || '';
            document.getElementById('trade-open-price').value = '';
            document.getElementById('trade-max-quantity').value = '';
            document.getElementById('trade-profit').value = '';
            
            const positions = await DataManager.getPositions();
            const position = positions.find(p => p.varietyId === parseInt(option.value) && p.direction === 'buy');
            if (position) {
              document.getElementById('trade-open-price').value = position.openPrice.toFixed(2);
              document.getElementById('trade-max-quantity').value = position.quantity;
              const closePrice = parseFloat(document.getElementById('trade-price').value) || 0;
              if (closePrice > 0) {
                const profit = (closePrice - position.openPrice) * position.quantity;
                document.getElementById('trade-profit').value = `${profit >= 0 ? '+' : ''}¥${profit.toFixed(2)}`;
              }
            }
          } else {
            document.getElementById('trade-variety-code').value = '';
            document.getElementById('trade-variety-name').value = '';
            document.getElementById('trade-open-price').value = '';
            document.getElementById('trade-max-quantity').value = '';
            document.getElementById('trade-profit').value = '';
          }
        });

        document.getElementById('trade-price').addEventListener('input', function() {
          const openPrice = parseFloat(document.getElementById('trade-open-price').value) || 0;
          const closePrice = parseFloat(this.value) || 0;
          const quantity = parseInt(document.getElementById('trade-quantity').value) || parseInt(document.getElementById('trade-max-quantity').value) || 0;
          if (openPrice > 0 && closePrice > 0 && quantity > 0) {
            const profit = (closePrice - openPrice) * quantity;
            document.getElementById('trade-profit').value = `${profit >= 0 ? '+' : ''}¥${profit.toFixed(2)}`;
          } else {
            document.getElementById('trade-profit').value = '';
          }
        });

        document.getElementById('trade-quantity').addEventListener('input', function() {
          const openPrice = parseFloat(document.getElementById('trade-open-price').value) || 0;
          const closePrice = parseFloat(document.getElementById('trade-price').value) || 0;
          const quantity = parseInt(this.value) || parseInt(document.getElementById('trade-max-quantity').value) || 0;
          if (openPrice > 0 && closePrice > 0 && quantity > 0) {
            const profit = (closePrice - openPrice) * quantity;
            document.getElementById('trade-profit').value = `${profit >= 0 ? '+' : ''}¥${profit.toFixed(2)}`;
          } else {
            document.getElementById('trade-profit').value = '';
          }
        });

        document.getElementById('trade-date-btn').addEventListener('click', function() {
          const dateInput = document.getElementById('trade-date');
          if (typeof dateInput.showPicker === 'function') {
            dateInput.showPicker();
          } else {
            dateInput.focus();
            try { dateInput.click(); } catch (e) {}
          }
        });

        document.getElementById('trade-form').addEventListener('submit', async function(e) {
          e.preventDefault();

          const quantity = parseInt(document.getElementById('trade-quantity').value);
          const maxQuantity = parseInt(document.getElementById('trade-max-quantity').value);
          if (quantity > maxQuantity) {
            alert(`平仓手数不能超过可平仓手数（${maxQuantity}手）`);
            return;
          }

          const tradeData = {
            varietyId: parseInt(document.getElementById('trade-variety').value),
            varietyCode: document.getElementById('trade-variety-code').value,
            varietyName: document.getElementById('trade-variety-name').value,
            direction: 'sell',
            offset: 'close',
            price: parseFloat(document.getElementById('trade-price').value),
            quantity: quantity,
            marginPerLot: 0,
            strategy: document.getElementById('trade-strategy').value,
            reason: document.getElementById('trade-reason').value.trim(),
            closeCondition: '',
            lossStrategy: document.getElementById('trade-loss-strategy').value.trim(),
            fee: 0,
            reasonCategory: '',
            tradeDate: document.getElementById('trade-date').value,
            tradeTime: '',
            closed: false
          };

          await DataManager.addTrade(tradeData);
          closeModal();
          await renderCurrentPage();
        });

        return;
      }

      const content = `
        <form id="trade-form">
          <input type="hidden" id="trade-direction" value="${direction}">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label required">选择品种</label>
              <select class="form-select" id="trade-variety" required>
                <option value="">请选择品种</option>
                ${varietyOptions}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label required">买卖方向</label>
              <select class="form-select" id="trade-direction-select" required>
                <option value="buy" ${direction === 'buy' ? 'selected' : ''}>买入</option>
                <option value="sell" ${direction === 'sell' ? 'selected' : ''}>卖出</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label required">品种编号</label>
              <input type="text" class="form-input" id="trade-variety-code" placeholder="选择品种后自动填充" readonly>
            </div>
            <div class="form-group">
              <label class="form-label required">品种名称</label>
              <input type="text" class="form-input" id="trade-variety-name" placeholder="选择品种后自动填充" readonly>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label required">开仓日期</label>
            <div style="display: flex; gap: 8px; align-items: stretch;">
              <input type="date" class="form-input" id="trade-date" value="${new Date().toISOString().split('T')[0]}" required style="flex: 1;">
              <button type="button" class="btn btn-secondary btn-icon" id="trade-date-btn" title="打开日历表">📅</button>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label required">开仓手数</label>
              <input type="number" class="form-input" id="trade-quantity" min="1" placeholder="请输入开仓手数" required>
            </div>
            <div class="form-group">
              <label class="form-label required">开仓单价</label>
              <input type="number" class="form-input" id="trade-price" step="0.01" placeholder="请输入开仓单价" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label required">每手保证金</label>
            <input type="number" class="form-input" id="trade-margin" step="0.01" placeholder="请输入每手保证金金额" required>
          </div>
          <div class="form-group">
            <label class="form-label required">采用的交易策略（系统）</label>
            <select class="form-select" id="trade-strategy" required>
              <option value="">请选择交易策略</option>
              ${strategyOptions}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label required">开仓理由</label>
            <textarea class="form-textarea" id="trade-reason" rows="3" placeholder="请描述本次开仓的依据、信号或研判逻辑" required></textarea>
          </div>
          <div class="form-group">
            <label class="form-label required">平仓条件</label>
            <textarea class="form-textarea" id="trade-close-condition" rows="3" placeholder="请描述止盈、止损或离场条件（如：止损价、目标价、形态破位等）" required></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">如果平仓亏损的应对策略</label>
            <textarea class="form-textarea" id="trade-loss-strategy" rows="3" placeholder="例如：止损后暂停交易、等待回踩确认、或减仓观望等策略"></textarea>
          </div>
          <div class="modal-footer" style="padding: 0; border: none; margin-top: 20px;">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
            <button type="submit" class="btn btn-primary">保存</button>
          </div>
        </form>
      `;

      openModal(title, content);

      document.getElementById('trade-variety').addEventListener('change', function() {
        const select = this;
        const option = select.options[select.selectedIndex];
        if (option.value) {
          document.getElementById('trade-variety-code').value = option.getAttribute('data-code') || '';
          document.getElementById('trade-variety-name').value = option.getAttribute('data-name') || '';
        } else {
          document.getElementById('trade-variety-code').value = '';
          document.getElementById('trade-variety-name').value = '';
        }
      });

      document.getElementById('trade-date-btn').addEventListener('click', function() {
        const dateInput = document.getElementById('trade-date');
        if (typeof dateInput.showPicker === 'function') {
          dateInput.showPicker();
        } else {
          dateInput.focus();
          try { dateInput.click(); } catch (e) {}
        }
      });

      document.getElementById('trade-form').addEventListener('submit', async function(e) {
        e.preventDefault();

        const tradeData = {
          varietyId: parseInt(document.getElementById('trade-variety').value),
          varietyCode: document.getElementById('trade-variety-code').value,
          varietyName: document.getElementById('trade-variety-name').value,
          direction: document.getElementById('trade-direction-select').value,
          offset: offsetType,
          price: parseFloat(document.getElementById('trade-price').value),
          quantity: parseInt(document.getElementById('trade-quantity').value),
          marginPerLot: parseFloat(document.getElementById('trade-margin').value),
          strategy: document.getElementById('trade-strategy').value,
          reason: document.getElementById('trade-reason').value.trim(),
          closeCondition: document.getElementById('trade-close-condition').value.trim(),
          lossStrategy: document.getElementById('trade-loss-strategy').value.trim(),
          fee: 0,
          reasonCategory: '',
          tradeDate: document.getElementById('trade-date').value,
          tradeTime: '',
          closed: false
        };

        await DataManager.addTrade(tradeData);
        closeModal();
        await renderCurrentPage();
      });
    })();
  };

  // ============ 删除函数 ============
  window.deleteTrade = async function(id) {
    if (confirm('确定要删除这条交易记录吗？')) {
      await DataManager.deleteTrade(id);
      await renderCurrentPage();
    }
  };

  window.deleteVariety = async function(id) {
    if (confirm('确定要删除这个品种吗？相关的交易记录也将被删除。')) {
      await DataManager.deleteVariety(id);
      await renderCurrentPage();
    }
  };

  // ============ 导出函数 ============
  window.exportSummary = function() {
    if (typeof DataExporter !== 'undefined') {
      DataExporter.exportSummary();
    }
  };

  window.exportTrades = function() {
    if (typeof DataExporter !== 'undefined') {
      DataExporter.exportTrades();
    }
  };

  window.exportReasonStats = function() {
    if (typeof DataExporter !== 'undefined') {
      DataExporter.exportReasonStats();
    }
  };

  window.exportData = async function() {
    if (typeof DataExporter !== 'undefined') {
      await DataExporter.exportData();
    }
  };

  window.importData = async function() {
    if (typeof DataExporter !== 'undefined') {
      await DataExporter.importData();
    }
  };

  // ============ 初始化 ============
  document.addEventListener('DOMContentLoaded', init);
})();