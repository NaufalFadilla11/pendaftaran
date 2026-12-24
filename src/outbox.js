const { db } = require('./db');
const B = process.env.URL_SERTIFIKAT || 'http://127.0.0.1:4000';
const SECRET = process.env.CLIENT_SECRET || 'rahasia-eai';
// Pengiriman ke Sistem B (dipakai jalur sinkron dan worker antrean)
async function kirim(o) {
  let status = 'RETRY', log;
  try {
    const r = await fetch(B + '/api/sertifikat', { method: 'POST', body: o.payload, signal: AbortSignal.timeout(3000),
      headers: { 'Content-Type': 'application/json', 'X-Client-Secret': SECRET } });
    if (r.status === 201) { status = 'POSTED'; log = 'SUKSES 201'; }
    else if (r.status === 409) { status = 'POSTED'; log = 'DUPLIKAT 409 (tidak dibuat ulang)'; }
    else if (r.status === 401) { status = 'DITOLAK'; log = 'DITOLAK 401'; }
    else log = 'GAGAL ' + r.status;
  } catch { log = 'TERPUTUS'; }
  await db.query('UPDATE outbox SET status=?, log=? WHERE id=?', [status, log, o.id]);
}

function worker() {
  let sibuk = false;
  setInterval(async () => {
    if (sibuk) return; sibuk = true;
    try { const [q] = await db.query("SELECT * FROM outbox WHERE status IN ('PENDING','RETRY')"); for (const o of q) await kirim(o); }
    catch (e) { console.error(e.message); }
    sibuk = false;
  }, 5000);
}
module.exports = { kirim, worker, B };
