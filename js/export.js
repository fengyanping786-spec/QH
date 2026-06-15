// 期货进销存管理系统 - 导出模块
const ExportManager = (function() {
  
  // 格式化数字
  function formatNumber(num, decimals = 2) {
    if (num === null || num === undefined) return '-';
    return parseFloat(num).toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // 格式化日期
  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
  }

  // 导出交易记录到Excel
  function exportTradesToExcel(trades, filename = '交易记录') {
    // 构建HTML表格
    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="utf-8">
        <style>
          table {
            border-collapse: collapse;
            font-family: 'Microsoft YaHei', Arial, sans-serif;
            font-size: 12px;
          }
          th, td {
            border: 1px solid #2d3a4f;
            padding: 8px 12px;
            text-align: center;
          }
          th {
            background: #1a2234;
            color: #f1f5f9;
            font-weight: 600;
          }
          tr:nth-child(even) {
            background: #111827;
          }
          tr:nth-child(odd) {
            background: #1a2234;
          }
          .profit { color: #10b981; }
          .loss { color: #ef4444; }
          .header-row {
            background: #1a2234 !important;
          }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr class="header-row">
              <th>交易日期</th>
              <th>品种</th>
              <th>合约代码</th>
              <th>买卖方向</th>
              <th>开平仓</th>
              <th>成交价格</th>
              <th>数量(手)</th>
              <th>手续费</th>
              <th>交易理由</th>
              <th>理由分类</th>
            </tr>
          </thead>
          <tbody>
    `;

    trades.forEach(trade => {
      const variety = DataManager.getVarietyById(trade.varietyId);
      const directionText = trade.direction === 'buy' ? '买入' : '卖出';
      const offsetText = trade.offset === 'open' ? '开仓' : '平仓';

      html += `
        <tr>
          <td>${formatDate(trade.tradeDate)}</td>
          <td>${variety?.name || '-'}</td>
          <td>${variety?.code || '-'}</td>
          <td>${directionText}</td>
          <td>${offsetText}</td>
          <td>${formatNumber(trade.price)}</td>
          <td>${trade.quantity}</td>
          <td>${formatNumber(trade.fee)}</td>
          <td>${trade.reason || '-'}</td>
          <td>${trade.reasonCategory || '-'}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </body>
      </html>
    `;

    downloadHTML(html, `${filename}_${getDateString()}.xls`);
  }

  // 导出持仓到Excel
  function exportPositionsToExcel(positions, currentPrices, filename = '持仓记录') {
    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="utf-8">
        <style>
          table {
            border-collapse: collapse;
            font-family: 'Microsoft YaHei', Arial, sans-serif;
            font-size: 12px;
          }
          th, td {
            border: 1px solid #2d3a4f;
            padding: 8px 12px;
            text-align: center;
          }
          th {
            background: #1a2234;
            color: #f1f5f9;
            font-weight: 600;
          }
          tr:nth-child(even) { background: #111827; }
          tr:nth-child(odd) { background: #1a2234; }
          .profit { color: #10b981; }
          .loss { color: #ef4444; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>
              <th>品种</th>
              <th>合约代码</th>
              <th>持仓方向</th>
              <th>持仓数量(手)</th>
              <th>开仓均价</th>
              <th>当前价</th>
              <th>浮动盈亏</th>
              <th>开仓日期</th>
            </tr>
          </thead>
          <tbody>
    `;

    positions.forEach(pos => {
      const variety = DataManager.getVarietyById(pos.varietyId);
      const currentPrice = currentPrices[pos.varietyId] || pos.openPrice;
      const unitValue = variety?.unitValue || 1;
      let floatingProfit;

      if (pos.direction === 'buy') {
        floatingProfit = (currentPrice - pos.openPrice) * pos.quantity * unitValue;
      } else {
        floatingProfit = (pos.openPrice - currentPrice) * pos.quantity * unitValue;
      }

      const profitClass = floatingProfit >= 0 ? 'profit' : 'loss';
      const directionText = pos.direction === 'buy' ? '多头' : '空头';

      html += `
        <tr>
          <td>${variety?.name || '-'}</td>
          <td>${variety?.code || '-'}</td>
          <td>${directionText}</td>
          <td>${pos.quantity}</td>
          <td>${formatNumber(pos.openPrice)}</td>
          <td>${formatNumber(currentPrice)}</td>
          <td class="${profitClass}">${formatNumber(floatingProfit)}</td>
          <td>${formatDate(pos.openDate)}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </body>
      </html>
    `;

    downloadHTML(html, `${filename}_${getDateString()}.xls`);
  }

  // 导出汇总报表
  function exportSummaryReport(trades, positions, currentPrices, filename = '汇总报表') {
    const data = DataManager.loadData();
    
    // 计算统计数据
    let totalBuyAmount = 0;
    let totalSellAmount = 0;
    let totalFee = 0;
    let totalRealizedProfit = 0;
    let totalFloatingProfit = 0;

    // 买入总额
    trades.filter(t => t.direction === 'buy').forEach(t => {
      totalBuyAmount += t.price * t.quantity;
      totalFee += t.fee || 0;
    });

    // 卖出总额
    trades.filter(t => t.direction === 'sell').forEach(t => {
      totalSellAmount += t.price * t.quantity;
      totalFee += t.fee || 0;
    });

    // 已实现盈亏
    const { totalRealizedProfit: realized } = DataManager.calculateRealizedProfit();
    totalRealizedProfit = realized;

    // 浮动盈亏
    positions.forEach(pos => {
      const variety = DataManager.getVarietyById(pos.varietyId);
      const currentPrice = currentPrices[pos.varietyId] || pos.openPrice;
      const unitValue = variety?.unitValue || 1;

      if (pos.direction === 'buy') {
        totalFloatingProfit += (currentPrice - pos.openPrice) * pos.quantity * unitValue;
      } else {
        totalFloatingProfit += (pos.openPrice - currentPrice) * pos.quantity * unitValue;
      }
    });

    const totalProfit = totalRealizedProfit + totalFloatingProfit;

    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Microsoft YaHei', Arial, sans-serif; font-size: 14px; }
          .title { font-size: 20px; font-weight: bold; text-align: center; margin: 20px 0; }
          .section { margin: 20px 0; }
          .section-title { font-size: 16px; font-weight: bold; margin-bottom: 10px; color: #1a2234; }
          table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
          th, td { border: 1px solid #2d3a4f; padding: 10px 15px; text-align: center; }
          th { background: #1a2234; color: white; }
          .profit { color: #10b981; }
          .loss { color: #ef4444; }
          .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
          .summary-item { background: #f8f9fa; padding: 15px; border-radius: 8px; }
          .summary-label { font-size: 12px; color: #64748b; }
          .summary-value { font-size: 24px; font-weight: bold; margin-top: 5px; }
        </style>
      </head>
      <body>
        <div class="title">期货进销存汇总报表</div>
        
        <div class="section">
          <div class="section-title">账户概览</div>
          <table>
            <tr>
              <th>指标</th>
              <th>金额</th>
            </tr>
            <tr>
              <td>买入总额</td>
              <td>¥${formatNumber(totalBuyAmount)}</td>
            </tr>
            <tr>
              <td>卖出总额</td>
              <td>¥${formatNumber(totalSellAmount)}</td>
            </tr>
            <tr>
              <td>手续费合计</td>
              <td>¥${formatNumber(totalFee)}</td>
            </tr>
            <tr>
              <td>已实现盈亏</td>
              <td class="${totalRealizedProfit >= 0 ? 'profit' : 'loss'}">¥${formatNumber(totalRealizedProfit)}</td>
            </tr>
            <tr>
              <td>浮动盈亏</td>
              <td class="${totalFloatingProfit >= 0 ? 'profit' : 'loss'}">¥${formatNumber(totalFloatingProfit)}</td>
            </tr>
            <tr>
              <td><strong>累计盈亏</strong></td>
              <td class="${totalProfit >= 0 ? 'profit' : 'loss'}"><strong>¥${formatNumber(totalProfit)}</strong></td>
            </tr>
          </table>
        </div>

        <div class="section">
          <div class="section-title">持仓明细</div>
          <table>
            <tr>
              <th>品种</th>
              <th>方向</th>
              <th>数量</th>
              <th>均价</th>
              <th>浮动盈亏</th>
            </tr>
    `;

    positions.forEach(pos => {
      const variety = DataManager.getVarietyById(pos.varietyId);
      const currentPrice = currentPrices[pos.varietyId] || pos.openPrice;
      const unitValue = variety?.unitValue || 1;
      let floatingProfit;

      if (pos.direction === 'buy') {
        floatingProfit = (currentPrice - pos.openPrice) * pos.quantity * unitValue;
      } else {
        floatingProfit = (pos.openPrice - currentPrice) * pos.quantity * unitValue;
      }

      html += `
        <tr>
          <td>${variety?.name || '-'}</td>
          <td>${pos.direction === 'buy' ? '多头' : '空头'}</td>
          <td>${pos.quantity}</td>
          <td>¥${formatNumber(pos.openPrice)}</td>
          <td class="${floatingProfit >= 0 ? 'profit' : 'loss'}">¥${formatNumber(floatingProfit)}</td>
        </tr>
      `;
    });

    html += `
          </table>
        </div>

        <div class="section">
          <p>报表生成时间: ${new Date().toLocaleString('zh-CN')}</p>
        </div>
      </body>
      </html>
    `;

    downloadHTML(html, `${filename}_${getDateString()}.xls`);
  }

  // 导出理由统计
  function exportReasonStatistics(filename = '理由统计') {
    const stats = DataManager.statisticsByReason();
    
    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="utf-8">
        <style>
          table {
            border-collapse: collapse;
            font-family: 'Microsoft YaHei', Arial, sans-serif;
            font-size: 12px;
          }
          th, td {
            border: 1px solid #2d3a4f;
            padding: 10px 15px;
            text-align: center;
          }
          th {
            background: #1a2234;
            color: #f1f5f9;
            font-weight: 600;
          }
          tr:nth-child(even) { background: #f8f9fa; }
          .profit { color: #10b981; }
          .loss { color: #ef4444; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>
              <th>理由分类</th>
              <th>交易次数</th>
              <th>盈亏金额</th>
            </tr>
          </thead>
          <tbody>
    `;

    Object.entries(stats).forEach(([category, data]) => {
      html += `
        <tr>
          <td>${category}</td>
          <td>${data.count}</td>
          <td class="${data.profit >= 0 ? 'profit' : 'loss'}">¥${formatNumber(data.profit)}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </body>
      </html>
    `;

    downloadHTML(html, `${filename}_${getDateString()}.xls`);
  }

  // 下载HTML为文件
  function downloadHTML(html, filename) {
    const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // 获取日期字符串
  function getDateString() {
    return new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
  }

  return {
    exportTradesToExcel,
    exportPositionsToExcel,
    exportSummaryReport,
    exportReasonStatistics
  };
})();
