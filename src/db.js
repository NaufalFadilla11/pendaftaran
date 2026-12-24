const mysql = require('mysql2/promise');
const crypto = require('crypto');
const cfg = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '' };
const db = mysql.createPool({ ...cfg, database: process.env.DB_NAME || 'eai_event', dateStrings: true });
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
async function init() {
  const c = await mysql.createConnection(cfg);
  await c.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'eai_event'}\``).catch(e => console.warn(e.message)); await c.end();
    await db.query('CREATE TABLE IF NOT EXISTS event(id INT AUTO_INCREMENT PRIMARY KEY, nama VARCHAR(150), tanggal DATE)');
  await db.query(`CREATE TABLE IF NOT EXISTS peserta(id INT AUTO_INCREMENT PRIMARY KEY, event_id INT, nama VARCHAR(100), email VARCHAR(100), hadir TINYINT DEFAULT 0, UNIQUE(event_id,email))`);
  try { await db.query('ALTER TABLE event ADD ditutup TINYINT DEFAULT 0'); } catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') throw e; }
  await db.query(`CREATE TABLE IF NOT EXISTS outbox(id INT AUTO_INCREMENT PRIMARY KEY, peserta_id INT UNIQUE, message_id CHAR(36), payload TEXT, status VARCHAR(10) DEFAULT 'PENDING', log VARCHAR(200) DEFAULT '-')`);
  for (const kolom of ['kuota INT DEFAULT 0', "ttd VARCHAR(100) DEFAULT 'Ketua Panitia'"])
    try { await db.query('ALTER TABLE event ADD ' + kolom); } catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') throw e; }
  await db.query('CREATE TABLE IF NOT EXISTS panitia(username VARCHAR(50) PRIMARY KEY, salt CHAR(32), hash CHAR(64))');
  const salt = crypto.randomBytes(16).toString('hex');
  await db.query('INSERT IGNORE INTO panitia VALUES(?,?,?)', ['panitia', salt, hash(process.env.ADMIN_PASSWORD || 'panitia123', salt)]);
}
module.exports = { db, init, hash };
