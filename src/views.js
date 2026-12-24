const CSS = `@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap');
*{box-sizing:border-box}body{margin:0;font:15px/1.6 'Plus Jakarta Sans','Segoe UI',sans-serif;background:#f4f5fb;color:#161a33}
header{background:radial-gradient(circle at 85% -20%,#ff9d6c66,transparent 45%),radial-gradient(circle at 10% 120%,#2dd4bf55,transparent 45%),#1d1350;color:#fff;padding:48px 16px 90px;text-align:center}
header h1{margin:0 0 14px;font-size:clamp(1.8rem,5vw,2.8rem);font-weight:800;letter-spacing:-1px}header a{display:inline-block;color:#fff;text-decoration:none;margin:4px;padding:7px 18px;border-radius:30px;border:1px solid #ffffff55}header a:hover{background:#fff;color:#1d1350}
main{max-width:1040px;margin:-52px auto 48px;padding:0 16px}.card{background:#fff;border:1px solid #e6e7f2;border-radius:20px;padding:26px;margin-bottom:20px;box-shadow:0 18px 40px -22px #1d135055;overflow-x:auto}
h2{margin:0 0 16px;font-size:1.25rem}input,select{width:100%;padding:13px 15px;margin:0 0 12px;border:1.5px solid #dcdef0;border-radius:12px;font:inherit;background:#fafaff}
input:focus,select:focus{outline:3px solid #7c5cff44;border-color:#7c5cff}button{padding:10px 20px;border:0;border-radius:12px;background:linear-gradient(135deg,#7c5cff,#4f35d6);color:#fff;font:600 .92rem 'Plus Jakarta Sans','Segoe UI',sans-serif;cursor:pointer;transition:.15s}button:hover{filter:brightness(1.12);box-shadow:0 8px 18px -8px #4f35d6}
table{width:100%;border-collapse:collapse}th{color:#6b6f8c;font-size:.85rem}td,th{padding:13px 10px;border-bottom:1px solid #ececf6;text-align:left}tr:hover td{background:#f8f7ff}td form{display:inline}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.grid .card{margin:0;text-align:left;border-top:5px solid #7c5cff}.grid .card:nth-child(2){border-color:#22b573}.grid .card:nth-child(3){border-color:#f2a81d}.grid .card:nth-child(4){border-color:#e5484d}.grid b{display:block;font-size:2.1rem;font-weight:800}
details summary{cursor:pointer;margin:14px 0;font-weight:600}
.b{display:inline-block;padding:3px 12px;border-radius:30px;font-size:.75rem;font-weight:600;background:#eceefa}.POSTED,.HADIR{background:#d7f7e6;color:#0f6b41}.RETRY,.PENDING{background:#fff1c9;color:#7a5200}.DITOLAK{background:#ffe0e1;color:#a5161b}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const page = (judul, isi) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${judul}</title><style>${CSS}</style><header><h1>${judul}</h1><a href="/daftar">Pendaftaran</a><a href="/admin">Panel panitia</a></header><main>${isi}</main>`;
const tombol = (url, t) => `<form method="post" action="${url}" onsubmit="return confirm('${t}?')"><button>${t}</button></form>`;
const lencana = (k, t = k) => `<span class="b ${k}">${t}</span>`;
const isian = (e = {}) => `<input name="nama" placeholder="Nama event" value="${esc(e.nama)}" required><input name="tanggal" type="date" value="${esc(e.tanggal)}" required>
<input name="kuota" type="number" min="0" placeholder="Kuota (0 = tanpa batas)" value="${esc(e.kuota)}"><input name="ttd" placeholder="Nama penanda tangan" value="${esc(e.ttd)}" required>`;
module.exports = { page, esc, tombol, lencana, isian };
