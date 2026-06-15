const DataManager = (function() {
  const API_BASE = '/api';

  async function fetchAPI(url, options = {}) {
    try {
      const response = await fetch(`${API_BASE}${url}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });
      if (!response.ok) {
        console.error('API请求失败:', url, response.status);
        return null;
      }
      return response.json();
    } catch (error) {
      console.error('API调用异常:', url, error.message);
      return null;
    }
  }

  // ============ 品种管理 ============
  
  async function getAllVarieties() {
    const data = await fetchAPI('/varieties');
    return data || [];
  }

  async function getActiveVarieties() {
    const data = await fetchAPI('/varieties/active');
    return data || [];
  }

  async function getVarietyById(id) {
    const data = await fetchAPI(`/varieties/${id}`);
    return data;
  }

  async function addVariety(data) {
    const result = await fetchAPI('/varieties', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return result;
  }

  async function updateVariety(id, data) {
    const result = await fetchAPI(`/varieties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    return result;
  }

  async function deleteVariety(id) {
    const result = await fetchAPI(`/varieties/${id}`, {
      method: 'DELETE'
    });
    return result.success;
  }

  // ============ 交易记录 ============
  
  async function getAllTrades() {
    const data = await fetchAPI('/trades');
    return data || [];
  }

  async function getTradeById(id) {
    const data = await fetchAPI(`/trades/${id}`);
    return data;
  }

  async function addTrade(data) {
    const result = await fetchAPI('/trades', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return result;
  }

  async function updateTrade(id, data) {
    const result = await fetchAPI(`/trades/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    return result;
  }

  async function deleteTrade(id) {
    const result = await fetchAPI(`/trades/${id}`, {
      method: 'DELETE'
    });
    return result.success;
  }

  // ============ 持仓查询 ============
  
  async function getPositions() {
    const data = await fetchAPI('/positions');
    return data || [];
  }

  // ============ 盈亏计算 ============

  async function getProfitStats() {
    const data = await fetchAPI('/profit/stats');
    return data || { total: 0, profit: 0, loss: 0 };
  }

  async function getDailyProfitData() {
    const data = await fetchAPI('/profit/daily');
    return data || [];
  }

  async function getMonthlyProfitData() {
    const data = await fetchAPI('/profit/monthly');
    return data || [];
  }

  async function getReasonStats() {
    const data = await fetchAPI('/reason/stats');
    return data || [];
  }

  // ============ 数据导入导出 ============
  
  async function exportData() {
    const data = await fetchAPI('/data/export');
    return data;
  }

  async function importData(data) {
    const result = await fetchAPI('/data/import', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return result.success;
  }

  return {
    getAllVarieties,
    getActiveVarieties,
    getVarietyById,
    addVariety,
    updateVariety,
    deleteVariety,
    getAllTrades,
    getTradeById,
    addTrade,
    updateTrade,
    deleteTrade,
    getPositions,
    getProfitStats,
    getDailyProfitData,
    getMonthlyProfitData,
    getReasonStats,
    exportData,
    importData
  };
})();