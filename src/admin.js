const r = require('express').Router();
const crypto = require('crypto');
const { db, hash } = require('./db');
const { kirim, B } = require('./outbox');
const { page, esc, tombol, lencana, isian } = require('./views');
const wrap = f => (req, res, next) => f(req, res).catch(next);
const sesi = new Set();
const token = req => /(?:^|; )sesi=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];

r.get('/login', (req, res) => res.send(page('Login Panitia', `<style>header a{display:none}</style><div class="card" style="max-width:380px;margin:auto"><p>${req.query.gagal ? 'Username atau password salah.' : ''}</p><form method="post"><input name="username" placeholder="Username" required><input name="password" type="password" placeholder="Password" required><button>Masuk</button></form></div>`)));
r.post('/login', wrap(async (req, res) => {
  const [[u]] = await db.query('SELECT * FROM panitia WHERE username=?', [req.body.username]);
  if (!u || hash(String(req.body.password), u.salt) !== u.hash) return res.redirect('/admin/login?gagal=1');
  const t = crypto.randomBytes(24).toString('hex'); sesi.add(t);
  res.cookie('sesi', t, { httpOnly: true, sameSite: 'strict', secure: req.secure }).redirect('/admin');
}));
r.use((req, res, next) => sesi.has(token(req)) ? next() : res.redirect('/admin/login'));
r.post('/logout', (req, res) => { sesi.delete(token(req)); res.clearCookie('sesi').redirect('/admin/login'); });

r.get('/', wrap(async (req, res) => {
  const cari = String(req.query.cari || '');
  const hidup = await fetch(B + '/health', { signal: AbortSignal.timeout(1500) }).then(x => x.ok, () => false);
  const [stat] = await db.query('SELECT status, COUNT(*) n FROM outbox GROUP BY status');
  const n = (...k) => stat.filter(s => k.includes(s.status)).reduce((a, s) => a + s.n, 0);
  const [ev] = await db.query('SELECT * FROM event ORDER BY id DESC');
  const [rows] = await db.query('SELECT p.*, o.status, o.log, o.id oid FROM peserta p LEFT JOIN outbox o ON o.peserta_id=p.id WHERE p.nama LIKE ? OR p.email LIKE ? ORDER BY p.nama', [`%${cari}%`, `%${cari}%`]);
  const [[t]] = await db.query('SELECT COUNT(*) total, COALESCE(SUM(hadir),0) hadir FROM peserta');
  const [baru] = await db.query('SELECT p.nama, p.hadir, o.status, e.nama event FROM peserta p JOIN event e ON e.id=p.event_id LEFT JOIN outbox o ON o.peserta_id=p.id ORDER BY p.id DESC LIMIT 5');
  const stat4 = (ikon, warna, judul, angka, ket) => `<div class="st"><i style="background:${warna}">${ikon}</i><div>${judul}<b>${angka}</b><small>${ket}</small></div></div>`;
  const persen = t.total ? Math.round(t.hadir / t.total * 100) : 0;
  res.send(page('Panel Panitia', `<style>
body{background:#f4f6fb}body>header{display:none}body>main{max-width:none;margin:0;padding:0;}
.isi{padding:20px;min-width:0}.hero{background:linear-gradient(110deg,#1e2a78,#5257e0);color:#fff;border-radius:16px;padding:22px 24px 60px}.hero h2{margin:0}
.stats{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin:-42px 10px 20px}.st{background:#fff;border-radius:14px;padding:16px;display:flex;gap:12px;box-shadow:0 10px 25px -15px #1e2a7888}
.st i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal}.st b{display:block;font-size:1.7rem;line-height:1.3}
.dua{display:grid;gap:18px;grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:start}.card{border-radius:14px;padding:20px}
.alur{display:flex;justify-content:space-between;text-align:center;font-size:.78rem;gap:4px}.alur span{display:block;font-size:1.6rem}
.sert{border:6px double #c9a23f;outline:5px solid #1e2a78;margin:18px 6px;padding:20px;text-align:center;font-family:Georgia,serif;color:#1e2a78}
.baris{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid #eceef6}
@media(max-width:900px){.dua{grid-template-columns:minmax(0,1fr)}}</style>
<div class="isi"><div style="text-align:right;margin-bottom:10px">${tombol('/admin/logout', 'Keluar')}</div><form><input name="cari" placeholder="Cari nama atau email peserta, lalu tekan Enter" value="${esc(cari)}"></form>
<div class="hero"><h2>Sistem Terintegrasi: Pendaftaran Event &amp; Penerbitan Sertifikat Otomatis</h2>Sistem Sertifikat: ${hidup ? 'tersambung' : 'tidak tersambung'}</div>
<div class="stats">${stat4('▦', '#5b54e8', 'Total event', ev.length, ev.filter(e => !e.ditutup).length + ' masih dibuka')}${stat4('☺', '#2f7ae5', 'Total pendaftar', t.total, 'peserta')}${stat4('✓', '#129a7d', 'Kehadiran', persen + '%', t.hadir + ' hadir')}${stat4('★', '#e9a11c', 'Sertifikat terbit', n('POSTED'), n('PENDING', 'RETRY') + ' antre, ' + n('DITOLAK') + ' ditolak')}</div>
<div class="dua"><div>
<div class="card" id="kelola"><h2>Tambah event</h2><form method="post" action="/admin/event">${isian()}<button>Tambah event</button></form></div>
<div id="peserta"><div class="card"><h2>Daftarkan peserta</h2><p><b>${esc(req.query.pesan)}</b></p><form method="post" action="/admin/peserta"><select name="event_id" required>${ev.filter(e => !e.ditutup).map(e => `<option value="${e.id}">${esc(e.nama)}</option>`).join('')}</select><input name="nama" placeholder="Nama lengkap" required maxlength="100"><input name="email" type="email" placeholder="Email" required><button>Daftarkan</button></form></div>${ev.map(e => `<div class="card"><h2>${esc(e.nama)} <small>${e.tanggal}</small> ${lencana(e.ditutup ? 'DITOLAK' : 'HADIR', e.ditutup ? 'Ditutup' : 'Dibuka')}</h2>
<table><tr><th>Peserta<th>Status<th>Log<th>Aksi</tr>${rows.filter(p => p.event_id === e.id).map(p => `<tr><td>${esc(p.nama)}<br><small>${esc(p.email)}</small><td>${lencana(p.status || (p.hadir ? 'HADIR' : 'TERDAFTAR'))}<td>${esc(p.log || '-')}<td>${p.oid ? tombol('/admin/ulang/' + p.oid, 'Kirim ulang') : (!e.ditutup && !p.hadir ? tombol('/admin/hadir/' + p.id, 'Tandai hadir') : '') + ' ' + tombol('/admin/peserta/hapus/' + p.id, 'Hapus')}</tr>`).join('')}</table>
<details><summary>Ubah event</summary><form method="post" action="/admin/event/${e.id}">${isian(e)}<button>Simpan perubahan</button></form></details>
${e.ditutup ? '' : tombol('/admin/tutup/' + e.id, 'Tutup event dan terbitkan sertifikat')} ${tombol('/admin/event/hapus/' + e.id, 'Hapus event')}</div>`).join('')}</div></div>
<div><div class="card" id="terbit"><h2>Penerbitan sertifikat otomatis</h2><div class="alur"><div><span>📝</span>Pendaftaran</div>→<div><span>✅</span>Presensi</div>→<div><span>🔒</span>Tutup event</div>→<div><span>📜</span>Sertifikat</div></div>
<div class="sert"><h2>SERTIFIKAT</h2>diberikan kepada<h3>[Nama Peserta]</h3>[Nama Event]</div></div>
<div class="card"><h2>Peserta terbaru</h2>${baru.map(p => `<div class="baris"><div>${esc(p.nama)}<br><small>${esc(p.event)}</small></div><div>${p.status === 'POSTED' ? lencana('POSTED', 'Sertifikat terbit') : p.hadir ? lencana('HADIR', 'Hadir') : lencana('', 'Terdaftar')}</div></div>`).join('') || 'Belum ada peserta.'}</div></div></div></div>`));
}));
const data = b => [b.nama, b.tanggal, Math.max(0, parseInt(b.kuota) || 0), b.ttd];
const aksi = (url, f) => r.post(url, wrap(async (req, res) => { await f(req); res.redirect('/admin'); }));
aksi('/event', q => db.query('INSERT INTO event(nama,tanggal,kuota,ttd) VALUES(?,?,?,?)', data(q.body)));
aksi('/event/:id', q => db.query('UPDATE event SET nama=?,tanggal=?,kuota=?,ttd=? WHERE id=?', [...data(q.body), q.params.id]));
aksi('/event/hapus/:id', async q => {
  await db.query('DELETE o, p FROM peserta p LEFT JOIN outbox o ON o.peserta_id=p.id WHERE p.event_id=?', [q.params.id]);
  await db.query('DELETE FROM event WHERE id=?', [q.params.id]);
});
aksi('/peserta/hapus/:id', q => db.query('DELETE FROM peserta WHERE id=? AND id NOT IN (SELECT peserta_id FROM outbox)', [q.params.id]));
r.post('/peserta', wrap(async (req, res) => {
  const { event_id, nama, email } = req.body;
  let pesan = 'Data belum lengkap';
  if (event_id && nama?.trim() && email) {
    const [[e]] = await db.query('SELECT kuota, (SELECT COUNT(*) FROM peserta WHERE event_id=event.id) n FROM event WHERE id=? AND ditutup=0', [event_id]);
    if (!e) pesan = 'Event sudah ditutup';
    else if (e.kuota && e.n >= e.kuota) pesan = 'Kuota sudah penuh';
    else {
      const [x] = await db.query('INSERT IGNORE INTO peserta(event_id,nama,email) VALUES(?,?,?)', [event_id, nama.trim(), email]);
      pesan = x.affectedRows ? 'Pendaftaran berhasil' : 'Email sudah terdaftar';
    }
  }
  res.redirect('/admin?pesan=' + encodeURIComponent(pesan) + '#peserta');
}));
aksi('/hadir/:id', q => db.query('UPDATE peserta p JOIN event e ON e.id=p.event_id SET p.hadir=1 WHERE p.id=? AND e.ditutup=0', [q.params.id]));
aksi('/ulang/:id', async q => { const [[o]] = await db.query('SELECT * FROM outbox WHERE id=?', [q.params.id]); if (o) await kirim(o); });
r.post('/tutup/:id', wrap(async (req, res) => {
  const c = await db.getConnection(); const antre = [];
  try { // Transactional outbox: penutupan event dan semua pesan disimpan bersamaan
    await c.beginTransaction();
    const [u] = await c.query('UPDATE event SET ditutup=1 WHERE id=? AND ditutup=0', [req.params.id]);
    if (u.affectedRows) {
      const [hadir] = await c.query('SELECT p.id, p.nama, p.email, e.nama event, e.tanggal, e.ttd FROM peserta p JOIN event e ON e.id=p.event_id WHERE e.id=? AND p.hadir=1', [req.params.id]);
      for (const p of hadir) {
        const message_id = crypto.randomUUID();
        const payload = JSON.stringify({ message_id, peserta_id: p.id, nama: p.nama, email: p.email, event: p.event, tanggal: p.tanggal, ttd: p.ttd });
        const [r] = await c.query('INSERT INTO outbox(peserta_id,message_id,payload) VALUES(?,?,?)', [p.id, message_id, payload]);
        antre.push({ id: r.insertId, payload });
      }
    }
    await c.commit();
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
  for (const o of antre) await kirim(o);
  res.redirect('/admin');
}));
module.exports = r;