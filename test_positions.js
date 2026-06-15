const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('futures.db');

console.log('=== 所有交易记录 ===');
db.all('SELECT id, varietyId, direction, offset, quantity, price FROM trades', (err, rows) => {
  if (err) {
    console.error(err.message);
    db.close();
    return;
  }
  console.log(JSON.stringify(rows, null, 2));
  
  console.log('\n=== 开仓记录统计 ===');
  db.all('SELECT varietyId, direction, SUM(quantity) as openQty FROM trades WHERE offset = "open" GROUP BY varietyId, direction', (err, rows) => {
    if (err) {
      console.error(err.message);
      db.close();
      return;
    }
    console.log(JSON.stringify(rows, null, 2));
    
    console.log('\n=== 平仓记录统计 ===');
    db.all('SELECT varietyId, direction, SUM(quantity) as closeQty FROM trades WHERE offset = "close" GROUP BY varietyId, direction', (err, rows) => {
      if (err) {
        console.error(err.message);
        db.close();
        return;
      }
      console.log(JSON.stringify(rows, null, 2));
      
      console.log('\n=== 持仓计算 ===');
      db.all(`
        SELECT 
          o.varietyId, o.varietyCode, o.varietyName, o.direction,
          SUM(o.quantity) - COALESCE(c.closeQty, 0) as quantity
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
          console.error(err.message);
        } else {
          console.log(JSON.stringify(rows, null, 2));
        }
        db.close();
      });
    });
  });
});