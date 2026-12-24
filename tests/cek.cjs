// Jalankan dari folder proyek dengan "node tests/cek.cjs" (lihat README).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const mime={'.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
  if (!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const kasus=[
  ['KTP hilang','KTP, KK, akta'],['KTP baru','KTP, KK, akta'],['syarat KTP','KTP, KK, akta'],
  ['pisah KK','KTP, KK, akta'],['jadwal posyandu','Posyandu'],['jam pelayanan','Alamat kantor'],
  ['jam buka','Alamat kantor'],['buat surat domisili','Buat surat'],['surat domisili','Buat surat'],
  ['bansos','Bantuan sosial'],['akta kematian','KTP, KK, akta'],['BPJS','Bantuan sosial'],
  ['wa','Alamat kantor'],['bantuan sosial','Bantuan sosial'],['Pasir Putih','Pasir Putih, Blok Jukut'],
  ['pengaduan jalan rusak','Sampaikan aduan'],['penduduk','Profil desa'],['nomor kantor desa','Alamat kantor'],
  ['APBDes','Anggaran desa'],['jadwal posyadnu','Posyandu'],['domisli','Buat surat'],['ktp, baru','KTP, KK, akta'],
  ['cara membuat KTP','KTP, KK, akta'],['xyzabc','']
];
async function cek(b,url,width,height) {
  const page=await b.newPage({viewport:{width,height},isMobile:width<701,hasTouch:width<701,locale:'id-ID',
    timezoneId:'Asia/Jakarta',reducedMotion:width===390?'no-preference':'reduce'});
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(30000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
  page.on('response',r=>{if(!r.ok()) errors.push(r.url())});
  const q=s=>page.locator(s);
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Lebar melebihi layar');
  try {
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    await fit();
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>[...document.links].filter(a=>a.getAttribute('href').startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[]);
    if (process.env.FOTO) await page.screenshot({path:process.env.FOTO+'/'+width+'.png'});
    if(width<1000) {
      await q('#tombol-menu').click();
      await q('#menu').waitFor();
      await page.keyboard.press('Escape');
      await q('#menu').waitFor({state:'hidden'});
    }
    for (const [kata,nama] of kasus){
      await q('#cari').fill(kata);
      const hasil=await q('#daftar-layanan>li:visible strong').allTextContents();
      assert.deepEqual(hasil,nama?[nama]:[],kata);
    }
    await q('#kabar-cari a').click();
    assert.match(await q('#isi-tanya').inputValue(),/xyzabc/);
    await q('#isi-tanya').fill('Pertanyaan pertama');
    await q('#jam a').click();
    await q('#jaga-draf').click();
    assert.equal(await q('#isi-tanya').inputValue(),'Pertanyaan pertama');
    await q('#jam a').click();
    await q('#ganti-draf').click();
    assert.match(await q('#isi-tanya').inputValue(),/jadwal pelayanan/);
    await q('#tanya button[type=submit]').click();
    await page.waitForFunction(()=>/tersalin|ditandai/.test(document.querySelector('#status-tanya').innerText));
    await q('#isi-tanya').fill('Sudah diganti');
    assert.doesNotMatch(await q('#status-tanya').innerText(),/tersalin|ditandai/);
    await q('#cari').fill('ktp baru');
    await q('#layanan-ktp-kk-akta summary').click();
    await q('#panel').waitFor();
    assert.match(await q('#panel').innerText(),/KTP baru/);
    await fit();
    await q('#pilih-tamu').click();
    assert.equal(await q('[data-g=tamu]:visible').count(),6);
    await q('#daftar-layanan a[href="#agenda"]').click();
    assert.equal(await q('#rel-kabar .acara:visible').count(),6);
    await q('#tombol-profil').click();
    await q('#profil-lengkap').waitFor();
    await fit();
    await q('#apbdes a').click();
    await q('#panel #dokumen-anggaran').waitFor();
    await page.goto(url+'#layanan-posyandu');
    await q('#panel #dusun').selectOption('Pendeuy');
    assert.match(await q('#panel blockquote').innerText(),/Dusun Pendeuy/);
    await page.reload();
    await q('#panel #dusun').waitFor();
    await page.goto(url+'#layanan-kkn');
    await q('#panel').getByText(/nama kampus/).waitFor();
    await q('#maju').click();
    await q('#posisi').getByText('2 dari 5').waitFor();
    await q('.bingkai').nth(1).click();
    await page.waitForURL('**/#foto-2');
    await q('#foto-maju').click();
    await page.waitForURL('**/#foto-3');
    await page.keyboard.press('ArrowRight');
    await page.waitForURL('**/#foto-4');
    await page.goBack();
    await q('#galeri').waitFor({state:'hidden'});
    assert.equal(page.url(),url+'#layanan-kkn');
    await page.goto(url+'#foto-5');
    await page.reload();
    await q('#foto-posisi').getByText('5 dari 5').waitFor();
    await q('#foto-tutup').click();
    await q('#galeri').waitFor({state:'hidden'});
    assert.equal(page.url(),url+'#jalur');
    assert.deepEqual(errors,[]);
    console.log('Lulus',width,height,kasus.length,'pencarian dan alur lengkap');
  } catch (e){ console.error('Gagal',width,e.message,e.stack.split('\n').filter(l=>l.includes('cek.cjs')),errors);process.exitCode=1; }
  finally {await page.close()}
}
server.listen(0,'127.0.0.1',async()=>{
  let b;
  try {
    b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
    const url='http://127.0.0.1:'+server.address().port+'/';
    const layar=[[320,600],[360,800],[390,844],[768,1024],[1024,768],[1366,800]];
    for(let i=0;i<layar.length;i+=3) await Promise.all(layar.slice(i,i+3).map(uk=>cek(b,url,...uk)));
  } finally {await b?.close();server.close()}
});
