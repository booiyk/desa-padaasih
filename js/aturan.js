// Dipakai juga oleh server untuk validasi. Browser hanya membantu pengisian.
(() => {
  const areas = ['Hambawang', 'Pendeuy', 'Tenjolaut'];
  const kinds = ['Surat', 'Aduan', 'Informasi', 'Usaha'];
  const sections = ['Berita', 'Agenda', 'Pengumuman', 'Darurat', 'Galeri', 'Data desa', 'Perangkat', 'Anggaran', 'Pembangunan', 'Peraturan', 'Formulir', 'UMKM', 'Wisata'];
  const transitions = {
    Diterima: ['Diproses', 'Perlu perbaikan', 'Ditolak'],
    Diproses: ['Selesai', 'Perlu perbaikan', 'Ditolak'],
    'Perlu perbaikan': ['Diterima'], Selesai: [], Ditolak: []
  };
  class Invalid extends Error {}
  function check(ok, reason = 'Periksa kembali isian Anda.') {
    if (!ok) throw new Invalid(reason);
  }
  function field(value, name, min, max) {
    check(typeof value === 'string' && !value.includes('\0') && value.trim().length >= min && value.trim().length <= max,
      name + ' harus berisi ' + min + '–' + max + ' karakter.');
    return value.trim();
  }
  function ticket(p) {
    check(kinds.includes(p.kind) && [...areas,'Lainnya'].includes(p.area));
    const title = field(p.title, 'Judul', 3, 110), body = field(p.body, 'Uraian', 10, 1500);
    check(!/\d{16}/.test(title + ' ' + body), 'Jangan masukkan NIK atau nomor kartu.');
    return {kind:p.kind, area:p.area, title, body};
  }
  function change(t, p, me) {
    const reply = t.status === 'Perlu perbaikan';
    check(reply ? me.id === t.owner : me.access !== 'warga', 'Akun ini tidak dapat mengubah status tersebut.');
    check(transitions[t.status].includes(p.status), 'Perubahan status tidak tersedia.');
    const note = field(p.note, 'Catatan', 5, 600);
    check(!/\d{16}/.test(note), 'Jangan masukkan NIK atau nomor kartu.');
    return {status:p.status, note, by:reply ? 'Pemohon' : 'Petugas', at:new Date().toISOString()};
  }
  function post(p) {
    check(sections.includes(p.kind));
    const title = field(p.title,'Judul',3,110), body = field(p.body,'Keterangan',5,2200);
    const url = field(p.url ?? '', 'Tautan', 0, 1024);
    if (url) {
      let link;
      try { link = new URL(url); } catch {}
      check(link?.protocol === 'https:' && !link.username && !link.password && url.startsWith('https://'), 'Gunakan tautan HTTPS yang valid.');
    }
    const day = p.day || null;
    if (day) check(/^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day && day >= '1900-01-01', 'Tanggal tidak valid.');
    const published = p.published === true;
    if (published && ['Agenda','Darurat'].includes(p.kind)) check(day, 'Tanggal wajib diisi.');
    const photo=p.photo||'';
    check(typeof photo==='string' && (!photo || (photo.length<750000 && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(photo))), 'Ukuran atau format foto tidak sesuai.');
    if(published&&p.kind==='Galeri')check(url||photo,'Pilih foto atau tautan galeri.');
    if (published && ['Anggaran','Peraturan','Formulir'].includes(p.kind)) check(url, 'Sertakan tautan sumber atau dokumen.');
    const area = p.area || '';
    check([...areas,''].includes(area));
    const shop = p.kind === 'UMKM';
    const category = shop ? field(p.category ?? '', 'Kategori', 0, 50) : '';
    const price = shop && p.price !== '' && p.price != null ? Number(p.price) : null;
    check(price === null || (Number.isInteger(price) && price >= 0 && price <= 2147483647), 'Harga rupiah tidak valid.');
    if (published && shop) check(area && category, 'Pilih dusun dan isi kategori usaha.');
    return {kind:p.kind, title, body, url, area, day, category, price, published, photo};
  }
  globalThis.PadaasihRules = Object.freeze({areas,kinds,sections,transitions,check,Invalid,ticket,post,change});
})();
