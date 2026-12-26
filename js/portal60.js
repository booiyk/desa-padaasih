(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const R = window.PadaasihRules, dlg = $('#portal'), panel = $('#p-isi');
  if (!R || !dlg?.showModal) return;
  const hosted = $('meta[name=portal]')?.content === 'hosted';
  const local = hosted || $('meta[name=portal]')?.content === 'lokal';
  const demo = $('meta[name=portal]')?.content === 'demo' || location.protocol === 'file:';
  const enabled = local || demo;
  const mode = hosted ? 'Uji database jarak jauh' : local ? 'Uji lokal' : demo ? 'Simulasi offline' : 'Panduan';
  const warning = hosted ? 'Data disimpan di server jarak jauh. Gunakan hanya data contoh.' : local ? 'Hanya di komputer ini. Gunakan data contoh. Tidak ada pengiriman ke kantor desa.'
    : demo ? 'Simulasi tanpa pengiriman. Gunakan data contoh. Semua perubahan hilang saat halaman dimuat ulang.'
    : 'Pelayanan online belum aktif. Anda bisa menyiapkan formulir dan menghubungi kantor desa.';
  const visitor = {id:'demo-a',username:'warga_contoh',access:'warga'};
  const manager = {id:'demo-b',username:'admin_contoh',access:'admin'};
  const memory = {copy:[],editorial:[],me:visitor,posts:[],tickets:[],accounts:[visitor,manager],audit:[]};
  let state = {me:null,posts:[],tickets:[],accounts:[],audit:[]};
  let current = 'home', target = 'home', pending = false, record, flash = '', selected = 'Surat';
  const staff = () => ['admin','petugas'].includes(state.me?.access);
  const admin = () => state.me?.access==='admin';
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp = v => new Date(v).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'})+' WIB';
  const date = v => new Date(v+'T12:00:00+07:00').toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'});
  const today = () => new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  const publicPosts = () => state.posts.filter(p=>p.published && (!['Agenda','Darurat'].includes(p.kind)||p.day>=today()));
  const button = (label,go,primary=false,id='') => `<button type="button" class="p-btn ${primary?'p-main':''}" data-go="${go}" data-id="${esc(id)}">${esc(label)}</button>`;
  const submit = title => `<button class="p-btn p-main" type="submit">${esc(title)}</button>`;
  const row = (...items) => `<div class="p-row">${items.join('')}</div>`;
  const link = (text,url) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
  const jump = (text,id) => `<a href="#${id}" data-jump>${esc(text)}</a>`;
  const options = (list,value) => list.map(v=>`<option${v===value?' selected':''}>${esc(v)}</option>`).join('');
  const choose = (name,label,list,value,any) => `<label>${label}<select name="${name}">${any?`<option value="">${any}</option>`:''}${options(list,value)}</select></label>`;
  const field = (name,label,value='',attrs='') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const area = (name,label,value,min,max) => `<label>${label}<textarea name="${name}" required minlength="${min}" maxlength="${max}">${esc(value)}</textarea></label>`;
  const badge = label => `<span class="p-lencana">${esc(label)}</span>`;
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'demo-'+Math.random().toString(36).slice(2);
  // Hanya berkas pratinjau. Data di memori tidak disinkronkan ke server.
  function simulate(path,p) {
    const me=memory.me, now=new Date().toISOString(), id=uid();
    if (path==='state') return {...memory,posts:memory.posts.filter(x=>x.published || me.access==='admin')};
    if (path==='switch') {memory.me=me===visitor?manager:visitor;return {};}
    let label, key, result={};
    if(path==='editorial'&&me===manager){
      const v=R.copy(p),old=memory.editorial.find(x=>x.slot===v.slot);
      const live=v.action==='draft'?old?.live||'':v.action==='publish'?v.draft:'';
      memory.editorial=[{...v,live,version:v.version+1},...memory.editorial.filter(x=>x.slot!==v.slot)];
      memory.copy=memory.editorial.filter(x=>x.live).map(x=>({slot:x.slot,content:x.live}));
      memory.audit.unshift({action:v.action,target:v.slot,at:now,username:me.username});return {};
    }
    if(path==='rate'){
      const t=memory.tickets.find(x=>x.id===p.id&&x.owner===me.id&&x.status==='Selesai'&&!x.rating);
      R.check(t&&[1,2,3,4,5].includes(p.rating));t.rating=p.rating;t.version++;return {};
    }
    if(path==='review'&&me===manager){
      const t=memory.tickets.find(x=>x.id===p.id&&x.kind==='Surat'&&x.status==='Selesai'&&!x.reviewed_at);
      R.check(t);t.reviewed_at=now;t.version++;label='Persetujuan latihan';key=t.code;
    }else if(path==='ticket') {
      const code='UJI-'+id.slice(0,8).toUpperCase();
      if(p.visit)R.check(!memory.tickets.some(t=>t.owner===me.id&&t.loket&&active(t)),'Anda masih punya antrean aktif.');
      const loket=p.visit?memory.tickets.filter(x=>x.loket).length+1:null;
      memory.tickets.unshift({...R.ticket(p),loket,bukti:p.bukti,has_bukti:!!p.bukti,id,owner:me.id,created:now,status:'Diterima',history:[],code,version:1});
      label='Permohonan baru';key=code;result={code,loket};
    } else if(path==='change') {
      const t=memory.tickets.find(x=>x.id===p.id);
      const event=R.change(t,p,me);
      t.history.push(event);t.status=event.status;t.version++;
      label=t.status;key=t.code;
    } else if(path==='post' && me===manager) {
      const item={...R.post(p),id:p.id||id,version:(p.version||0)+1};
      memory.posts=[item,...memory.posts.filter(x=>x.id!==p.id)];
      label=item.published?'Terbit':'Draf';key=item.title;
    } else if(path==='remove' && me===manager) {
      memory.posts=memory.posts.filter(x=>x.id!==p.id||x.published);label='Hapus draf';key=p.id;
    } else throw Error('Tidak tersedia dalam simulasi.');
    memory.audit.unshift({action:label,target:key,username:me.username,at:now});
    return result;
  }
  async function api(path,p) {
    if (demo) return simulate(path,p);
    if (!local) throw Error('Server lokal belum diaktifkan.');
    const response=await fetch('/api/'+path,p?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)}:{cache:'no-store'});
    const value=await response.json();
    if(!response.ok) throw Error(value.error);
    return value;
  }
  function announce(error) {
    $('#p-error').textContent=error?.message || 'Tidak bisa menghubungi server lokal.';
  }
  async function run(task) {
    if(pending) return;
    pending=true;
    $('#p-error').textContent='';
    dlg.setAttribute('aria-busy','true');
    try { await task(); } catch(e) { announce(e); }
    finally {pending=false;dlg.removeAttribute('aria-busy');}
  }
  const source=p=>p.has_photo?'/api/photo/'+p.id+'/'+p.version:p.photo;
  function card(p) {
    const label=({UMKM:'Kontak penjual',Galeri:'Buka foto',Anggaran:'Buka dokumen',Formulir:'Buka formulir'})[p.kind]||'Buka sumber';
    return `<article>${badge(p.kind)} ${esc([p.area,p.category].filter(Boolean).join(' · '))}
      <h3>${esc(p.title)}</h3>${p.day?`<time>${p.kind==='Darurat'?'Berlaku sampai ':''}${date(p.day)}</time>`:''}
      ${!light&&source(p)?'<img class="pa-photo" loading="lazy" alt="'+esc(p.title)+'" src="'+esc(source(p))+'">':''}
      <p>${esc(p.body)}</p>${p.price!=null?`<p><strong>Rp${p.price.toLocaleString('id-ID')}</strong></p>`:''}
      ${p.url?link(label,p.url):''}
      ${current==='shops'?row(button('Tambah ke daftar','add',true,p.id)):''}</article>`;
  }
  async function refresh() {
    if(enabled){state=await api(demo?'state':'list');snapshot=local?JSON.stringify(await api('updates')):'';notice.hidden=true;}
    if(local)connectEvents();
    applyCopy();if(su)translate();showReminder();
    $('#p-kabar').innerHTML=publicPosts().filter(p=>['Pengumuman','Darurat'].includes(p.kind)).sort((a,b)=>a.kind.localeCompare(b.kind)).map(p=>
      `<button class="${p.kind==='Darurat'?'darurat':''}" data-open="news"><strong>${p.kind}</strong> · ${esc(p.title)} ↗</button>`).join('');
  }
  let page=0, snapshot='', month=today().slice(0,7), layer='Wisata';
  function report() {
    const list=state.tickets.filter(t=>new Date(Date.parse(t.created)+25200000).toISOString().startsWith(month));
    const chart=keys=>keys.map(k=>{
      const n=list.filter(t=>[t.status,t.kind,t.area].includes(k)).length;
      return '<div class="stat"><span>'+k+'</span><meter min="0" max="'+(list.length||1)+'" value="'+n+'" aria-label="'+k+'"></meter><strong>'+n+'</strong></div>';
    }).join('');
    return field('month','Bulan masuk • WIB',month,'type="month"')+
      '<article><h3>'+list.length+' permohonan</h3>'+chart(Object.keys(R.transitions))+'</article><article><h3>Jenis layanan</h3>'+chart(R.kinds)+'</article><article><h3>Asal permohonan</h3>'+chart([...R.areas,'Lainnya'])+'</article>'+row(button('Cetak laporan / PDF','print',true));
  }
  function letter(t) {
    const number=refNo(t);
    const qr=qrcode(0,'M');qr.addData(number);qr.make();
    return '<article class="surat"><strong>DESA PADAASIH · SIMULASI</strong><h3>Permohonan surat · '+esc(t.letter_type||'Lainnya')+'</h3><p>'+number+'</p><p>Dicatat pada '+stamp(t.created)+'<br>Dusun '+esc(t.area)+'</p><h3>'+esc(t.title)+'</h3><p>'+esc(t.body)+'</p><p>Status terakhir · '+esc(t.status)+'</p>'+(t.reviewed_at?'<p>Persetujuan admin lokal · '+stamp(t.reviewed_at)+'</p>':'<p>Belum disetujui admin lokal.</p>')+qr.createSvgTag(4,16)+'<p>Salin nomor hasil pindai ke Cek nomor di Ruang warga. Kode ini hanya mencocokkan nomor dan versi pada akun yang berhak.</p><strong>LATIHAN • TIDAK BERLAKU RESMI</strong></article>'+row(button('Cetak / Simpan PDF','print',true),button('Tiket saya','tickets'));
  }
  const fmt=n=>n.toLocaleString('id-ID');
  let period='',year='',group='Anggaran',light=false;
  const cart=new Map();
  function downloadData(name,data,type){
    const url=URL.createObjectURL(new Blob([data],{type}));
    const a=document.createElement('a');a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function summary(label,n,unit=''){
    return '<div class="v-metric'+(String(n).startsWith('Rp')?' money':'')+'"><small>'+label+'</small><strong>'+esc(n)+'</strong>'+esc(unit)+'</div>';
  }
  const active=t=>!['Selesai','Ditolak'].includes(t.status);
  const number=t=>'A–'+String(t.loket).padStart(3,'0');
  function loket(){
    const waiting=state.tickets.filter(t=>t.loket&&active(t)).sort((a,b)=>a.loket-b.loket);
    return '<p>Simulasi kunjungan. Nomor tetap sampai permohonan selesai atau ditolak. Satu antrean aktif per akun.</p>'+
      row(button('Ambil antrean','visit',true),button('Perbarui','reload'))+
      (waiting.map(t=>'<article><h3>'+number(t)+' · '+esc(t.kind)+'</h3>'+badge(t.status)+' '+esc(t.code)+'<time>'+stamp(t.created)+'</time>'+row(button('Buka permohonan','lookup',false,t.id))+'</article>').join('')||'<p>Belum ada antrean aktif.</p>');
  }
  function dash(){
    const list=state.tickets,done=list.filter(t=>t.status==='Selesai');
    const score=list.filter(t=>t.rating);
    const hours=done.map(t=>(Date.parse(t.history.at(-1)?.at)-Date.parse(t.created))/36e5).filter(Number.isFinite);
    const average=l=>l.length?(l.reduce((a,b)=>a+b,0)/l.length).toLocaleString('id-ID',{maximumFractionDigits:1}):'—';
    return '<div class="v-summary">'+summary('Masih terbuka',list.filter(t=>!['Selesai','Ditolak'].includes(t.status)).length)+summary('Selesai',done.length)+summary('Rata-rata selesai',average(hours),' jam')+summary('Kepuasan',average(score.map(x=>x.rating)),' / 5 · '+score.length+' respons')+'</div>'+
      row(button('Loket kunjungan','loket'),button('Antrean layanan','tickets',true),button('Laporan per bulan','report'),button('Unduh CSV','csv'))+
      '<article><h3>Permohonan masuk • 7 hari WIB</h3>'+week().map(x=>bar(x[0].slice(5),x[1],list.length)).join('')+'</article>'+
      '<article><h3>Permohonan aktif</h3>'+R.kinds.map(k=>bar(k,list.filter(t=>active(t)&&t.kind===k).length,list.filter(active).length)).join('')+'</article>'+
      '<h3>Perlu perhatian</h3>'+list.filter(t=>['Diterima','Perlu perbaikan'].includes(t.status)).slice(-5).reverse().map(t=>'<article>'+badge(t.status)+' '+esc(t.code)+' · '+t.kind+'<time>'+stamp(t.created)+'</time></article>').join('')+row(button('Perbarui','reload'));
  }
  function week(){
    return Array.from({length:7},(_,i)=>{
      const day=new Date(Date.parse(today())-(6-i)*86400000).toISOString().slice(0,10);
      return [day,state.tickets.filter(t=>new Date(Date.parse(t.created)+25200000).toISOString().startsWith(day)).length];
    });
  }
  function bar(label,n,max){
    return '<div class="stat"><span>'+esc(label)+'</span><meter aria-label="'+esc(label)+'" max="'+Math.max(1,max)+'" value="'+n+'"></meter><strong>'+fmt(n)+'</strong></div>';
  }
  const totals=(xs,k)=>xs.reduce((sum,x)=>sum+(x.details?.[k]||0),0);
  // Simpan simpul teks asli agar tautan sumber dan tombol tetap bekerja.
  const slots=new Map();
  function editable(key,label,node){
    const text=node&&[...node.childNodes].find(x=>x.nodeType===3&&x.data.trim().length>1);
    if(text)slots.set(key,{label,text,initial:text.data});
  }
  editable('intro','Pengantar profil',$('#profil-lengkap > p'));
  document.querySelectorAll('#profil-lengkap dl dd').forEach((el,i)=>editable('profil_'+i,'Profil · '+el.previousElementSibling.textContent,el));
  document.querySelectorAll('#perhentian li').forEach((el,i)=>editable('wisata_'+i,'Wisata · '+el.querySelector('h3').textContent,el.querySelector('p:last-child')));
  document.querySelectorAll('#panduan details p').forEach((el,i)=>editable('faq_'+i,'Panduan · '+el.closest('details').querySelector('summary').textContent,el));
  document.querySelectorAll('#rel-kabar .kabar h3').forEach((el,i)=>editable('kabar_'+i,'Berita '+(i+1),el));
  document.querySelectorAll('#produk .pos:not(.ajak)').forEach((el,i)=>editable('produk_'+i,'Produk '+(i+1),el.querySelector('h3')));
  editable('alamat','Alamat kantor',$('#kontak h2 + p'));
  const description={Hambawang:'Kantor desa dan perhentian rumah panggung berada di Hambawang.',Pendeuy:'Pilih kategori untuk melihat layanan dan usaha yang sudah terdata di Pendeuy.',Tenjolaut:'Jalur wisata mencakup pohon bungur dan Pasir Putih di Blok Jukut.'};
  R.areas.forEach((a,i)=>slots.set('dusun_'+i,{label:'Dusun · '+a,initial:description[a]}));
  let slot='intro',district=R.areas[0],category='',zoom=1;
  function applyCopy(){
    for(const [key,item] of slots){
      const value=state.copy?.find(x=>x.slot===key)?.content||item.initial;
      if(item.text){
        if(item.text.data.trim()!==value.trim())item.text.data=value.trim()+' ';
      }
      else description[R.areas[Number(key.slice(-1))]]=value;
    }
  }
  function cms(){
    const item=slots.get(slot),saved=state.editorial?.find(x=>x.slot===slot);
    return '<form data-action="editorial"><label>Bagian halaman<select name="slot">'+[...slots].map(([k,v])=>'<option value="'+k+'" '+(k===slot?'selected':'')+'>'+esc(v.label)+'</option>').join('')+'</select></label>'+
      '<article><small>Sedang tampil · revisi '+(saved?.version||0)+'</small><p>'+esc(saved?.live||item.initial)+'</p></article>'+
      area('draft','Teks baru',saved?.draft??item.initial.trim(),1,1800)+
      '<p><small>Periksa angka dan sumber. Tautan referensi tetap dipertahankan. Penarikan mengembalikan teks awal.</small></p>'+
      '<div class="p-row"><button class="p-btn" name="action" value="draft">Simpan draf</button><button class="p-btn p-main" name="action" value="publish">Terbitkan lokal</button>'+
      (saved?.live?'<button class="p-btn" name="action" value="withdraw">Tarik terbitan</button>':'')+'</div></form>';
  }
  const allKeys=Object.values(R.dimensions).flatMap(x=>Object.keys(x));
  function demographicFields(p){
    return Object.entries(R.dimensions).map(([label,keys])=>'<details><summary>'+label+'</summary><p>Lengkapi seluruh kelompok hingga jumlahnya sama dengan penduduk, atau biarkan semuanya kosong.</p><div class="p-set">'+Object.entries(keys).map(([key,name])=>field(key,name,p.details?.[key],'type="number" min="0" max="10000000"')).join('')+'</div></details>').join('');
  }
  function breakdown(list){
    return Object.entries(R.dimensions).map(([label,fields])=>{
      const subset=list.filter(x=>x.details?.[Object.keys(fields)[0]]!=null);
      if(!subset.length)return '';
      const total=totals(subset,'male')+totals(subset,'female');
      return '<article><h3>'+label+'</h3><small>'+esc(subset.map(x=>x.area).join(', '))+' · '+fmt(total)+' jiwa</small>'+Object.entries(fields).map(([k,name])=>bar(name,totals(subset,k),total)).join('')+'</article>';
    }).join('');
  }
  const fieldsArt='<svg class="terraces" viewBox="0 0 580 108" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="455" cy="50" r="34" fill="#ffd181"/><path fill="#528975" d="M0 58Q40 59 122 35T270 50L351 24 460 68 532 38 580 19V108H0Z"/><path fill="#85b88a" d="M0 41Q116 99 292 67T580 51V108H0Z"/><path fill="#305f50" d="M0 84Q165 35 357 86T580 68V108H0Z"/><g fill="none" stroke="#e4e9ac" stroke-width="2"><path d="M0 92Q143 45 314 85T580 86M0 103Q149 59 315 95T580 96M248 76Q447 33 580 65M289 80Q442 44 580 74"/></g><g fill="#163f38"><path d="M337 73V54H379V70ZM325 56L348 37H369L391 56Z"/><path fill="#f3d496" d="M348 64V57H355V64Z"/><path d="M410 67V29H414V67M411 30Q393 24 392 43L410 32Q395 41 408 49L413 34Q424 35 432 45Q432 23 411 30M214 70V40H217V72M216 44Q204 31 194 54L215 46Q222 46 230 56Q229 40 216 44"/></g><path class="birds" d="M92 20q6 -5 12 0q6 -6 12 -1m11 10q5 -5 10 0q5 -5 9 -1" fill="none" stroke="#fff4ce" stroke-width="2" stroke-linecap="round"/></svg>';
  function village(){
    const entries=publicPosts().filter(x=>x.area===district);
    const stats=entries.filter(x=>x.details?.female!=null).sort((a,b)=>b.day.localeCompare(a.day))[0];
    const locations=entries.filter(x=>x.details?.lat!=null);
    const filtered=entries.filter(x=>x.details?.female==null&&(!category||category===x.kind));
    return '<div class="district-banner"><small>DESA PADAASIH</small><h3>'+district+'</h3><p>'+esc(description[district])+'</p>'+fieldsArt+'</div>'+
      choose('district','Pilih dusun',R.areas,district)+
      '<div class="v-summary">'+summary('Titik publik',locations.length)+summary('Usaha',entries.filter(x=>x.kind==='UMKM').length)+'</div>'+
      (stats?'<article><h3>'+fmt(stats.details.male+stats.details.female)+' penduduk</h3>'+date(stats.day)+' · '+link('Sumber',stats.url)+'</article>'+breakdown([stats]):'<p>Rekap penduduk dusun belum tersedia.</p>')+
      (locations.length?geo(locations):'')+
      choose('districtKind','Lihat terbitan',[...new Set(entries.filter(x=>x.details?.female==null).map(x=>x.kind))],category,'Semua kategori')+
      (filtered.map(card).join('')||'<p>Belum ada terbitan untuk pilihan ini.</p>')+row(button('Peta seluruh desa','map'));
  }
  function guideLetter(){
    const kind=$('#portal [name=letter_type]').value;
    $('#guide-letter').textContent=({
      Domisili:'Jelaskan tujuan keterangan domisili. Tanyakan ke petugas apakah pengantar RT diperlukan.',
      'Keterangan usaha':'Sebutkan bidang usaha contoh dan dusun kegiatan. Hindari alamat pribadi.',
      Pengantar:'Sebutkan instansi tujuan dan keperluan pengantar.',
      'Keterangan tidak mampu':'Sebutkan tujuan permohonan. Jangan sertakan data penghasilan atau identitas.',
      Lainnya:'Sebutkan jenis surat dan tujuan penggunaannya.'
    })[kind];
  }
  const refNo=t=>'LATIHAN/'+t.code+'/'+(t.version-(t.rating?1:0));
  function population(){
    const data=publicPosts().filter(x=>x.details?.female!=null);
    const dates=[...new Set(data.map(x=>x.day))].sort().reverse();
    if(!dates.includes(period))period=dates[0];
    const list=data.filter(x=>x.day===period),f=list.length?totals(list,'female'):1749,m=list.length?totals(list,'male'):1727;
    return (dates.length?choose('period','Tanggal rekap',dates,period)+'<p>Cakupan '+list.length+' dari 3 dusun. Angka hanya mencakup dusun yang melapor pada tanggal ini.</p>':'<p>Rekap desa dari Pemkab Sumedang. Tahun pendataan tidak dicantumkan. '+link('Sumber penduduk','https://e-officedesa.sumedangkab.go.id/dashboard_simpatik/kecamatan/50')+'</p>')+
      '<div class="v-summary">'+summary('Penduduk',fmt(f+m),' jiwa')+summary('Keluarga',list.length?fmt(totals(list,'families')):'Belum tersedia')+'</div><article>'+bar('Perempuan',f,m+f)+bar('Laki-laki',m,m+f)+'</article>'+
      breakdown(list)+list.map(x=>'<article><h3>'+x.area+'</h3>'+bar('Perempuan',x.details.female,f+m)+bar('Laki-laki',x.details.male,f+m)+'<p>'+fmt(x.details.families)+' keluarga · '+link('Sumber',x.url)+'</p></article>').join('')+
      row(button('Cetak rekap','print'),staff()?button('Input rekap','census',true):button('Minta informasi','info'));
  }
  function finance(){
    const list=publicPosts().filter(p=>['Anggaran','Pembangunan'].includes(p.kind));
    const years=[...new Set(list.map(x=>x.day?.slice(0,4)||'Tanpa tahun'))].sort().reverse();
    if(!years.includes(year))year=years[0];
    const visible=list.filter(x=>(x.day?.slice(0,4)||'Tanpa tahun')===year);
    if(!visible.some(x=>x.kind===group))group=visible[0]?.kind||'Anggaran';
    const matching=visible.filter(x=>x.kind===group);
    const valid=matching.filter(x=>x.details?.plan);
    const amount=key=>valid.reduce((n,x)=>n+BigInt(x.details[key]),0n);
    const chart=valid.length?'<article><h3>Realisasi per kegiatan</h3>'+valid.map(x=>bar(x.title,Math.round(Number(x.details.spent)*100/Number(x.details.plan)),100)).join('')+'<small>Persen terhadap pagu masing-masing kegiatan</small></article>':'';
    return (list.length?'<div class="p-set">'+choose('year','Tahun',years,year)+choose('group','Kelompok',[...new Set(visible.map(x=>x.kind))],group)+'</div>':'')+
      (valid.length?'<div class="v-summary">'+summary('Pagu','Rp'+fmt(amount('plan')))+summary('Realisasi','Rp'+fmt(amount('spent')))+'</div><small>Jumlah dari '+valid.length+' entri berangka terstruktur dalam kelompok ini. Anggaran dan proyek dihitung terpisah.</small>':'')+
      chart+budget(matching);
  }
  let mapArea='';
  const places=()=>publicPosts().filter(p=>p.details?.lat!=null&&(!mapArea||p.area===mapArea)&&(layer==='Semua'||p.kind===(layer==='Fasilitas'?'Data desa':layer)));
  function geo(list=places()){
    if(!list.length)return layer==='Wisata'?'':'<p>Belum ada koordinat terbit pada lapisan ini.</p>';
    const xs=list.map(x=>x.details.lon),ys=list.map(x=>x.details.lat);
    const x0=Math.min(...xs),y0=Math.min(...ys),dx=Math.max(...xs)-x0,dy=Math.max(...ys)-y0;
    const cos=Math.cos((y0+dy/2)*Math.PI/180),span=Math.max(dx*cos,dy,0.0001);
    return '<article><h3>Persebaran titik • utara di atas</h3><small>Diagram berdasarkan koordinat WGS84. Pilih angka untuk membaca rinciannya.</small>'+row(button('Perbesar','zoomIn'),button('Perkecil','zoomOut'))+'<div class="geo-scroll"><div class="v-geo" style="width:'+(zoom*100)+'%">'+list.map((x,i)=>
      '<button aria-label="'+(i+1)+' '+esc(x.title)+'" data-go="pin" data-id="'+x.id+'" style="left:'+(50+(xs[i]-x0-dx/2)*cos*80/span)+'%;top:'+(50-(ys[i]-y0-dy/2)*80/span)+'%">'+(i+1)+'</button>').join('')+'</div></div>'+
      list.map((x,i)=>row(button((i+1)+'. '+x.title,'pin',false,x.id))).join('')+row(button('Unduh GeoJSON','geojson'))+'</article>';
  }
  function listCart(){
    let sum=0n;
    const entries=publicPosts().filter(x=>x.kind==='UMKM'&&cart.has(x.id));
    const html=entries.map(x=>{
      const n=cart.get(x.id);sum+=BigInt(x.price||0)*BigInt(n);
      return '<article><h3>'+esc(x.title)+'</h3><p>'+n+' × '+(x.price==null?'Tanyakan harga':'Rp'+fmt(x.price))+'</p>'+row(button('Kurangi','less',false,x.id),button('Tambah','more',false,x.id),x.url?link('Hubungi penjual',x.url):'')+'</article>';
    }).join('');
    return '<p>Daftar ini hanya tersimpan sampai halaman dimuat ulang. Hubungi tiap penjual untuk mengonfirmasi harga dan stok.</p>'+html+summary('Subtotal harga yang tersedia','Rp'+fmt(sum))+row(entries.length?button('Unduh daftar','order'):'',button('Kembali ke katalog','shops',true));
  }
  function agenda(){
    const days=[...document.querySelectorAll('#rel-kabar .acara')].map(a=>({day:a.querySelector('time').dateTime,title:a.querySelector('h3').textContent}));
    return [...days,...publicPosts().filter(p=>p.kind==='Agenda')].filter(x=>x.day>=today()).sort((a,b)=>a.day.localeCompare(b.day));
  }
  function alerts(){
    const urgent=publicPosts().filter(x=>['Darurat','Pengumuman'].includes(x.kind));
    return row(button('Perbarui','reload'),button('Kalender','news'),local&&window.Notification?button(notices?'Matikan notifikasi':'Izin notifikasi','notify'):'')+
      '<p id="notify-status" role="status"></p>'+
      '<h3>Pengumuman aktif</h3>'+(urgent.map(card).join('')||'<p>Belum ada pengumuman.</p>')+
      '<h3>Agenda terdekat</h3><p>Unduh lalu impor pengingat ke kalender perangkat. Alarm dijadwalkan sehari sebelumnya.</p>'+
      agenda().slice(0,6).map((x,i)=>'<article>'+badge(x.day===today()?'Hari ini':date(x.day))+'<h3>'+esc(x.title)+'</h3>'+row(button('Simpan pengingat','ics',false,String(i)))+'</article>').join('')+
      (state.me?'<h3>Kabar layanan</h3>'+state.tickets.slice().sort((a,b)=>Date.parse(b.history.at(-1)?.at||b.created)-Date.parse(a.history.at(-1)?.at||a.created)).slice(0,5).map(t=>'<article>'+esc(t.code)+' · '+badge(t.status)+'<time>'+stamp(t.history.at(-1)?.at||t.created)+'</time></article>').join('')+row(button('Buka tiket','tickets')):'');
  }
  function remind(x){
    const day=x.day.replaceAll('-','');
    const title=x.title.replace(/[\r\n]/g,' ').replace(/[\\,;]/g,c=>'\\'+c);
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Padaasih//Agenda//ID','BEGIN:VEVENT','UID:'+uid()+'@padaasih.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+day,'SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Agenda Padaasih','END:VALARM','END:VEVENT','END:VCALENDAR',''];
    downloadData('Agenda-'+day+'.ics',lines.map(s=>s.replace(/(.{18})(?=.)/gu,'$1\r\n ')).join('\r\n'),'text/calendar;charset=utf-8');
  }
  function searchAll(q){
    const terms=q.toLowerCase().trim().split(/\s+/);
    const matches=s=>terms.every(t=>s.toLowerCase().includes(t));
    const sections=[['Layanan dan syarat','layanan'],['Berita dan agenda','kabar'],['Wisata Tenjolaut','jalur'],['Profil desa','profil-lengkap'],['Usaha warga','produk'],['Panduan','panduan'],['Kontak kantor','kontak']];
    const hits=sections.filter(([name,id])=>matches(name+' '+document.getElementById(id).textContent)).map(([name,id])=>'<article>'+jump(name,id)+'</article>');
    const posts=publicPosts().filter(x=>matches([x.kind,x.title,x.area,x.body,x.category].join(' ')));
    $('#v-hits').innerHTML=hits.join('')+posts.map(card).join('')||'<p>Tidak ditemukan. Coba kata lain.</p>';
    $('#v-count').textContent=(hits.length+posts.length)+' hasil publik';
  }
  function budget(list){
    return '<p>Realisasi per kegiatan berdasarkan terbitan lokal. Periksa tahun dan sumber sebelum membandingkan.</p>'+(list.map(p=>{
      const a=p.details?.plan?[null,p.details.plan,p.details.spent]:p.body.match(/^Pagu Rp(\d+) · Realisasi Rp(\d+)/);
      const percent=a&&+a[1]?Math.round(100*Number(a[2])/Number(a[1])):null;
      return card(p)+(p.details?.progress!=null?bar('Fisik (%)',p.details.progress,100):'')+(percent===null?'':'<div class="stat"><span>Realisasi</span><meter aria-label="Realisasi" value="'+Math.min(100,percent)+'" max="100"></meter>'+percent+'%</div>');
    }).join('')||'<article>Belum ada rincian yang terbit. '+jump('Minta dokumen APBDes','layanan-anggaran')+'</article>')+row(button('Arsip pembangunan','archive'));
  }
  function mapView(){
    const img=$('#jalur img[alt^="Peta"]');
    const stops=[...document.querySelectorAll('#jalur [data-x]')];
    const markers=stops.map((x,i)=>'<a data-jump href="#'+x.id+'" style="left:'+x.dataset.x/10+'%;top:'+x.dataset.y/10+'%" aria-label="'+(i+1)+' '+esc(x.querySelector('h3').textContent)+'">'+(i+1)+'</a>').join('');
    return '<p>Letak perkiraan. Pilih nomor untuk melihat lokasi wisata. Usaha dan fasilitas dikelompokkan berdasarkan dusun sampai koordinat dikonfirmasi.</p>'+
      choose('layer','Tampilkan',['Wisata','UMKM','Fasilitas','Pembangunan','Semua'],layer)+(layer==='Wisata'?'':choose('mapArea','Wilayah',R.areas,mapArea,'Semua dusun'))+geo()+
      '<div class="atlas"><img alt="Peta ilustrasi Padaasih" src="'+esc(img.src)+'">'+(layer==='Wisata'?markers:'')+'</div>'+
      (layer==='Wisata'?travel():['Semua','Pembangunan'].includes(layer)?'':R.areas.filter(a=>!mapArea||mapArea===a).map(a=>'<article><h3>'+a+'</h3>'+(layer==='Fasilitas'&&a==='Hambawang'?jump('Kantor desa','kontak'):'')+
      (publicPosts().filter(x=>x.area===a&&x.details?.female==null&&x.kind===(layer==='UMKM'?'UMKM':'Data desa')).map(card).join('')||'<p>Belum ada entri tambahan.</p>')+'</article>').join(''));
  }
  function calendar(){
    const events=agenda();
    return choose('schedule','Bulan agenda',[...new Set(events.map(x=>x.day.slice(0,7)))],'','Semua bulan')+'<ol id="events">'+events.map((x,i)=>'<li data-month="'+x.day.slice(0,7)+'">'+date(x.day)+'<br><strong>'+esc(x.title)+'</strong>'+row(button('Simpan pengingat','ics',false,String(i)))+'</li>').join('')+'</ol>'+news();
  }
  function extraFields(){
    const kind=$('#portal [name=kind]').value;
    $('#v-groups').hidden=kind!=='Data desa';
    $('#v-dem').hidden=kind!=='Data desa';
    $('#v-location').hidden=!['Wisata','UMKM','Pembangunan','Data desa'].includes(kind);
    $('#v-physical').hidden=kind!=='Pembangunan';
    $('#p-shop').hidden=kind!=='UMKM';
    $('#amounts').hidden=!['Anggaran','Pembangunan'].includes(kind);
  }
  const notice=document.createElement('button');
  notice.id='updates';notice.hidden=true;notice.type='button';
  notice.textContent='Ada perubahan • Muat ulang daftar';
  $('#ruang').prepend(notice);
  notice.onclick=()=>run(async()=>{
    await refresh();notice.hidden=true;dlg.showModal();show(state.me?'tickets':'news');
  });
  let lastDay=today();
  function showReminder(){
    const upcoming=agenda().filter(x=>Date.parse(x.day)-Date.parse(today())<=86400000);
    const bell=$('#v-bell');
    if(upcoming.length&&!su)bell.textContent='Notifikasi · '+upcoming.length+' agenda dekat';
  }
  setInterval(()=>{
    if(document.hidden||lastDay===today())return;
    lastDay=today();showReminder();
    if(['news','alerts'].includes(current)&&dlg.open&&!pending)show(current);
  },60000);
  async function poll(){
    if(pending||(document.hidden&&(!notices||window.Notification?.permission!=='granted')))return;
    try{
      const u=await api('updates');
      if((state.me?.id!==u.uid||state.me?.access!==u.role)){
        dlg.close();state={me:null,posts:[],tickets:[],accounts:[],audit:[]};
        await refresh();return;
      }
      const latest=JSON.stringify(u);
      if(snapshot&&latest!==snapshot){
        if(local&&window.Notification?.permission==='granted'&&document.hidden&&notices){
          try{new Notification('Desa Padaasih',{body:'Ada pembaruan. Buka portal untuk memeriksa.',tag:'padaasih'})}catch{}
        }
        if(dlg.open&&['tickets','alerts','dashboard','loket'].includes(current)&&!pending&&!panel.querySelector('textarea:focus,input:focus,select:focus')&&![...panel.querySelectorAll('textarea,input')].some(x=>x.value)){
          await refresh();show(current);return;
        }
        notice.hidden=false;$('#v-bell').textContent='Ada pembaruan · Buka notifikasi';}
      snapshot=latest;
    }catch{}
  }
  if(local){
    setInterval(poll,15000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
  }
  let events,subscribed,notices=false;
  function connectEvents(){
    const identity=state.me?.id||'guest';
    if(!window.EventSource||subscribed===identity)return;
    events?.close();
    subscribed=identity;
    events=new EventSource('/api/events');
    events.onmessage=()=>{if(!pending)poll();};
  }
  if(!demo && 'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

  async function photoData(file){
    R.check(file.size<=6000000 && ['image/png','image/jpeg','image/webp'].includes(file.type),'Pilih JPG, PNG atau WebP sampai 6 MB.');
    let image;
    try{image=await createImageBitmap(file);}catch{throw Error('Gambar tidak dapat dibaca.');}
    const canvas=document.createElement('canvas');
    const factor=Math.min(1,1100/Math.max(image.width,image.height));
    canvas.width=Math.max(1,Math.round(image.width*factor));canvas.height=Math.max(1,Math.round(image.height*factor));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    image.close();
    return canvas.toDataURL('image/webp',.77);
  }
  const otpInput=()=>field('otp','Kode authenticator (6 angka)','','inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required');
  function security(){
    return state.me?.secured?'<article>Verifikasi dua langkah sudah aktif. Simpan akses aplikasi authenticator Anda.</article>':
      '<form data-action="otp-start"><p>Masukkan sandi akun ini. Siapkan aplikasi authenticator di perangkat Anda.</p>'+field('password','Sandi akun','','type="password" required autocomplete="current-password"')+row(submit('Siapkan kode QR'))+'</form>';
  }
  let su=false;
  const terms={
    'Profil dusun':'Profil dusun','Sunting halaman':'Édit kaca','Bagian halaman':'Bagian kaca','Pilih dusun':'Pilih dusun','Simpan draf':'Simpen draf','Terbitkan lokal':'Medalkeun lokal','Jenis surat':'Rupa surat','Cari di situs':'Paluruh dina situs','Halaman dan terbitan publik':'Kaca jeung warta umum','Notifikasi':'Béwara','Kabar layanan dan pengingat':'Warta palayanan jeung pangéling','Penduduk':'Pangeusi désa','Rekap per tanggal dan dusun':'Ringkesan dumasar tanggal jeung dusun','Dasbor petugas':'Dasbor patugas','Antrean, waktu layanan, dan survei':'Antrean, waktos palayanan, jeung survéy','Hemat data':'Hémat data','Daftar belanja':'Daptar balanja','Tampilkan foto':'Témbongkeun poto','Perbarui':'Anyarkeun','Simpan pengingat':'Simpen pangéling',
    'Pilih layanan':'Pilih palayanan','Buat permohonan':'Jieun pamundut','Ruang warga':'Rohangan warga','Buat aduan':'Jieun pangaduan','Lacak tiket':'Pariksa tikét','Cari usaha':'Paluruh usaha','Ajukan surat':'Nyuhunkeun surat','Semua menu':'Sakabéh ménu','Layanan':'Palayanan','Kabar':'Warta','Profil desa':'Profil désa','Buatan warga':'Karya warga','Kontak':'Patalina','Saya warga':'Abdi warga','Saya tamu':'Abdi tamu',
    'Pemerintahan':'Pamaréntahan','Papan desa':'Papan désa','Direktori usaha':'Daptar usaha','Peta desa':'Peta désa','Anggaran':'Anggaran','Cek nomor':'Pariksa nomer','Laporan bulanan':'Laporan bulanan','Kelola isi':'Atur eusi','Administrasi':'Administrasi','Masuk':'Asup','Keluar':'Kaluar','Buat akun':'Jieun akun','Buat akun warga':'Jieun akun warga','Masuk ke akun':'Asup ka akun','Nama akun':'Ngaran akun','Tiket saya':'Tikét abdi','Muat ulang':'Muat deui','Antrean layanan':'Antrean palayanan','Surat, aduan, informasi, atau pendaftaran UMKM':'Surat, pangaduan, inpormasi, atawa pendaptaran UMKM','Status dan tanggapan petugas':'Status jeung waleran patugas','Profil, anggaran, dan dokumen':'Profil, anggaran, jeung dokumén','Agenda, berita, dan galeri':'Agenda, warta, jeung galéri','Produk dan dusun':'Produk jeung dusun','Lima tempat dan panduan kunjungan':'Lima tempat jeung pituduh kunjungan','Wisata, fasilitas, dan UMKM':'Wisata, fasilitas, jeung UMKM','Realisasi dan proyek':'Réalisasi jeung proyék','Cocokkan versi surat latihan':'Cocogkeun vérsi surat latihan','Coba sebagai admin':'Cobaan janten admin','Coba sebagai warga':'Cobaan janten warga','Tema terang / gelap':'Téma caang / poék','Judul permohonan':'Judul pamundut','Uraian singkat':'Pedaran singget','Buat tiket simulasi':'Jieun tikét simulasi','Simpan tiket lokal':'Simpen tikét lokal','Unduh draf':'Undeur draf','Daftarkan usaha':'Daptarkeun usaha','Cari usaha atau produk':'Paluruh usaha atawa produk','Cari nomor tiket atau judul':'Paluruh nomer tikét atawa judul','Semua layanan':'Sakabéh palayanan','Semua dusun':'Sakabéh dusun','Semua status':'Sakabéh status','Semua kategori':'Sakabéh katégori','Belum ada tiket.':'Teu acan aya tikét.','Simpan tanggapan':'Simpen waleran','Catatan untuk pemohon':'Catetan pikeun nu nyuhunkeun','Tambah isi':'Tambah eusi','Simpan isi':'Simpen eusi','Batal':'Bolay','Keterangan dan sumber':'Pedaran jeung sumber','Surat':'Surat','Usaha':'Usaha','Aduan':'Pangaduan','Informasi':'Inpormasi','Selesai':'Réngsé','Diterima':'Ditampi','Ditolak':'Ditampik','Diproses':'Nuju diurus','Perlu perbaikan':'Kedah dibebenah'
  };
  Object.assign(terms,{
    'Beranda':'Tepas','Cari':'Paluruh','Kontak':'Kontak','Layanan':'Palayanan','Berita':'Warta','Kabar terbaru':'Warta panganyarna','Bantuan sosial':'Bantuan sosial','Anggaran desa':'Anggaran désa','Buat surat':'Ngadamel surat','Tempat wisata':'Tempat wisata','Profil desa':'Profil désa',
    'Mode lansia':'Modeu sepuh','Tema gelap':'Téma poék','Kontras tinggi':'Kontras luhur','Kurangi gerakan':'Kirangan gerak','Atur ulang':'Balikkeun','Bacakan':'Bacakeun','Berhenti':'Eureun','Kecepatan':'Laju','Pelan':'Laun','Sedang':'Sedeng','Cepat':'Gancang','Layanan pilihan':'Palayanan pilihan',
    'Siapkan surat':'Nyiapkeun surat','Draf surat':'Rarancang surat','Draf aduan':'Rarancang pangaduan','Tanya status':'Tanyakeun status','Unduh panduan':'Unduh pituduh','Hubungi kantor':'Taros ka kantor','Tanya petugas':'Taros ka patugas','Pusat unduhan':'Puseur unduhan','Sampaikan aduan':'Nepikeun pangaduan','Unduh panduan layanan':'Unduh pituduh palayanan','Hubungi kantor desa':'Taros ka kantor désa',
    'Loket kunjungan':'Lokét kunjungan','Ambil antrean':'Candakan nomer antrian','Buka permohonan':'Buka pamundut','Lihat foto aduan':'Tingali poto pangaduan','Peta usaha':'Péta usaha','Wilayah':'Wewengkon','Semua dusun':'Sadayana dusun','Pengumuman aktif':'Bewara aktif','Agenda terdekat':'Jadwal pangdeukeutna','Izin notifikasi':'Idin béwara','Simpan pengingat':'Simpen pangéling',
    '1. Pilih layanan dan lokasi':'1. Pilih palayanan sareng tempat','2. Jelaskan keperluan':'2. Jelaskeun kaperluan','3. Periksa dan simpan':'3. Pariksa sareng simpen','Periksa isi draf':'Pariksa eusi rarancang','Unduh draf':'Unduh rarancang','Unduh daftar':'Unduh daptar','Cari dengan suara':'Paluruh ku sora','Pilih dusun':'Pilih dusun','Nama akun':'Ngaran akun','Judul permohonan':'Judul pamundut','Uraian singkat':'Pedaran singget','Lainnya':'Séjénna','Aduan':'Pangaduan','Usaha':'Usaha','Informasi':'Inpormasi','Pengantar':'Panganteur','Keterangan usaha':'Katerangan usaha','Keterangan tidak mampu':'Katerangan teu mampuh','Perbesar':'Gedéan','Perkecil':'Leutikan','Belum ada tiket.':'Teu acan aya tikét.'
  });
  Object.assign(terms,{
    'Sebelum ke kantor desa':'Sateuacan ka kantor désa','Apa yang perlu saya bawa?':'Naon waé anu kedah dibawa?','Kapan kantor buka?':'Iraha kantor buka?','Bisakah saya mengajukan surat di sini?':'Naha abdi tiasa ngajukeun surat di dieu?','Di mana saya bisa melihat anggaran?':'Di mana abdi tiasa ningali anggaran?','Ke mana menyampaikan aduan?':'Ka mana kedah nepikeun pangaduan?',
    'Pilih':'Pilih','surat desa':'surat désa','atau':'atanapi','KTP, KK, dan akta':'KTP, KK, sareng akta','. Konfirmasikan dokumen asli, salinan, biaya, dan lama proses dengan petugas.':'. Taroskeun ka patugas ngeunaan dokumén asli, salinan, waragad, sareng lilana prosés.',
    'Jam layanan belum terkonfirmasi. Tanyakan hari dan jam buka sebelum berangkat, terutama menjelang libur.':'Jam palayanan teu acan dipastikeun. Taroskeun dinten sareng jam buka sateuacan angkat, utamina sateuacan libur.',
    'Siapkan pertanyaan tentang jam buka':'Siapkeun patarosan ngeunaan jam buka',
    'Di Ruang warga Anda dapat menyiapkan dan mengunduh draf. Pengiriman dan pelacakan daring belum aktif. Semua percobaan tetap di perangkat ini. Untuk mengajukan surat, hubungi':'Di Rohangan warga, anjeun tiasa nyiapkeun sareng ngunduh rarancang. Pangiriman sareng panalungtikan status daring teu acan aktip. Sadaya uji coba aya dina alat ieu. Kanggo ngajukeun surat, taros ka',
    'kantor desa':'kantor désa','. Menyalin pesan belum mengirim permohonan. Jangan kirim NIK atau foto dokumen lewat media sosial.':'. Nyalin pesen teu acan ngirim pamundut. Ulah ngirim NIK atanapi poto dokumén ngalangkungan média sosial.',
    'Buka':'Buka','untuk informasi APBDes, laporan realisasi, dan tautan capaian kinerja.':'kanggo inpormasi APBDes, laporan réalisasi, sareng tautan hasil gawé.',
    'untuk menyiapkan pesan atau menuju LAPOR!. Simpan nomor laporan bila kanal yang Anda gunakan memberikannya.':'kanggo nyiapkeun pesen atanapi muka LAPOR!. Simpen nomer laporan upami dipasihkeun.',
    'Papan desa':'Papan désa','Berita dan agenda':'Warta sareng jadwal','Layanan desa':'Palayanan désa','Profil lengkap':'Profil lengkep','Buatan warga':'Karya warga','Dokumen':'Dokumén','Cara menanyakan permohonan ke kantor':'Cara naroskeun pamundut ka kantor','Tiket saya':'Tikét abdi','Cari layanan, profil atau kabar':'Paluruh palayanan, profil atanapi warta','Panduan dan contoh permohonan':'Pituduh sareng conto pamundut','Tahun':'Taun','Perempuan':'Awéwé','Laki-laki':'Lalaki','Keluarga':'Kulawarga','Kelompok':'Golongan','Realisasi per kegiatan':'Réalisasi unggal kagiatan','Pilih bagian':'Pilih bagian','Belum tersedia':'Teu acan aya','Jalur Tenjolaut':'Jalur Tenjolaut','Kontak kantor desa':'Kontak kantor désa','Kabar layanan dan pengingat':'Warta palayanan sareng pangéling','Foto aduan (opsional)':'Poto pangaduan (upami aya)','Persiapan surat':'Tatahar surat','Unduh riwayat surat':'Unduh riwayat surat','Permohonan aktif':'Pamundut aktip','Perlu perhatian':'Peryogi diperhatoskeun','Ambil nomor dan pantau antrean latihan':'Candakan nomer sareng tingali antrian latihan'
  });
  const originals=new WeakMap();
  function translate(){
    for(const el of document.querySelectorAll('#panduan :is(h2,summary,p,a),#kabar h2,#produk h2,#menu a,#pintas a,#pintas button,#baca :is(label,button,option,h2,a),#ruang a,.baris strong,#ruang button,#pilih-warga,#pilih-tamu,#portal :is(button,strong,small,label,h2,h3,summary,option,#p-count,.p-lencana)')){
      if(el.closest('article')&&!el.closest('form')&&!el.matches('button,.p-lencana'))continue;
      for(const n of el.childNodes){
        if(n.nodeType!==3)continue;
        const old=originals.get(n);
        const key=old&&n.data.trim()===terms[old.key]?old.key:n.data.trim();
        if(!Object.hasOwn(terms,key))continue;
        const source=old&&old.key===key?old.source:n.data;
        originals.set(n,{key,source});
        if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=key;
        n.data=su?source.replace(key,terms[key]):source;
        el.lang=su?'su':'id';
      }
    }
    $('#pa-lang').textContent=su?'Bahasa Indonesia':'Basa Sunda';
    $('#pa-lang').setAttribute('aria-pressed',String(su));
  }
  $('#pa-lang').onclick=()=>{
    su=!su;translate();
    try{localStorage.setItem('pa-su',su?'1':'0')}catch{}
    document.dispatchEvent(new Event('bahasa'));
  };

  function menu() {
    const items=[
      ['village','house-line','Profil dusun','Hambawang, Pendeuy dan Tenjolaut'],
      ['find','magnifying-glass','Cari di situs','Halaman dan terbitan publik'],
      ['alerts','calendar-dots','Notifikasi','Kabar layanan dan pengingat'],
      ['population','user','Penduduk','Rekap per tanggal dan dusun'],
      ['new','scroll','Buat permohonan','Surat, aduan, informasi, atau pendaftaran UMKM'],
      ['tickets','magnifying-glass',staff()?'Antrean layanan':enabled?'Lacak tiket':'Tanya status',enabled?'Status dan tanggapan petugas':'Cara menanyakan permohonan ke kantor'],
      ['dokumen','scroll','Pusat unduhan','Panduan dan contoh permohonan'],
      ['archive','identification-card','Pemerintahan','Profil, anggaran, dan dokumen'],
      ['news','calendar-dots','Papan desa','Agenda, berita, dan galeri'],
      ['shops','storefront','Direktori usaha','Produk dan dusun'],
      ['travel','path','Jalur Tenjolaut','Lima tempat dan panduan kunjungan']
    ];
    items.push(['map','map-trifold','Peta desa','Wisata, fasilitas, dan UMKM'],['funds','coins','Anggaran','Realisasi dan proyek']);
    if(state.me)items.unshift(['loket','calendar-dots','Loket kunjungan','Ambil nomor dan pantau antrean latihan']);
    if(state.me)items.push(['verify','scroll','Cek nomor','Cocokkan versi surat latihan']);
    if(staff())items.unshift(['dashboard','coins','Dasbor petugas','Antrean, waktu layanan, dan survei']);
    if(staff())items.push(['report','calendar-dots','Laporan bulanan','Grafik dan cetak PDF']);
    if(staff()) items.push(['manage','plant','Kelola isi','Draf dan terbitan']);
    if(admin()) items.unshift(['cms','scroll','Sunting halaman','Draf, publikasi dan penarikan teks']);
    if(admin()) items.push(['roles','user','Administrasi','Akun dan riwayat perubahan']);
    if(local&&state.me)items.push(['security','user','Keamanan akun','Verifikasi dua langkah']);
    const controls = demo ? button(admin()?'Coba sebagai warga':'Coba sebagai admin','switch',true) :
      local ? state.me?button('Keluar','logout'):button('Masuk','login',true)+button('Buat akun','register') : jump('Kontak kantor desa','kontak');
    return row(button('Tema terang / gelap','theme'),button(light?'Tampilkan foto':'Hemat data','light'))+row(state.me?badge(state.me.username+' · '+state.me.access):'',controls)+
      `<div class="p-grid">${items.map(([go,icon,name,desc])=>`<button data-go="${go}"><svg aria-hidden="true" class="ik"><use href="#i-${icon}"/></svg><strong>${name}</strong><small>${desc}</small></button>`).join('')}</div>`;
  }
  function login(register) {
    return `<p>Gunakan nama akun samaran dan sandi khusus uji coba. Petugas menggunakan akun yang sudah diberi akses oleh admin.</p>
    <form data-action="${register?'register':'login'}">
      ${field('username','Nama akun','','required pattern="[A-Za-z0-9_]{4,32}" autocomplete="username"')}
      <small>4–32 huruf, angka atau garis bawah.</small>
      ${field('password','Sandi (12–128 karakter)','',`type="password" required minlength="12" maxlength="128" autocomplete="${register?'new':'current'}-password"`)}
      ${register?'':field('otp','Kode authenticator bila sudah aktif','','inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code"')}
      ${row(submit(register?'Buat akun':'Masuk'),button(register?'Sudah punya akun':'Buat akun warga',register?'login':'register'))}</form>`;
  }
  function requestForm() {
    return `<p>Gunakan contoh tanpa nama lengkap, NIK, alamat rumah, kontak pribadi, atau foto dokumen.</p>
    <form data-action="ticket">
      <h3>1. Pilih layanan dan lokasi</h3>
      <div class="p-set">${choose('kind','Layanan',R.kinds,selected)}${choose('area','Dusun',[...R.areas,'Lainnya'])}</div>
      <div id="letter-menu">${choose('letter_type','Jenis surat',R.letters,'Lainnya')}<p id="guide-letter"></p></div>
      <h3>2. Jelaskan keperluan</h3><p id="p-hint"></p>
      ${field('title','Judul permohonan','','required minlength="3" maxlength="110"')}
      ${area('body','Uraian singkat','',10,1500)}
      ${enabled?'<div id="lampiran" hidden><label>Foto aduan (opsional)<input name="attachment" type="file" accept="image/jpeg,image/png,image/webp"></label><small>Maksimal 6 MB. Hindari wajah, nomor kendaraan dan dokumen pribadi. Pilih lagi foto saat membuka draf.</small></div><label><input name="visit" type="checkbox"> Ambil nomor antrean kunjungan latihan</label>':''}
      <h3>3. Periksa dan simpan</h3><details id="pratinjau"><summary>Periksa isi draf</summary><p></p></details>
      ${row(enabled?submit(demo?'Buat tiket simulasi':'Simpan tiket lokal'):'',button('Unduh draf','download'))}
    </form><p><small>Draf disimpan sebagai teks di perangkat. Draf ini bukan surat resmi.</small></p>`;
  }
  function hint() {
    const kind=$('#portal [name=kind]').value;
    if($('#lampiran'))$('#lampiran').hidden=kind!=='Aduan';
    $('#letter-menu').hidden=kind!=='Surat';if(kind==='Surat')guideLetter();
    $('#p-hint').textContent=({Surat:'Sebutkan jenis surat dan keperluannya.',Aduan:'Jelaskan masalah, kapan terjadi, dan patokan lokasi umum. Untuk keadaan darurat, hubungi petugas secara langsung.',Informasi:'Sebutkan informasi atau dokumen yang diperlukan beserta tahunnya.',Usaha:'Tulis nama usaha contoh, kategori, produk, dan kisaran harga. Petugas memeriksa usulan sebelum diterbitkan.'})[kind];
  }
  function timeline(t) {
    const reply=t.status==='Perlu perbaikan';
    const actions=R.transitions[t.status];
    const allow=actions.length && (reply?t.owner===state.me.id:staff());
    return `<article>${t.loket?badge('Loket '+number(t)):''} ${badge(t.status)} <strong>${esc(t.code)}</strong>
      <h3>${esc(t.title)}</h3><small>${esc(t.letter_type||t.kind)} · ${t.area}</small><p>${esc(t.body)}</p>
      ${t.has_bukti?button('Lihat foto aduan','evidence',false,t.id):''}
      ${t.kind==='Surat'?row(button('Unduh riwayat surat','letterDraft',false,t.id)):''}
      ${t.kind==='Surat'&&active(t)?'<details><summary>Persiapan surat</summary><p>'+esc(t.letter_type||'Surat')+' · Konfirmasi syarat dan jadwal pengambilan kepada petugas.</p>'+jump('Siapkan pertanyaan','tanya')+'</details>':''}
      <ol><li>Diterima<time>${stamp(t.created)}</time></li>
      ${t.history.map(h=>`<li><strong>${esc(h.status)} · ${esc(h.by)}</strong><time>${stamp(h.at)}</time><p>${esc(h.note)}</p></li>`).join('')}</ol>
      ${t.status==='Selesai'&&t.owner===state.me.id?(t.rating?badge('Penilaian Anda · '+t.rating+'/5'):'<form data-action="rate" data-id="'+t.id+'">'+choose('rating','Kepuasan layanan (1 rendah, 5 tinggi)',[1,2,3,4,5],'','Pilih nilai')+row(submit('Kirim penilaian'))+'</form>'):''}
      ${t.reviewed_at?badge('Disetujui untuk latihan · '+stamp(t.reviewed_at)):admin()&&t.kind==='Surat'&&t.status==='Selesai'?row(button('Setujui surat latihan','review',false,t.id)):''}
      ${t.kind==='Surat'?row(button('Surat latihan / PDF','letter',false,t.id)):''}
      ${t.kind==='Usaha'&&staff()?row(button('Siapkan draf UMKM','convert',false,t.id)):''}
      ${allow?`<form data-action="change" data-id="${t.id}">
        ${reply?'<input type="hidden" name="status" value="Diterima">':choose('status','Status berikutnya',actions)}
        ${area('note',reply?'Lengkapi keterangan tanpa data pribadi':'Catatan untuk pemohon','',5,600)}
        ${row(submit(reply?'Kirim perbaikan':'Simpan tanggapan'))}</form>`:''}</article>`;
  }
  const filterBox = (placeholder,filters) => `<form id="p-filter">${field('query',placeholder,'','type="search" maxlength="110"')}<div class="p-set">${filters}</div></form><p id="p-count" role="status"></p><div id="p-list"></div>`;
  function listing() {
    const f=new FormData($('#p-filter'));
    const q=f.get('query').trim().toLowerCase();
    const matches=x=>['area','category','kind','status'].every(k=>!f.get(k)||f.get(k)===x[k]) && [x.title,x.body,x.code,x.area,x.category,x.kind].join(' ').toLowerCase().includes(q);
    let items,render;
    if(current==='tickets') { items=state.tickets;render=timeline; }
    if(current==='shops') {
      items=publicPosts().filter(x=>x.kind==='UMKM');
      if(f.get('sort'))items.sort((a,b)=>a.price==null?1:b.price==null?-1:(a.price-b.price)*(f.get('sort')==='Termurah'?1:-1));
      render=card;
    }
    if(current==='manage') { items=state.posts;render=x=>`<article>${badge(x.published?'Terbit':'Draf')} ${esc(x.kind)}<h3>${esc(x.title)}</h3>
      ${row(button('Sunting','edit',false,x.id),x.published?'':button('Hapus draf','remove',false,x.id))}</article>`; }
    if(current==='archive'){ items=publicPosts().filter(x=>archives.includes(x.kind));render=card; }
    const result=items.filter(matches);
    $('#p-count').textContent=result.length?'Ditemukan '+result.length+' entri.':items.length?'Tidak ada hasil. Coba ubah pencarian.':({tickets:'Belum ada tiket.',manage:'Belum ada isi tambahan.',archive:'Belum ada arsip tambahan dari petugas.',shops:'Belum ada penjual terverifikasi.'})[current];
    $('#p-list').innerHTML=result.slice(page*10,page*10+10).map(render).join('')+row(page?button('Sebelumnya','prev'):'',result.length>(page+1)*10?button('Berikutnya','next'):'');
  }
  const archives=['Data desa','Perangkat','Anggaran','Pembangunan','Peraturan','Formulir'];
  function archive() {
    const projects=[...document.querySelectorAll('#rel-kabar li.kabar a')].filter(a=>/kapol\.id|kabarpemuda\.id/.test(a.hostname));
    return `<article><h3>Profil dan perangkat</h3><p>Kantor desa berada di Hambawang dan melayani tiga dusun, yaitu Hambawang, Pendeuy, dan Tenjolaut.</p>
      <p>Hasil pilkades 2026 mencatat Wiyatno sebagai calon terpilih. Susunan lengkap perangkat masih menunggu dokumen desa.</p>
      ${jump('Lihat profil dan sumber data','profil-lengkap')}</article>
      <article><h3>Pembangunan dan anggaran</h3>
      ${projects.map(a=>`<p>${link(a.querySelector('h3').textContent,a.href)}<br><small>${esc(a.querySelector('small').textContent)}</small></p>`).join('')}
      <p>Berita pembangunan belum memuat rincian lengkap APBDes. ${jump('Lihat panduan anggaran','layanan-anggaran')}.</p></article>
      ${row(button('Minta informasi','info',true),button('Unduh draf permohonan','template'))}
      ${filterBox('Cari arsip terbitan petugas',choose('kind','Jenis arsip',archives,'','Semua jenis'))}`;
  }
  function news() {
    const posts=publicPosts().filter(p=>['Darurat','Pengumuman','Agenda','Berita','Galeri'].includes(p.kind));
    const order=['Darurat','Pengumuman','Agenda','Berita','Galeri'];
    return row(jump('Kalender tahunan','agenda'),jump('Berita desa','berita'),jump('Galeri Tenjolaut','foto-1'))+
      (posts.length ? posts.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||(a.day||'').localeCompare(b.day||'')).map(card).join('') :
      '<p>Belum ada pengumuman tambahan. Pilih kalender untuk melihat agenda rutin.</p>');
  }
  function shops() {
    const categories=[...new Set(publicPosts().filter(x=>x.kind==='UMKM').map(x=>x.category))];
    const images=[...document.querySelectorAll('#produk .pos img')];
    return row(button('Daftarkan usaha','shop',true),button('Daftar belanja','cart'),jump('Buatan warga','produk'),button('Peta usaha','petashop'))+
      filterBox('Cari usaha atau produk',choose('area','Dusun',R.areas,'','Semua dusun')+choose('category','Kategori',categories,'','Semua kategori')+choose('sort','Urutan',['Termurah','Termahal'],'','Terbaru'))+
      `<h3>Inspirasi produk</h3><small>Ilustrasi dari halaman desa. Harga dan penjual belum dikonfirmasi.</small>
      ${['Opak ketan','Batu bata','Kerajinan kayu'].map((x,i)=>`<article class="p-ph"><img src="${esc(images[i].src)}" alt=""><strong>${x}</strong></article>`).join('')}`;
  }
  function travel() {
    const stops=[...document.querySelectorAll('[data-g=tempat] strong')];
    return `<p>Dalam liputan tahun 2020, Pemkab menggambarkan jalan menuju Pasir Putih sebagai jalur kaki yang naik turun. ${link('Baca liputan Pemkab','https://sumedangkab.go.id/berita/ada-pasir-putih-di-tenjolaut')}</p>
      <article><h3>Sebelum berangkat</h3><p>Konfirmasi izin masuk, kondisi jalan, pemandu, parkir, toilet, dan akses bagi pengunjung dengan mobilitas terbatas. Jalur ini hanya ilustrasi.</p>${jump('Tanya kantor desa','tanya')}</article>
      <ol>${stops.map((x,i)=>`<li>${jump((i+1)+'. '+x.textContent,'perhentian-'+(i+1))}</li>`).join('')}</ol>
      ${publicPosts().filter(p=>p.kind==='Wisata').map(card).join('')}`;
  }
  function editor(p={}) {
    return `<form data-action="post">
      <div class="p-set">${choose('kind','Jenis isi',R.sections,p.kind)}${choose('area','Dusun',R.areas,p.area,'Seluruh desa')}</div>
      ${field('title','Judul',p.title,'required minlength="3" maxlength="110"')}
      ${area('body','Keterangan dan sumber',p.body,5,2200)}
      <label>Unggah foto (JPG, PNG, WebP hingga 6 MB)<input type="file" name="upload" accept="image/jpeg,image/png,image/webp"></label>
      ${source(p)?'<img class="pa-photo" alt="Foto saat ini" src="'+esc(source(p))+'"><label><input type="checkbox" name="clearPhoto"> Hapus foto lama</label>':''}
      <small>Gunakan foto yang diizinkan untuk terbit. Hindari data pribadi dan dokumen identitas.</small>
      ${field('url','Tautan HTTPS ke sumber, foto, atau kontak yang disetujui',p.url,'type="url" maxlength="1024"')}
      ${field('day','Tanggal kegiatan, dokumen, atau batas akhir pengumuman darurat',p.day,'type="date" min="1900-01-01" max="9999-12-31"')}
      <div class="p-set" id="p-shop">${field('category','Kategori usaha',p.category,'maxlength="50"')}${field('price','Harga (Rp)',p.price,'type="number" min="0" max="2147483647"')}</div>
      <div id="v-dem"><h3>Rekap penduduk</h3><small>Isi ketiganya hanya untuk rekap agregat. Jangan masukkan identitas individu.</small>${[['female','Perempuan'],['male','Laki-laki'],['families','Keluarga']].map(([k,label])=>field(k,label,p.details?.[k],'type="number" min="0"')).join('')}</div>
      <div id="v-groups">${demographicFields(p)}</div>
      <div id="v-location"><h3>Lokasi publik</h3><small>Isi bila sudah dikonfirmasi dan disetujui untuk ditampilkan.</small><div class="p-set">${field('lat','Lintang',p.details?.lat,'type="number" step="any" min="-90" max="90"')}${field('lon','Bujur',p.details?.lon,'type="number" step="any" min="-180" max="180"')}</div></div>
      <div id="v-physical">${field('progress','Progres fisik (%)',p.details?.progress,'type="number" min="0" max="100"')}</div>
      <div id="amounts"><small>Isi kedua angka untuk menambahkan grafik. Kosongkan untuk mempertahankan rincian lama.</small><div class="p-set">${field('plan','Pagu (Rp)',p.details?.plan,'type="number" min="1" max="99999999999999"')}${field('spent','Realisasi (Rp)',p.details?.spent,'type="number" min="0" max="99999999999999"')}</div></div>
      <label><input type="checkbox"  name="published" ${p.published?'checked':''}> Terbitkan untuk semua pengunjung lokal</label>
      <p><small>Periksa sumber dan izin sebelum menerbitkan. Hapus centang untuk menyimpan sebagai draf atau menarik terbitan. Perubahan hanya berlaku pada Ruang warga.</small></p>
      ${row(submit('Simpan isi'),button('Batal','manage'))}</form>`;
  }
  function roles() {
    return `<p>Pastikan pemilik akun benar sebelum memberi akses. Petugas dapat membaca semua tiket dan menerbitkan konten.</p>
      ${demo?'<p>Perubahan hak akses tersedia di server lokal.</p>':state.accounts.map(x=>`<article><strong>${esc(x.username)}</strong> ${badge(x.access)}
        ${x.access==='admin'?'':row(button(x.access==='warga'?'Jadikan petugas':'Cabut akses petugas','access',false,x.id))}</article>`).join('')}
      <h3>Riwayat terbaru</h3><ol>${state.audit.map(x=>`<li>${esc(x.username)} · ${esc(x.action)}<br>${esc(x.target)}<time>${stamp(x.at)}</time></li>`).join('')}</ol>`;
  }
  function show(go,id) {
    if (['new','complaint','info','shop'].includes(go)) {
      selected=({new:'Surat',complaint:'Aduan',info:'Informasi',shop:'Usaha'})[go];
      go='new';
    }
    if(['tickets','new'].includes(go)&&!state.me&&local) {
      target=go==='new'?({Surat:'new',Aduan:'complaint',Informasi:'info',Usaha:'shop'})[selected]:go;
      go='login';
    }
    if(go==='home')target='home';
    if((['manage','edit','report','dashboard'].includes(go)&&!staff())||(['roles','cms'].includes(go)&&!admin()))go='home';
    current=go;page=0;
    record=id?state.posts.find(x=>x.id===id):undefined;
    const views={
      loket:['Loket kunjungan',loket],
      dokumen:['Pusat unduhan',()=>'<p>Pilih contoh isian. Gunakan untuk persiapan sebelum datang ke kantor desa. Dokumen resmi perlu diminta kepada petugas.</p>'+row(button('Unduh contoh permintaan informasi','template'),button('Unduh panduan layanan','guide'),button('Isi draf surat','new'),button('Siapkan aduan','complaint'),jump('Hubungi kantor','kontak'))],
      cms:['Sunting halaman',cms],village:['Profil dusun',village],
      find:['Cari di situs',()=>field('global','Cari layanan, profil atau kabar','','type="search" maxlength="100"')+'<p id="v-count" role="status"></p><div id="v-hits"></div>'],
      dashboard:['Dasbor petugas',dash],alerts:['Notifikasi',alerts],population:['Penduduk',population],cart:['Daftar belanja',listCart],
      pin:['Lokasi publik',()=>card(record)+row(link('Buka di OpenStreetMap','https://www.openstreetmap.org/?mlat='+record.details.lat+'&mlon='+record.details.lon),button('Peta desa','map'))],
      security:['Keamanan akun',security],
      home:['Pilih layanan',menu],login:['Masuk ke akun',()=>login(false)],register:['Buat akun warga',()=>login(true)],
      new:['Buat permohonan',requestForm],
      tickets:[staff()?'Antrean layanan':'Tiket saya',()=>enabled?row(button('Muat ulang','reload'),button('Buat permohonan','new',true))+
        filterBox('Cari nomor tiket atau judul',choose('kind','Layanan',R.kinds,'','Semua layanan')+choose('status','Status',Object.keys(R.transitions),'','Semua status')):'<p>Pelacakan tiket belum tersedia di situs ini. Siapkan nomor permohonan jika sudah ada, lalu tanyakan statusnya ke kantor desa.</p>'+jump('Tanya petugas','tanya')],
      map:['Peta desa',mapView],funds:['Transparansi anggaran',finance],report:['Laporan layanan',report],
      letter:['Surat latihan',()=>letter(state.tickets.find(x=>x.id===id))],
      verify:['Cek nomor',()=>'<form data-action="verify">'+field('number','Nomor lengkap dari QR','','required maxlength="80"')+row(submit('Periksa'))+'</form><p id="check-result" role="status"></p>'],
      archive:['Pemerintahan',archive],news:['Papan desa',calendar],travel:['Jalur Tenjolaut',travel],shops:['Direktori usaha',shops],
      manage:['Kelola isi',()=>row(button('Tambah isi','edit',true),button('Muat ulang','reload'))+filterBox('Cari terbitan dan draf',choose('kind','Jenis isi',R.sections,'','Semua jenis'))],
      edit:[record?'Sunting isi':'Tambah isi',()=>editor(record)],roles:['Administrasi',roles]
    };
    const [title,render]=views[go];
    panel.innerHTML=`<small class="p-lokal"><strong>${mode}.</strong> ${warning}</small><h2 id="nama-halaman" tabindex="-1">${title}</h2>${flash?`<p role="status" class="p-flash">${esc(flash)}</p>`:''}${render()}`;
    flash='';
    if($('#p-filter'))listing();
    if(go==='find')searchAll('');
    if(go==='alerts')$('#v-bell').textContent='Notifikasi';
    if(go==='new'){window.baca45?.form(panel.querySelector('form'),state.me?.id,selected);hint();}
    if(go==='find')window.baca45?.mic(panel.querySelector('[name=global]'));
    if(go==='edit')extraFields();
    translate();
    $('#nama-halaman').focus({preventScroll:true});
    dlg.scrollTop=0;
  }
  function download(form) {
    const v=form?Object.fromEntries(new FormData(form)):{kind:'Informasi'};
    if(form) R.ticket(v);
    const text=['DRAF LATIHAN • DESA PADAASIH','Tidak dikirim. Bukan dokumen resmi.','',v.kind==='Surat'?v.letter_type:v.kind,'Dusun  '+(v.area||'________'),'Judul  '+(v.title||'________'),v.body||'Informasi yang diminta dan tahun dokumen ____________________','','Jangan cantumkan NIK atau salinan identitas.'].join('\n');
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Draf-Padaasih.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  document.addEventListener('click',e=>{
    const open=e.target.closest('[data-open]');
    if(!open)return;
    e.preventDefault();
    dlg.showModal();
    panel.innerHTML='<h2 id="nama-halaman">Memuat…</h2>';
    run(async()=>{await refresh();show(open.dataset.open);});
  });
  dlg.addEventListener('close',()=>{panel.replaceChildren();target='home';$('#p-error').textContent='';});
  dlg.addEventListener('click',e=>{
    if(e.target.closest('[data-close],[data-jump]')) {dlg.close();return;}
    const btn=e.target.closest('[data-go]');
    if(!btn)return;
    const {go,id}=btn.dataset;
    run(async()=>{
      if(['zoomIn','zoomOut'].includes(go)){
        zoom=Math.min(4,Math.max(1,zoom+(go==='zoomIn'?1:-1)));
        $('#portal .v-geo').style.width=zoom*100+'%';return;
      }
      if(go==='csv'&&staff())return downloadData('Pelayanan.csv','Tanggal WIB,Jumlah\r\n'+week().map(x=>x.join(',')).join('\r\n'),'text/csv');
      if(go==='ics')return remind(agenda()[Number(id)]);
      if(go==='light'){light=!light;flash=light?'Foto unggahan di daftar disembunyikan selama sesi ini.':'Foto di daftar ditampilkan kembali.';show('home');return;}
      if(go==='geojson')return downloadData('Padaasih.geojson',JSON.stringify({type:'FeatureCollection',features:(current==='village'?publicPosts().filter(x=>x.area===district&&x.details?.lat!=null):places()).map(x=>({type:'Feature',properties:{name:x.title,kind:x.kind,dusun:x.area},geometry:{type:'Point',coordinates:[x.details.lon,x.details.lat]}}))}),'application/geo+json');
      if(go==='census'&&staff()){show('edit');$('#portal [name=kind]').value='Data desa';extraFields();return;}
      if(['more','less','add'].includes(go)){
        const n=Math.min(99,(cart.get(id)||0)+(go==='less'?-1:1));
        if(n)cart.set(id,n);else cart.delete(id);
        show('cart');return;
      }
      if(go==='letterDraft'){
        const t=state.tickets.find(t=>t.id===id&&t.kind==='Surat');
        if(t)return downloadData('Permohonan-'+t.code+'.txt',['DRAF LATIHAN • BUKAN SURAT RESMI',t.code,t.letter_type,t.area,t.title,t.body,'Status '+t.status,...t.history.map(h=>stamp(h.at)+' · '+h.status+' · '+h.note)].join('\n'),'text/plain;charset=utf-8');
        return;
      }
      if(go==='notify'){
        if(notices){notices=false;$('#notify-status').textContent='Pemberitahuan dimatikan.';btn.textContent='Izin notifikasi';return;}
        const perm=await Notification.requestPermission();
        notices=perm==='granted';if(notices)btn.textContent='Matikan notifikasi';
        $('#notify-status').textContent=perm==='granted'?'Pemberitahuan aktif saat tab ini terbuka di latar.':'Izin tidak diberikan. Periksa pengumuman di sini.';return;
      }
      if(go==='visit'){show('info');$('#portal [name=visit]').checked=true;return;}
      if(go==='lookup'){
        const t=state.tickets.find(t=>t.id===id);if(!t)return;
        show('tickets');$('#p-filter [name=query]').value=t.code;listing();return;
      }
      if(go==='evidence'){
        const t=state.tickets.find(t=>t.id===id);if(!t?.has_bukti)return;
        const img=document.createElement('img');img.alt='Foto aduan';img.className='pa-photo';
        img.src=local?'/api/bukti/'+encodeURIComponent(id):t.bukti;
        img.onerror=()=>img.replaceWith('Foto belum bisa dibuka.');
        btn.replaceWith(img);return;
      }
      if(go==='order'){
        const lines=publicPosts().filter(x=>x.kind==='UMKM'&&cart.has(x.id)).map(x=>x.title+' × '+cart.get(x.id)+' · '+(x.price==null?'Tanyakan harga':'Rp'+fmt(BigInt(x.price)*BigInt(cart.get(x.id))))+' · '+(x.url||'Kontak belum tersedia'));
        return downloadData('Belanja-Padaasih.txt','DAFTAR BELANJA · Belum dipesan\n'+lines.join('\n'),'text/plain;charset=utf-8');
      }
      if(go==='petashop'){mapArea='';layer='UMKM';show('map');return;}
      if(go==='guide')return downloadData('Panduan-Padaasih.txt',Array.from(document.querySelectorAll('#panduan details'),d=>d.querySelector('summary').textContent+'\n'+d.querySelector('p').textContent).join('\n\n'),'text/plain;charset=utf-8');
      if(go==='template'||go==='download')return download(go==='download'?$('#portal form'):null);
      if(go==='review'){
        const t=state.tickets.find(x=>x.id===id);
        await api('review',{id,version:t.version});await refresh();show('tickets');return;
      }
      if(go==='theme'){document.querySelector('#malam').click();return;}
      if(go==='print'){window.print();return;}
      if(go==='next'||go==='prev'){page+=go==='next'?1:-1;listing();dlg.scrollTop=0;return;}
      if(go==='convert'){
        const t=state.tickets.find(x=>x.id===id);
        show('edit');
        const f=$('#portal form').elements;
        f.kind.value='UMKM';f.title.value=t.title;f.body.value=t.body;f.area.value=R.areas.includes(t.area)?t.area:'';
        extraFields();announce(Error('Tinjau dan hapus informasi pribadi sebelum publikasi.'));return;
      }
      let next=go;
      if(['logout','switch'].includes(go)){notices=false;window.baca45?.clearAll();}
      if(['logout','switch','reload','remove','access'].includes(go)){
        if(go==='remove'){
          if(!confirm('Hapus draf ini secara permanen?'))return;
          await api(go,{id,version:state.posts.find(x=>x.id===id).version});next='manage';
        } else if(go==='access'){
          const x=state.accounts.find(x=>x.id===id);
          const access=x.access==='warga'?'petugas':'warga';
          if(!confirm('Ubah akses '+x.username+' menjadi '+access+'?'))return;
          await api(go,{id,access});next='roles';
        } else if(go==='reload')next=current;
        else {await api(go,{});next='home';}
        await refresh();
      }
      show(next,id);
    });
  });
  dlg.addEventListener('input',e=>{
    if(e.target.name==='schedule')for(const li of document.querySelectorAll('#events li'))li.hidden=!!e.target.value&&li.dataset.month!==e.target.value;
    if(e.target.name==='district'){district=e.target.value;category='';zoom=1;show('village');}
    if(e.target.name==='districtKind'){category=e.target.value;show('village');}
    if(e.target.name==='slot'){slot=e.target.value;show('cms');}
    if(e.target.name==='letter_type')guideLetter();
    if(e.target.name==='global')searchAll(e.target.value);
    if(e.target.name==='period'){period=e.target.value;show('population');}
    if(e.target.name==='year'){year=e.target.value;show('funds');}
    if(e.target.name==='group'){group=e.target.value;show('funds');}
    if(e.target.closest('#p-filter')){page=0;listing();}
    if(e.target.name==='month'&&e.target.value){month=e.target.value;show('report');}
    if(e.target.name==='mapArea'){mapArea=e.target.value;zoom=1;show('map');}
    if(e.target.name==='layer'){mapArea='';layer=e.target.value;show('map');}
    if(e.target.name==='kind'){
      if(current==='new')hint();
      if(current==='edit')extraFields();
    }
  });
  dlg.addEventListener('submit',e=>{
    e.preventDefault();
    const form=e.target, path=form.dataset.action;
    if(!path)return;
    run(async()=>{
      const p=Object.fromEntries(new FormData(form));
      if(path==='verify'){
        const t=state.tickets.find(t=>t.kind==='Surat'&&refNo(t)===p.number.trim());
        $('#check-result').textContent=t?'Versi cocok · '+t.title+' · '+t.status:'Tidak ditemukan, tidak berhak, atau versi sudah berubah.';return;
      }
      let next=target;
      if(path==='editorial'){
        p.version=state.editorial?.find(x=>x.slot===p.slot)?.version||0;
        p.action=e.submitter?.value||'draft';
        await api(path,p);await refresh();
        flash=({draft:'Draf tersimpan.',publish:'Teks terbit di halaman lokal.',withdraw:'Teks awal dipulihkan.'})[p.action];
        show('cms');return;
      }
      if(path==='rate'){p.rating=Number(p.rating);p.id=form.dataset.id;R.check(p.rating,'Pilih nilai.');next='tickets';}
      if(path==='post'){
        p.keepPhoto=!!(record?.has_photo&&!p.clearPhoto&&!p.upload?.size);
        p.photo=p.upload?.size?await photoData(p.upload):p.clearPhoto?'':record?.photo||'';
        delete p.upload;
        p.details=Object.fromEntries(['female','male','families','lat','lon','progress','plan','spent',...allKeys].map(k=>[k,p[k]]));
        if(demo&&p.kind==='Data desa'&&p.published&&p.female!==''&&memory.posts.some(x=>x.id!==record?.id&&x.published&&x.details?.female!=null&&x.area===p.area&&x.day===p.day))throw Error('Rekap sudah terbit. Sunting entri yang ada.');
        if(['Anggaran','Pembangunan'].includes(p.kind)&&(p.plan||p.spent)){
          R.check(p.plan&&p.spent&&/^\d+$/.test(p.plan)&&/^\d+$/.test(p.spent),'Isi pagu dan realisasi dalam rupiah.');
          p.body='Pagu Rp'+p.plan+' · Realisasi Rp'+p.spent+'\n'+p.body.replace(/^Pagu Rp\d+ · Realisasi Rp\d+\n/,'');
        }
        if(record)Object.assign(p,{id:record.id,version:record.version});
        p.published=p.published==='on';if(!p.keepPhoto)R.post(p);next='manage';
      }
      if(path==='change'){
        const t=state.tickets.find(x=>x.id===form.dataset.id);
        Object.assign(p,{id:t.id,version:t.version});
        R.change(t,p,state.me);next='tickets';
      }
      if(path==='ticket'){
        R.ticket(p);p.visit=p.visit==='on';
        if(p.kind==='Aduan'&&p.attachment?.size)p.bukti=await photoData(p.attachment);
        delete p.attachment;next='tickets';
      }
      const result=await api(path,p);
      if(path==='otp-start'){
        if(!dlg.open||!form.isConnected)return;
        const qr=qrcode(0,'M');qr.addData(result.uri);qr.make();
        form.dataset.action='otp-confirm';
        form.innerHTML='<p>Pindai dengan aplikasi authenticator atau masukkan kunci berikut dalam lima menit. Jangan bagikan kunci ini.</p>'+qr.createSvgTag(4,16)+'<p>'+esc(result.key)+'</p>'+otpInput()+row(submit('Aktifkan verifikasi'));
        return;
      }
      if(path==='ticket')window.baca45?.clear();
      if(path==='otp-confirm'){await refresh();show('security');return;}
      flash=path==='rate'?'Terima kasih atas penilaian Anda.':path==='ticket'?'Tiket '+result.code+' tersimpan.'+(result.loket?' Nomor '+number(result):''):path==='change'?'Tanggapan tersimpan.':path==='post'?'Isi tersimpan.':'Berhasil masuk.';
      await refresh();show(next);
    });
  });
  document.querySelectorAll('[data-open],#ruang').forEach(x=>x.hidden=false);
  if(!enabled){
    for(const [action,label] of Object.entries({new:'Draf surat',complaint:'Draf aduan',tickets:'Tanya status'})){
      $('.p-jalan [data-open='+action+']').lastChild.textContent=label;
    }
  }
  try{su=localStorage.getItem('pa-su')==='1'}catch{}
  if(su)translate();
  $('#p-mode').textContent=mode;
  refresh().catch(()=>{$('#p-mode').textContent='Server belum siap';});
})();
