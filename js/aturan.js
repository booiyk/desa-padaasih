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
  const letters=['Domisili','Keterangan usaha','Pengantar','Keterangan tidak mampu','Lainnya'];
  const dimensions={
    'Usia':{child:'0–17 tahun',adult:'18–59 tahun',senior:'60 tahun ke atas'},
    'Pendidikan terakhir':{basic:'SD atau di bawahnya',middle:'SMP atau SMA',college:'Perguruan tinggi',otherEdu:'Lainnya / belum tercatat'},
    'Pekerjaan':{farm:'Pertanian',trade:'Usaha dan perdagangan',employee:'Pegawai',otherWork:'Lainnya / tidak bekerja'}
  };
  function copy(p){
    check(typeof p.slot==='string'&&/^[a-z0-9_-]{1,64}$/.test(p.slot));
    check(Number.isInteger(p.version)&&p.version>=0&&['publish','draft','withdraw'].includes(p.action));
    const draft=field(p.draft,'Teks',p.action==='withdraw'?0:1,1800);
    return {draft,action:p.action,slot:p.slot,version:p.version};
  }
  function ticket(p) {
    check(kinds.includes(p.kind) && [...areas,'Lainnya'].includes(p.area));
    const title = field(p.title, 'Judul', 3, 110), body = field(p.body, 'Uraian', 10, 1500);
    check(!/\d{16}/.test(title + ' ' + body), 'Jangan masukkan NIK atau nomor kartu.');
    const letter_type=p.kind==='Surat'?(p.letter_type||'Lainnya'):'';
    check(!letter_type||letters.includes(letter_type));
    return {kind:p.kind, area:p.area, title, body,letter_type};
  }
  function change(t, p, me) {
    const reply = t.status === 'Perlu perbaikan';
    check(reply ? me.id === t.owner : me.access !== 'warga', 'Akun ini tidak dapat mengubah status tersebut.');
    check(transitions[t.status].includes(p.status), 'Perubahan status tidak tersedia.');
    const note = field(p.note, 'Catatan', 5, 600);
    check(!/\d{16}/.test(note), 'Jangan masukkan NIK atau nomor kartu.');
    return {status:p.status, note, by:reply ? 'Pemohon' : 'Petugas', at:new Date().toISOString()};
  }
  function details(p) {
    const d=p.details||{},out={};
    const has=k=>d[k]!=null && d[k]!=='';
    function num(k,max,min=0,decimal=false){
      const v=Number(d[k]);
      check(has(k)&&['number','string'].includes(typeof d[k])&&String(d[k]).trim()!==''&&Number.isFinite(v)&&v>=min&&v<=max&&(decimal||Number.isInteger(v)),'Periksa angka dan batas isian.');
      out[k]=v;
    }
    if(p.kind==='Data desa'&&Object.values(dimensions).some(x=>Object.keys(x).some(has)))check(has('female'),'Masukkan rekap dasar penduduk.');
    if(p.kind==='Data desa'&&['female','male','families'].some(has)){
      check(p.day&&p.area&&p.url,'Lengkapi dusun, tanggal dan tautan sumber rekap.');
      for(const k of ['female','male','families'])num(k,10000000);
      for(const [label,fields] of Object.entries(dimensions)){
        const keys=Object.keys(fields);
        if(!keys.some(has))continue;
        check(keys.every(has),'Lengkapi semua kategori '+label+' atau kosongkan semuanya.');
        for(const k of keys)num(k,10000000);
        check(keys.reduce((n,k)=>n+out[k],0)===out.male+out.female,'Total '+label+' harus sama dengan jumlah penduduk.');
      }
      check(out.families<=out.female+out.male,'Jumlah keluarga melebihi penduduk.');
    }
    if(['Wisata','UMKM','Data desa','Pembangunan'].includes(p.kind)&&(has('lat')||has('lon'))){
      check(!has('female')&&p.area,'Pilih dusun. Pisahkan titik fasilitas dari rekap penduduk.');
      num('lat',90,-90,true);num('lon',180,-180,true);
    }
    if(p.kind==='Pembangunan'&&has('progress'))num('progress',100);
    if(['Pembangunan','Anggaran'].includes(p.kind)&&(has('plan')||has('spent'))){
      check(p.day,'Tanggal kegiatan diperlukan untuk laporan tahunan.');
      num('plan',99999999999999,1);num('spent',99999999999999);
    }
    return out;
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
    return {kind:p.kind, title, body, url, area, day, category, price, published, photo, details:details(p)};
  }
  globalThis.PadaasihRules = Object.freeze({copy,letters,dimensions,areas,kinds,sections,transitions,check,Invalid,ticket,post,change});
})();
