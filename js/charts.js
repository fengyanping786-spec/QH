// 期货进销存管理系统 - 图表模块
const ChartRenderer = (function() {
  let profitChart = null;
  let distributionChart = null;
  let monthlyChart = null;

  // 颜色配置
  const colors = {
    gold: '#f59e0b',
    green: '#10b981',
    red: '#ef4444',
    blue: '#3b82f6',
    purple: '#8b5cf6',
    cyan: '#06b6d4'
  };

  // 初始化盈亏曲线图
  function initProfitChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // 按日期排序并计算累计盈亏
    const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
    let cumulative = 0;
    const chartData = sortedData.map(item => {
      cumulative += item.profit;
      return { date: item.date, profit: cumulative };
    });

    if (profitChart) {
      profitChart.destroy();
    }

    profitChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: chartData.map(d => d.date),
        datasets: [{
          label: '累计盈亏',
          data: chartData.map(d => d.profit),
          borderColor: colors.gold,
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(26, 34, 52, 0.95)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: '#2d3a4f',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              label: function(context) {
                return `累计盈亏: ¥${context.raw.toLocaleString()}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(45, 58, 79, 0.5)',
              drawBorder: false
            },
            ticks: {
              color: '#64748b',
              maxRotation: 45
            }
          },
          y: {
            grid: {
              color: 'rgba(45, 58, 79, 0.5)',
              drawBorder: false
            },
            ticks: {
              color: '#64748b',
              callback: function(value) {
                return '¥' + value.toLocaleString();
              }
            }
          }
        },
        interaction: {
          intersect: false,
          mode: 'index'
        }
      }
    });

    return profitChart;
  }

  // 初始化品种盈亏分布图
  function initDistributionChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (distributionChart) {
      distributionChart.destroy();
    }

    const backgroundColors = [
      colors.gold,
      colors.green,
      colors.blue,
      colors.purple,
      colors.cyan,
      '#ec4899',
      '#14b8a6'
    ];

    distributionChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => d.name),
        datasets: [{
          data: data.map(d => Math.abs(d.profit)),
          backgroundColor: backgroundColors.slice(0, data.length),
          borderWidth: 0,
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#94a3b8',
              padding: 15,
              usePointStyle: true,
              pointStyle: 'circle',
              font: {
                size: 12
              }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(26, 34, 52, 0.95)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: '#2d3a4f',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: function(context) {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((context.raw / total) * 100).toFixed(1);
                return `${context.label}: ¥${context.raw.toLocaleString()} (${percentage}%)`;
              }
            }
          }
        }
      }
    });

    return distributionChart;
  }

  // 初始化月度统计图
  function initMonthlyChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (monthlyChart) {
      monthlyChart.destroy();
    }

    monthlyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.month),
        datasets: [
          {
            label: '盈利',
            data: data.map(d => d.profit > 0 ? d.profit : 0),
            backgroundColor: colors.green,
            borderRadius: 4
          },
          {
            label: '亏损',
            data: data.map(d => d.profit < 0 ? Math.abs(d.profit) : 0),
            backgroundColor: colors.red,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#94a3b8',
              padding: 15,
              usePointStyle: true,
              pointStyle: 'circle',
              font: {
                size: 12
              }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(26, 34, 52, 0.95)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: '#2d3a4f',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: function(context) {
                const value = context.raw;
                if (context.datasetIndex === 1) {
                  return `亏损: -¥${value.toLocaleString()}`;
                }
                return `盈利: ¥${value.toLocaleString()}`;
              }
            }
          }
        },
        scales: {
          x: {
            stacked: true,
            grid: {
              display: false
            },
            ticks: {
              color: '#64748b'
            }
          },
          y: {
            stacked: true,
            grid: {
              color: 'rgba(45, 58, 79, 0.5)',
              drawBorder: false
            },
            ticks: {
              color: '#64748b',
              callback: function(value) {
                return '¥' + value.toLocaleString();
              }
            }
          }
        }
      }
    });

    return monthlyChart;
  }

  // 生成盈亏趋势数据
  function generateProfitTrend(trades) {
    const data = [];
    const closeTrades = trades.filter(t => t.offset === 'close');
    
    closeTrades.sort((a, b) => new Date(a.tradeDate) - new Date(b.tradeDate));
    
    closeTrades.forEach(closeTrade => {
      if (closeTrade.linkedTradeId) {
        const openTrade = trades.find(t => t.id === parseInt(closeTrade.linkedTradeId));
        if (openTrade) {
          const variety = DataManager.getVarietyById(openTrade.varietyId);
          const unitValue = variety?.unitValue || 1;
          let profit;

          if (openTrade.direction === 'buy') {
            profit = (closeTrade.price - openTrade.price) * closeTrade.quantity * unitValue;
          } else {
            profit = (openTrade.price - closeTrade.price) * closeTrade.quantity * unitValue;
          }
          profit -= (openTrade.fee || 0) + (closeTrade.fee || 0);

          data.push({
            date: closeTrade.tradeDate,
            profit: profit
          });
        }
      }
    });

    return data;
  }

  // 生成品种分布数据
  function generateDistributionData(trades) {
    const varietyMap = {};
    
    trades.filter(t => t.offset === 'close').forEach(closeTrade => {
      if (closeTrade.linkedTradeId) {
        const openTrade = trades.find(t => t.id === parseInt(closeTrade.linkedTradeId));
        if (openTrade) {
          const variety = DataManager.getVarietyById(openTrade.varietyId);
          const name = variety?.name || '未知';
          const unitValue = variety?.unitValue || 1;
          let profit;

          if (openTrade.direction === 'buy') {
            profit = (closeTrade.price - openTrade.price) * closeTrade.quantity * unitValue;
          } else {
            profit = (openTrade.price - closeTrade.price) * closeTrade.quantity * unitValue;
          }
          profit -= (openTrade.fee || 0) + (closeTrade.fee || 0);

          if (!varietyMap[openTrade.varietyId]) {
            varietyMap[openTrade.varietyId] = {
              id: openTrade.varietyId,
              name: name,
              profit: 0
            };
          }
          varietyMap[openTrade.varietyId].profit += profit;
        }
      }
    });

    return Object.values(varietyMap);
  }

  // 生成月度统计数据
  function generateMonthlyData(trades) {
    const monthMap = {};
    
    trades.filter(t => t.offset === 'close').forEach(closeTrade => {
      if (closeTrade.linkedTradeId) {
        const openTrade = trades.find(t => t.id === parseInt(closeTrade.linkedTradeId));
        if (openTrade) {
          const monthKey = closeTrade.tradeDate.substring(0, 7);
          const variety = DataManager.getVarietyById(openTrade.varietyId);
          const unitValue = variety?.unitValue || 1;
          let profit;

          if (openTrade.direction === 'buy') {
            profit = (closeTrade.price - openTrade.price) * closeTrade.quantity * unitValue;
          } else {
            profit = (openTrade.price - closeTrade.price) * closeTrade.quantity * unitValue;
          }
          profit -= (openTrade.fee || 0) + (closeTrade.fee || 0);

          if (!monthMap[monthKey]) {
            monthMap[monthKey] = {
              month: monthKey,
              profit: 0
            };
          }
          monthMap[monthKey].profit += profit;
        }
      }
    });

    return Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
  }

  // 更新所有图表
  function updateAllCharts() {
    const trades = DataManager.getAllTrades();
    
    const profitTrend = generateProfitTrend(trades);
    if (profitTrend.length > 0) {
      initProfitChart('profitChart', profitTrend);
    }

    const distribution = generateDistributionData(trades);
    if (distribution.length > 0) {
      initDistributionChart('distributionChart', distribution);
    }

    const monthly = generateMonthlyData(trades);
    if (monthly.length > 0) {
      initMonthlyChart('monthlyChart', monthly);
    }
  }

  // 销毁所有图表
  function destroyAllCharts() {
    if (profitChart) {
      profitChart.destroy();
      profitChart = null;
    }
    if (distributionChart) {
      distributionChart.destroy();
      distributionChart = null;
    }
    if (monthlyChart) {
      monthlyChart.destroy();
      monthlyChart = null;
    }
  }

  return {
    initProfitChart,
    initDistributionChart,
    initMonthlyChart,
    generateProfitTrend,
    generateDistributionData,
    generateMonthlyData,
    updateAllCharts,
    destroyAllCharts
  };
})();
