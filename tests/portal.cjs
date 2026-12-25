const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {randomBytes}=require('node:crypto');
const assert=require('node:assert/strict');
const password=randomBytes(16).toString('hex');
const sample=process.env.DEMO_FILE;
(async()=>{
  const app=sample?null:await (await import('../server/local.mjs')).start({password});
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
    const errors=[];
    const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.on('pageerror',err=>{console.warn(err.message);errors.push(err.message);});
    page.on('console',m=>{if(m.type()==='error'){console.warn(m.text().slice(0,160));errors.push(m.text().slice(0,160));}});
    page.on('request',r=>{if(sample&&r.url().startsWith('http')) errors.push('Aset eksternal');});
    page.setDefaultTimeout(16000);
    const q=s=>page.locator(s).first();
    const go=dest=>q('#portal [data-go="'+dest+'"]').click();
    const field=(name,value)=>q('#portal [name='+name+']').fill(value);
    const select=(name,value)=>q('#portal [name='+name+']').selectOption(value);
    const send=()=>q('#portal button[type=submit]').click();
    const wait=txt=>page.getByText(txt,{exact:true}).first().waitFor();
    const home=()=>go('home');
    const capture=async label=>{
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),label);
      if(process.env.FOTO)await page.screenshot({path:process.env.FOTO+'/'+label+'.png'});
    };
    await page.goto(sample?pathToFileURL(sample).href:app.url);
    await q('#ruang').scrollIntoViewIfNeeded();
    await capture('ruang');
    await q('#ruang [data-open=complaint]').click();
    if(!sample){
      await go('register');
      await field('username','warga_contoh');await field('password',password);await send();
    }
    await wait('Buat permohonan');
    assert.equal(await q('#portal [name=kind]').inputValue(),'Aduan');
    await field('title','Jalan desa');await field('body','Ini contoh kondisi jalan di dusun.');
    await capture('aduan');
    const dl=page.waitForEvent('download');await go('download');assert.equal((await dl).suggestedFilename(),'Draf-Padaasih.txt');
    await send();await wait('Tiket saya');
    const code=await q('#p-list strong').innerText();
    assert.match(code,/^(UJI|PA)-/);
    await field('query','tanpa hasil');assert.equal(await page.locator('#portal article').count(),0);
    await field('query',code);await wait('Jalan desa');await capture('tiket');
    await home();
    if(sample) await go('switch');
    else {
      await go('logout');await go('login');
      await field('username','admin');await field('password',password);await send();
    }
    await go('tickets');await wait('Jalan desa')
    await q('form[data-action=change] select').selectOption('Diproses');
    await field('note','Sedang diperiksa oleh petugas.');await send();await wait('Sedang diperiksa oleh petugas.');
    await home();await go('manage');await go('edit');
    await select('kind','UMKM');await select('area','Hambawang');
    await field('title','Usaha contoh');await field('body','Produk contoh tanpa penjual asli.');
    await field('price','21000');await field('category','Makanan');
    await q('#portal [name=published]').check();await send();await wait('Usaha contoh');
    await home();await go('shops');await wait('Rp21.000');
    await select('area','Pendeuy');assert.equal(await page.getByText('Usaha contoh').count(),0);
    await select('area','Hambawang');await wait('Usaha contoh');await capture('usaha');
    await home();await go('roles');await wait('Riwayat terbaru');await home();
    if(sample) await go('switch');
    else {await go('logout');await go('login');await field('username','warga_contoh');await field('password',password);await send();}
    await go('tickets');await wait('Sedang diperiksa oleh petugas.');
    await home();
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:800});
      await capture('menu-'+width);
      for(const dest of ['travel','archive','news','shops']){
        await go(dest);await capture(dest+'-'+width);await home();
      }
    }
    await page.keyboard.press('Escape');
    await q('#portal').waitFor({state:'hidden'});
    await page.reload();await q('#ruang [data-open=tickets]').click();
    await wait(sample?'Belum ada tiket.':'Sedang diperiksa oleh petugas.');
    assert.deepEqual(errors,[]);
    console.log('Lulus',sample?'simulasi offline':'portal lokal', 'tiket, admin, UMKM, unduh, lebar 320–1366, muat ulang');
  } finally {await browser?.close();await app?.stop();}
})().catch(err=>{console.error(String(err).slice(0,800),err.stack?.split('\n').slice(-4));process.exitCode=1;});
