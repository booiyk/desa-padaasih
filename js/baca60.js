(()=>{
'use strict';
const $=id=>document.getElementById(id), root=document.documentElement;
const defaults={rate:0.88,size:100,lansia:false,malam:false,kontras:false,tenang:false};
let prefs={...defaults};
try{const saved=JSON.parse(localStorage.getItem('baca45'));if(saved){
  for(const k of Object.keys(defaults))if(typeof saved[k]===typeof defaults[k])prefs[k]=saved[k];
}}catch{}
function apply(){
  prefs.size=Math.min(160,Math.max(100,prefs.size));
  if(![.7,.88,1,1.2].includes(prefs.rate))prefs.rate=.88;
  $("laju").value=String(prefs.rate);
  root.style.fontSize=prefs.size+'%';
  root.classList.toggle('besar',prefs.size>100);
  for(const k of ['lansia','malam','kontras','tenang']){
    root.classList.toggle(k,prefs[k]);$(k).setAttribute('aria-pressed',String(prefs[k]));
  }
  $('kecil').disabled=prefs.size<=100;$('besar').disabled=prefs.size>=160;
  $('atur').textContent='Atur bacaan · '+prefs.size+'%';
  document.querySelector('meta[name=theme-color]').content=prefs.malam?'#102321':'#324A85';
  try{localStorage.setItem('baca45',JSON.stringify(prefs))}catch{}
}
$('baca').hidden=false;$('pintas').hidden=false;
$('atur').onclick=()=>{$('opsi').hidden=!$('opsi').hidden;$('atur').setAttribute('aria-expanded',String(!$('opsi').hidden))};
for(const k of ['malam','kontras','tenang','lansia','besar','kecil','reset'])$(k).onclick=()=>{
  if(k==='reset')prefs={...defaults};
  else if(k==='besar'||k==='kecil')prefs.size+=k==='besar'?10:-10;
  else{
    prefs[k]=!prefs[k];
    if(k==='lansia'){prefs.size=prefs.lansia?130:100;prefs.tenang=prefs.kontras=prefs.lansia}
  }
  apply();
};
apply();
$("laju").onchange=()=>{prefs.rate=Number($("laju").value);apply()};
for(const id of ['produk','kabar']){
  const section=$(id),rail=$('rel-'+id),old=rail.getAttribute('aria-label'),b=document.createElement('button');
  b.className='pil daftar45';b.textContent='Lihat daftar';b.setAttribute('aria-pressed','false');
  section.querySelector('.teks').append(b);
  b.onclick=()=>{
    const list=section.classList.toggle('daftar');
    rail.setAttribute('aria-label',list?old.split(',')[0]:old);
    b.textContent=list?'Lihat kartu':'Lihat daftar';b.setAttribute('aria-pressed',String(list));
    window.dispatchEvent(new Event('resize'));
  };
}
let generation=0;
const status=t=>$('hasil-baca').textContent=t;
function stop(){generation++;window.speechSynthesis?.cancel();status('')}
$('diam').onclick=stop;
$('suara').onclick=()=>{
  stop();
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return status('Pembaca suara tidak tersedia di browser ini.');
  const id=$('bagian').value, el=$(id),seq=generation;
  const lines=id==='panduan'?[...el.querySelectorAll('summary,details p')].map(n=>n.textContent):
    id==='kontak'?[...el.querySelectorAll('address,dt,dd')].map(n=>n.textContent):el.innerText.split('\n');
  const queue=lines.flatMap(line=>line.match(/.{1,155}(?:\s|$)|\S+/g)||[]).filter(t=>t.trim());
  function next(){
    if(seq!==generation)return;
    if(!queue.length)return status('Selesai membaca.');
    const u=new SpeechSynthesisUtterance(queue.shift());u.lang='id-ID';u.rate=prefs.rate;
    u.onend=next;u.onerror=()=>{if(seq===generation)status('Suara tidak tersedia. Periksa suara bahasa Indonesia di perangkat.')};
    speechSynthesis.speak(u);
  }
  status('Sedang membaca…');next();
};
window.addEventListener('pagehide',stop);
let key;
function clear(){try{sessionStorage.removeItem(key)}catch{}}
function form(f,user,kind){
  key='draf45-'+(user||'publik')+'-'+kind;
  const review=$('pratinjau'),label=document.createElement('label');
  label.innerHTML='<input type="checkbox"> Simpan otomatis di tab ini. Hindari perangkat bersama.';
  const box=label.firstChild,msg=document.createElement('small');msg.setAttribute('role','status');
  box.id='autosave';review.after(label,msg);
  function update(){
    const data=Object.fromEntries(new FormData(f));
    delete data.attachment;delete data.visit;
    review.querySelector('p').textContent=[data.kind,data.area,data.kind==='Surat'?data.letter_type:'',data.title,data.body].filter(Boolean).join('\n');
    if(box.checked)try{sessionStorage.setItem(key,JSON.stringify(data));msg.textContent='Draf tersimpan di tab ini.'}
    catch{msg.textContent='Penyimpanan gagal. Unduh draf sebelum keluar.'}
    else{clear();msg.textContent=''}
  }
  try{
    const saved=JSON.parse(sessionStorage.getItem(key));
    if(saved){
      for(const n of ['kind','area','letter_type','title','body'])if(typeof saved[n]==='string')f.elements[n].value=saved[n];
      box.checked=true;
    }
  }catch{}
  f.addEventListener('input',update);f.addEventListener('change',update);update();
}
function mic(input){
  const b=document.createElement('button'),m=document.createElement('p'),Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  b.type='button';b.className='p-btn';b.textContent='Cari dengan suara';
  m.setAttribute('role','status');input.closest('label').after(b,m);
  if(!Recognition){b.hidden=true;m.textContent='Pencarian suara tidak tersedia. Ketik kata kunci di atas.';return}
  m.textContent='Suara dapat diproses oleh penyedia browser. Hindari data pribadi.';
  b.onclick=()=>{
    try{
      const r=new Recognition();r.lang='id-ID';b.disabled=true;
      const close=()=>r.abort();$('portal').addEventListener('close',close,{once:true});
      r.onresult=e=>{if(!input.isConnected)return;input.value=e.results[0][0].transcript.slice(0,100);input.dispatchEvent(new Event('input',{bubbles:true}));m.textContent='Hasil pencarian suara.'};
      r.onerror=()=>m.textContent='Suara tidak terbaca. Ketik kata kunci atau periksa izin mikrofon.';
      r.onend=()=>{b.disabled=false;$('portal').removeEventListener('close',close);if(m.textContent==='Mendengarkan…')m.textContent='Coba lagi atau ketik kata kunci.'};
      r.start();m.textContent='Mendengarkan…';
    }catch{b.disabled=false;m.textContent='Gunakan pencarian dengan mengetik.'}
  };
}
function clearAll(){
  try{for(const name of Object.keys(sessionStorage))if(name.startsWith('draf45-'))sessionStorage.removeItem(name)}catch{}
}
window.baca45={form,clear,clearAll,mic};
})();
