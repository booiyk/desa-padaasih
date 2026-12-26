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
  ['cara membuat KTP','KTP, KK, akta'],['bikin ktp','KTP, KK, akta'],['jadwal posyandu pendeuy','Posyandu'],['jadwal posyandu tenjolaut','Posyandu'],
  ['jadwal buka kantor desa','Alamat kantor'],['biaya surat domisili','Buat surat'],['bantuan ibu hamil','Posyandu'],
  ['pembuatan KK baru','KTP, KK, akta'],['kode pos','Alamat kantor'],['APBDes 2026','Anggaran desa'],
  ['data penduduk','Profil desa'],['nomor RT','Alamat kantor'],['buka hari sabtu','Alamat kantor'],
  ['pelayanan surat','Buat surat'],['kontak desa','Alamat kantor'],['xyzabc','']
];
async function cek(b,url,width,height) {
  const page=await b.newPage({viewport:{width,height},isMobile:width<701,hasTouch:width<701,locale:'id-ID',
    timezoneId:'Asia/Jakarta',reducedMotion:width===390?'no-preference':'reduce'});
  page.setDefaultTimeout(20000);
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
    for(const su of [false,true]){
      if(su) await q('#pa-lang').click();
      assert.ok(await page.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect();
        const menu=box('#ruang [data-open=home]'),lang=box('#pa-lang');
        return Math.abs(menu.top-lang.top)<1 && menu.right<=lang.left && box('.p-jalan').right<=box('.p-papan').right;
      }), 'Posisi menu dan bahasa pada lebar '+width);
    }
    await q('#pa-lang').click();
    await page.evaluate(()=>window.scrollTo(0,0));
    await fit();
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>[...document.links].filter(a=>a.getAttribute('href').startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[]);
    if (process.env.FOTO) await page.screenshot({path:process.env.FOTO+'/'+width+'.png'});
    if(width<1000) {
      await q('#tombol-menu').click();
      await q('#menu').waitFor();
      await q('#pilih-warga').focus();
      await q('#menu').waitFor({state:'hidden'});
      assert.equal(await q('#tombol-menu').getAttribute('aria-expanded'),'false');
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
    await q('#cari').fill('posy');
    await q('#saran [role=option]').first().click();
    await q('#panel #dusun').waitFor();
    await q('#cari').fill('jadwal posyandu pendeuy');
    await q('#cari').press('ArrowDown');
    await q('#cari').press('Enter');
    await q('#panel #dusun').waitFor();
    assert.equal(await q('#dusun').inputValue(),'Pendeuy');
    await q('#cari').fill('xyzabc');
    await q('#kabar-cari a').click();
    assert.match(await q('#isi-tanya').inputValue(),/xyzabc/);
    await q('#isi-tanya').fill('Pertanyaan pertama');
    await q('#jam a').click();
    assert.equal(await q('#jaga-draf').evaluate(e=>e===document.activeElement),true);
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
    assert.equal(page.url(),url+'#agenda');
    await q('#tombol-profil').click();
    await q('#profil-lengkap').waitFor();
    assert.equal(page.url(),url+'#profil-lengkap');
    await q('[data-lahan="302"]').click();
    assert.match(await q('#luas-pilihan').innerText(),/302 dari 931/);
    await q('#tombol-profil').click();
    assert.equal(page.url(),url+'#profil');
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
    assert.equal(page.url(),url+'#perhentian-2');
    await q('#posisi').getByText('2 dari 5').waitFor();
    await q('.bingkai').nth(1).click();
    await page.waitForURL('**/#foto-2');
    await q('#foto-zoom').click();
    assert.equal(await q('#foto-zoom').getAttribute('aria-pressed'),'true');
    await q('#foto-maju').click();
    assert.equal(await q('#foto-zoom').getAttribute('aria-pressed'),'false');
    await page.waitForURL('**/#foto-3');
    await page.keyboard.press('ArrowRight');
    await page.waitForURL('**/#foto-4');
    await page.goBack();
    await q('#galeri').waitFor({state:'hidden'});
    assert.equal(page.url(),url+'#perhentian-4');
    await q('#posisi').getByText('4 dari 5').waitFor();
    assert.equal(await q('.titik[aria-current=step]').getAttribute('href'),'#perhentian-4');
    assert.equal(await q('.bingkai').nth(3).evaluate(e=>e===document.activeElement),true);
    await q('.bingkai').nth(3).click();
    await q('#foto-maju').click();
    await q('#foto-tutup').click();
    await q('#galeri').waitFor({state:'hidden'});
    await q('#posisi').getByText('5 dari 5').waitFor();
    await page.waitForURL('**/#perhentian-5');
    assert.equal(page.url(),url+'#perhentian-5');
    assert.equal(await q('.titik[aria-current=step]').getAttribute('href'),'#perhentian-5');
    await page.goto(url+'#foto-5');
    await page.reload();
    await q('#foto-posisi').getByText('5 dari 5').waitFor();
    await q('#foto-tutup').click();
    await q('#galeri').waitFor({state:'hidden'});
    assert.equal(page.url(),url+'#perhentian-5');
    assert.equal(await q('.bingkai').nth(4).evaluate(e=>e===document.activeElement),true);
    await q('.titik[href="#perhentian-2"]').click();
    await q('#posisi').getByText('2 dari 5').waitFor();
    assert.equal(page.url(),url+'#perhentian-2');
    if (width===390) {
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'));
    }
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
    if (process.env.CEPAT) layar.splice(0,layar.length,[390,844],[1366,800]);
    for(let i=0;i<layar.length;i+=3) await Promise.all(layar.slice(i,i+3).map(uk=>cek(b,url,...uk)));
  } finally {await b?.close();server.close()}
});
