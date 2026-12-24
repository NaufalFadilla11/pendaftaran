const express = require('express');
const { db, init } = require('./src/db');
const { worker } = require('./src/outbox');
const { page, esc } = require('./src/views');
const app = express();
app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: false }));
const wrap = f => (req, res, next) => f(req, res).catch(next);

// Halaman utama langsung ke panel panitia (diarahkan ke login jika belum masuk)
app.get('/', (req, res) => res.redirect('/admin'));

// Form pendaftaran peserta
app.get('/daftar', wrap(async (req, res) => {
  const [ev] = await db.query('SELECT * FROM event WHERE ditutup=0 ORDER BY tanggal');
  res.send(page('Daftar Event', `<div class="card" style="max-width:520px;margin:auto"><h2>Formulir pendaftaran</h2><p><b>${esc(req.query.pesan)}</b></p>${ev.length ? `<form method="post" action="/daftar">
<select name="event_id" required>${ev.map(e => `<option value="${e.id}">${esc(e.nama)} (${e.tanggal})</option>`).join('')}</select>
<input name="nama" placeholder="Nama lengkap" required maxlength="100"><input name="email" type="email" placeholder="Email" required><button>Daftar sekarang</button></form>` : '<p>Belum ada event yang dibuka.</p>'}</div>`));
}));

app.post('/daftar', wrap(async (req, res) => {
  const { event_id, nama, email } = req.body;
  const balas = p => res.redirect('/daftar?pesan=' + encodeURIComponent(p));
  if (!event_id || !nama?.trim() || !email) return balas('Data belum lengkap');
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [[e]] = await c.query('SELECT * FROM event WHERE id=? AND ditutup=0 FOR UPDATE', [event_id]);
    const [[j]] = await c.query('SELECT COUNT(*) n FROM peserta WHERE event_id=?', [event_id]);
    let pesan = 'Event sudah ditutup';
    if (e && e.kuota && j.n >= e.kuota) pesan = 'Kuota sudah penuh';
    else if (e) {
      const [r] = await c.query('INSERT IGNORE INTO peserta(event_id,nama,email) VALUES(?,?,?)', [event_id, nama.trim(), email]);
      pesan = r.affectedRows ? 'Pendaftaran berhasil' : 'Email sudah terdaftar';
    }
    await c.commit(); balas(pesan);
  } catch (err) { await c.rollback(); throw err; } finally { c.release(); }
}));

app.use('/admin', require('./src/admin'));
init().then(() => { app.listen(process.env.PORT || 3000, () => console.log('Sistem Pendaftaran berjalan di http://localhost:3000')); worker(); })
  .catch(e => { console.error('Gagal terhubung ke MySQL:', e.message); process.exit(1); });
