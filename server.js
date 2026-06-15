const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const port = 8080;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '.')));

const db = new sqlite3.Database('./futures.db', (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('数据库连接成功');
    initDatabase();
  }
});

function initDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS varieties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      unit TEXT,
      pricePrecision REAL DEFAULT 0,
      unitValue REAL DEFAULT 1,
      status TEXT DEFAULT 'active',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS brokers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      shortName TEXT,
      address TEXT,
      phone TEXT,
      status TEXT DEFAULT 'active',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS trades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brokerId INTEGER,
      varietyId INTEGER,
      varietyCode TEXT,
      varietyName TEXT,
      direction TEXT NOT NULL,
      offset TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      marginPerLot REAL DEFAULT 0,
      strategy TEXT,
      reason TEXT,
      closeCondition TEXT,
      lossStrategy TEXT,
      fee REAL DEFAULT 0,
      reasonCategory TEXT,
      tradeDate TEXT,
      tradeTime TEXT,
      closed INTEGER DEFAULT 0,
      linkedTradeId INTEGER,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (varietyId) REFERENCES varieties(id)
    )
  `);
  
  db.run('ALTER TABLE trades ADD COLUMN brokerId INTEGER', (err) => {
    if (err && err.message.includes('duplicate column name')) {
      
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      value TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/varieties', (req, res) => {
  db.all('SELECT * FROM varieties ORDER BY id DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/brokers', (req, res) => {
  db.all('SELECT * FROM brokers ORDER BY id DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/brokers/active', (req, res) => {
  db.all('SELECT * FROM brokers WHERE status = ? ORDER BY id DESC', ['active'], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/brokers/:id', (req, res) => {
  db.get('SELECT * FROM brokers WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(row || null);
    }
  });
});

app.post('/api/brokers', (req, res) => {
  const { code, name, shortName, address, phone, status } = req.body;
  db.run(
    'INSERT INTO brokers (code, name, shortName, address, phone, status) VALUES (?, ?, ?, ?, ?, ?)',
    [code, name, shortName, address, phone, status || 'active'],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        db.get('SELECT * FROM brokers WHERE id = ?', [this.lastID], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.put('/api/brokers/:id', (req, res) => {
  const { code, name, shortName, address, phone, status } = req.body;
  db.run(
    'UPDATE brokers SET code = ?, name = ?, shortName = ?, address = ?, phone = ?, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
    [code, name, shortName, address, phone, status || 'active', req.params.id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else if (this.changes === 0) {
        res.status(404).json({ error: '期货公司不存在' });
      } else {
        db.get('SELECT * FROM brokers WHERE id = ?', [req.params.id], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.delete('/api/brokers/:id', (req, res) => {
  db.run('DELETE FROM brokers WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else if (this.changes === 0) {
      res.status(404).json({ error: '期货公司不存在' });
    } else {
      res.json({ success: true });
    }
  });
});

app.get('/api/varieties/active', (req, res) => {
  db.all('SELECT * FROM varieties WHERE status = ? ORDER BY id DESC', ['active'], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/varieties/:id', (req, res) => {
  db.get('SELECT * FROM varieties WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(row || null);
    }
  });
});

app.post('/api/varieties', (req, res) => {
  const { code, name, unit, pricePrecision, unitValue, status } = req.body;
  db.run(
    'INSERT INTO varieties (code, name, unit, pricePrecision, unitValue, status) VALUES (?, ?, ?, ?, ?, ?)',
    [code, name, unit, pricePrecision || 0, unitValue || 1, status || 'active'],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        db.get('SELECT * FROM varieties WHERE id = ?', [this.lastID], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.put('/api/varieties/:id', (req, res) => {
  const { code, name, unit, pricePrecision, unitValue, status } = req.body;
  db.run(
    'UPDATE varieties SET code = ?, name = ?, unit = ?, pricePrecision = ?, unitValue = ?, status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
    [code, name, unit, pricePrecision || 0, unitValue || 1, status || 'active', req.params.id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else if (this.changes === 0) {
        res.status(404).json({ error: '品种不存在' });
      } else {
        db.get('SELECT * FROM varieties WHERE id = ?', [req.params.id], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.delete('/api/varieties/:id', (req, res) => {
  db.run('DELETE FROM trades WHERE varietyId = ?', [req.params.id], () => {
    db.run('DELETE FROM varieties WHERE id = ?', [req.params.id], function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else if (this.changes === 0) {
        res.status(404).json({ error: '品种不存在' });
      } else {
        res.json({ success: true });
      }
    });
  });
});

app.get('/api/trades', (req, res) => {
  db.all('SELECT * FROM trades ORDER BY id DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/trades/:id', (req, res) => {
  db.get('SELECT * FROM trades WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(row || null);
    }
  });
});

app.post('/api/trades', (req, res) => {
  const {
    brokerId, varietyId, varietyCode, varietyName, direction, offset,
    price, quantity, marginPerLot, strategy, reason,
    closeCondition, lossStrategy, fee, reasonCategory,
    tradeDate, tradeTime, closed, linkedTradeId
  } = req.body;
  
  db.run(
    `INSERT INTO trades (
      brokerId, varietyId, varietyCode, varietyName, direction, offset,
      price, quantity, marginPerLot, strategy, reason,
      closeCondition, lossStrategy, fee, reasonCategory,
      tradeDate, tradeTime, closed, linkedTradeId
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      brokerId || null, varietyId, varietyCode, varietyName, direction, offset,
      price, quantity, marginPerLot || 0, strategy, reason,
      closeCondition, lossStrategy, fee || 0, reasonCategory,
      tradeDate, tradeTime, closed || 0, linkedTradeId || null
    ],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        db.get('SELECT * FROM trades WHERE id = ?', [this.lastID], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.put('/api/trades/:id', (req, res) => {
  const {
    brokerId, varietyId, varietyCode, varietyName, direction, offset,
    price, quantity, marginPerLot, strategy, reason,
    closeCondition, lossStrategy, fee, reasonCategory,
    tradeDate, tradeTime, closed, linkedTradeId
  } = req.body;
  
  db.run(
    `UPDATE trades SET
      brokerId = ?, varietyId = ?, varietyCode = ?, varietyName = ?, direction = ?, offset = ?,
      price = ?, quantity = ?, marginPerLot = ?, strategy = ?, reason = ?,
      closeCondition = ?, lossStrategy = ?, fee = ?, reasonCategory = ?,
      tradeDate = ?, tradeTime = ?, closed = ?, linkedTradeId = ?,
      updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?`,
    [
      brokerId || null, varietyId, varietyCode, varietyName, direction, offset,
      price, quantity, marginPerLot || 0, strategy, reason,
      closeCondition, lossStrategy, fee || 0, reasonCategory,
      tradeDate, tradeTime, closed || 0, linkedTradeId || null,
      req.params.id
    ],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else if (this.changes === 0) {
        res.status(404).json({ error: '交易记录不存在' });
      } else {
        db.get('SELECT * FROM trades WHERE id = ?', [req.params.id], (err, row) => {
          res.json(row);
        });
      }
    }
  );
});

app.delete('/api/trades/:id', (req, res) => {
  db.run('DELETE FROM trades WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else if (this.changes === 0) {
      res.status(404).json({ error: '交易记录不存在' });
    } else {
      res.json({ success: true });
    }
  });
});

app.get('/api/positions', (req, res) => {
  db.all(`
    SELECT 
      o.varietyId, o.varietyCode, o.varietyName, o.direction,
      SUM(o.quantity) - COALESCE(c.closeQty, 0) as quantity,
      SUM(o.price * o.quantity) / SUM(o.quantity) as openPrice,
      SUM(o.marginPerLot * o.quantity) / SUM(o.quantity) as marginPerLot,
      GROUP_CONCAT(o.strategy, '、') as strategy,
      GROUP_CONCAT(o.reason, '；') as reason,
      GROUP_CONCAT(o.closeCondition, '；') as closeCondition,
      GROUP_CONCAT(o.lossStrategy, '；') as lossStrategy,
      MIN(o.tradeDate) as openDate,
      GROUP_CONCAT(o.id) as linkedTrades
    FROM trades o
    LEFT JOIN (
      SELECT varietyId, direction, SUM(quantity) as closeQty
      FROM trades 
      WHERE offset = 'close'
      GROUP BY varietyId, direction
    ) c ON o.varietyId = c.varietyId AND o.direction = c.direction
    WHERE o.offset = 'open'
    GROUP BY o.varietyId, o.direction
    HAVING SUM(o.quantity) - COALESCE(c.closeQty, 0) > 0
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      const positions = rows.map((row, index) => ({
        id: index + 1,
        ...row,
        openPrice: parseFloat(row.openPrice) || 0,
        quantity: parseInt(row.quantity) || 0,
        marginPerLot: parseFloat(row.marginPerLot) || 0,
        linkedTrades: row.linkedTrades ? row.linkedTrades.split(',').map(Number) : []
      }));
      res.json(positions);
    }
  });
});

app.get('/api/profit/stats', (req, res) => {
  db.all(`
    SELECT 
      CASE WHEN c.direction = 'buy' THEN (o.price - c.price) ELSE (c.price - o.price) END * c.quantity * v.unitValue as profit
    FROM trades c
    LEFT JOIN trades o ON c.varietyId = o.varietyId AND c.direction != o.direction
    LEFT JOIN varieties v ON c.varietyId = v.id
    WHERE c.offset = 'close' AND o.offset = 'open'
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      const stats = { total: 0, profit: 0, loss: 0 };
      rows.forEach(row => {
        const profit = parseFloat(row.profit) || 0;
        if (profit > 0) {
          stats.profit += profit;
        } else {
          stats.loss += Math.abs(profit);
        }
      });
      stats.total = stats.profit - stats.loss;
      res.json(stats);
    }
  });
});

app.get('/api/profit/daily', (req, res) => {
  db.all(`
    SELECT 
      c.tradeDate as date,
      SUM((c.price - o.price) * c.quantity) as profit
    FROM trades c
    LEFT JOIN trades o ON c.linkedTradeId = o.id
    WHERE c.offset = 'close' AND c.tradeDate IS NOT NULL
    GROUP BY c.tradeDate
    ORDER BY c.tradeDate
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows.map(row => ({
        date: row.date,
        profit: parseFloat(row.profit) || 0
      })));
    }
  });
});

app.get('/api/profit/monthly', (req, res) => {
  db.all(`
    SELECT 
      strftime('%Y-%m', c.tradeDate) as month,
      SUM((c.price - o.price) * c.quantity) as profit
    FROM trades c
    LEFT JOIN trades o ON c.linkedTradeId = o.id
    WHERE c.offset = 'close' AND c.tradeDate IS NOT NULL
    GROUP BY strftime('%Y-%m', c.tradeDate)
    ORDER BY month
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows.map(row => ({
        month: row.month,
        profit: parseFloat(row.profit) || 0
      })));
    }
  });
});

app.get('/api/profit/details', (req, res) => {
  const { startDate, endDate } = req.query;
  
  let query = `
    SELECT 
      c.varietyCode,
      c.varietyName,
      SUM(c.quantity) as closeQuantity,
      AVG(c.price) as closePrice,
      AVG(o.price) as openPrice,
      AVG(v.unitValue) as unitValue,
      SUM(c.quantity * v.unitValue * (CASE WHEN c.direction = 'buy' THEN (o.price - c.price) ELSE (c.price - o.price) END)) as profitAmount
    FROM trades c
    LEFT JOIN trades o ON c.varietyId = o.varietyId AND c.direction != o.direction
    LEFT JOIN varieties v ON c.varietyId = v.id
    WHERE c.offset = 'close' AND o.offset = 'open'
  `;
  
  const params = [];
  
  if (startDate) {
    query += ' AND c.tradeDate >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND c.tradeDate <= ?';
    params.push(endDate);
  }
  
  query += ' GROUP BY c.varietyId, c.varietyCode, c.varietyName ORDER BY c.tradeDate DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows.map(row => ({
        varietyCode: row.varietyCode,
        varietyName: row.varietyName,
        closeQuantity: parseInt(row.closeQuantity) || 0,
        closePrice: parseFloat(row.closePrice) || 0,
        openCost: parseFloat(row.openPrice) || 0,
        unitValue: parseFloat(row.unitValue) || 1,
        profitAmount: parseFloat(row.profitAmount) || 0
      })));
    }
  });
});

app.get('/api/reason/stats', (req, res) => {
  db.all(`
    SELECT 
      reason as name,
      COUNT(*) as count,
      SUM(CASE WHEN (c.price - o.price) * c.quantity > 0 THEN 1 ELSE 0 END) as profitCount,
      SUM((c.price - o.price) * c.quantity) as totalProfit
    FROM trades c
    LEFT JOIN trades o ON c.linkedTradeId = o.id
    WHERE c.offset = 'close' AND c.reason IS NOT NULL AND c.reason != ''
    GROUP BY c.reason
    ORDER BY count DESC
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows.map(row => ({
        name: row.name,
        count: parseInt(row.count) || 0,
        profitCount: parseInt(row.profitCount) || 0,
        totalProfit: parseFloat(row.totalProfit) || 0
      })));
    }
  });
});

app.get('/api/positions/period', (req, res) => {
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    res.status(400).json({ error: '请提供开始日期和结束日期' });
    return;
  }

  db.all(`
    SELECT 
      v.id as varietyId,
      v.code as varietyCode,
      v.name as varietyName,
      COALESCE(o.beforeQty, 0) as initialQty,
      COALESCE(b.buyQty, 0) as buyQty,
      COALESCE(s.sellQty, 0) as sellQty,
      COALESCE(o.beforeQty, 0) + COALESCE(b.buyQty, 0) - COALESCE(s.sellQty, 0) as finalQty
    FROM varieties v
    LEFT JOIN (
      SELECT varietyId, SUM(quantity) as beforeQty
      FROM trades
      WHERE offset = 'open' AND tradeDate < ?
      GROUP BY varietyId
    ) o ON v.id = o.varietyId
    LEFT JOIN (
      SELECT varietyId, SUM(quantity) as buyQty
      FROM trades
      WHERE offset = 'open' AND tradeDate >= ? AND tradeDate <= ?
      GROUP BY varietyId
    ) b ON v.id = b.varietyId
    LEFT JOIN (
      SELECT varietyId, SUM(quantity) as sellQty
      FROM trades
      WHERE offset = 'close' AND tradeDate >= ? AND tradeDate <= ?
      GROUP BY varietyId
    ) s ON v.id = s.varietyId
    WHERE COALESCE(o.beforeQty, 0) + COALESCE(b.buyQty, 0) - COALESCE(s.sellQty, 0) > 0
    ORDER BY v.code
  `, [startDate, startDate, endDate, startDate, endDate], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/data/export', (req, res) => {
  Promise.all([
    new Promise((resolve) => db.all('SELECT * FROM varieties', (err, rows) => resolve(rows))),
    new Promise((resolve) => db.all('SELECT * FROM trades', (err, rows) => resolve(rows))),
    new Promise((resolve) => db.all('SELECT * FROM settings', (err, rows) => resolve(rows)))
  ]).then(([varieties, trades, settings]) => {
    res.json({ varieties, trades, settings });
  }).catch(err => {
    res.status(500).json({ error: err.message });
  });
});

app.post('/api/data/import', (req, res) => {
  const { varieties = [], trades = [] } = req.body;
  
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    varieties.forEach(v => {
      db.run(
        'INSERT OR IGNORE INTO varieties (id, code, name, unit, pricePrecision, unitValue, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [v.id, v.code, v.name, v.unit, v.pricePrecision, v.unitValue, v.status]
      );
    });
    
    trades.forEach(t => {
      db.run(
        `INSERT INTO trades (
          id, varietyId, varietyCode, varietyName, direction, offset,
          price, quantity, marginPerLot, strategy, reason,
          closeCondition, lossStrategy, fee, reasonCategory,
          tradeDate, tradeTime, closed, linkedTradeId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id, t.varietyId, t.varietyCode, t.varietyName, t.direction, t.offset,
          t.price, t.quantity, t.marginPerLot || 0, t.strategy, t.reason,
          t.closeCondition, t.lossStrategy, t.fee || 0, t.reasonCategory,
          t.tradeDate, t.tradeTime, t.closed || 0, t.linkedTradeId || null
        ]
      );
    });
    
    db.run('COMMIT', (err) => {
      if (err) {
        db.run('ROLLBACK');
        res.status(500).json({ error: err.message });
      } else {
        res.json({ success: true });
      }
    });
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`服务器运行在 http://0.0.0.0:${port}`);
  console.log(`内网访问: http://本机IP:${port}`);
});