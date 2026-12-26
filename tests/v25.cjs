const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:360,height:780},reducedMotion:'reduce'});
 p.setDefaultTimeout(6500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(process.env.DEMO_FILE||'index.html').href);
 const go=x=>p.locator('#portal [data-go="'+x+'"]').first().click();
 const fill=(name,v)=>p.fill('#portal [name='+name+']',v);
 const select=(name,v)=>p.selectOption('#portal [name='+name+']',v);
 const submit=()=>p.click('#portal [type=submit]');
 const home=()=>go('home');
 const check=async name=>{
   assert.ok(await p.evaluate(()=>document.querySelector('#portal').scrollWidth<=document.querySelector('#portal').clientWidth+1),name);
   if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/'+name+'.png'});
 };
 const download=async target=>{
   const result=p.waitForEvent('download');await go(target);
   return fs.readFileSync(await (await result).path(),'utf8');
 };
 await p.click('#ruang [data-open=find]');await fill('global','Tenjolaut');await p.waitForSelector('#v-hits article');
 await home();await go('alerts');assert.match((await download('ics')).replaceAll('\r\n ',''),/BEGIN:VALARM/);
 await home();await go('switch');await go('dashboard');await check('dashboard');assert.match(await download('csv'),/Tanggal WIB/);
 async function publish(kind,title,values){
  await home();await go('manage');await go('edit');await select('kind',kind);await select('area','Hambawang');
  await fill('title',title);await fill('day','2026-12-01');await fill('body','Data contoh untuk pengujian');
  for(const [k,v] of Object.entries(values))await fill(k,String(v));
  await p.check('#portal [name=published]');await submit();await p.waitForSelector('#p-list article');
 }
 await publish('Data desa','Rekap contoh',{female:321,male:260,families:120,url:'https://example.org/'});
 await home();await go('population');assert.match(await p.innerText('#portal'),/581/);await check('penduduk');
 await publish('UMKM','Produk latihan',{category:'Makanan',price:12000,lat:-6.7,lon:108});
 await home();await go('map');await select('layer','UMKM');await check('peta');
 assert.deepEqual(JSON.parse(await download('geojson')).features[0].geometry.coordinates,[108,-6.7]);
 await home();await go('shops');await go('add');await go('more');assert.match(await p.innerText('#p-isi'),/24.000/);
 await publish('Pembangunan','Proyek uji',{progress:73,plan:15000000,spent:7500000});await home();await go('funds');
 assert.match(await p.innerText('#p-isi'),/50%/);await check('proyek');
 for(const width of [320,390,768,1366]){
  await p.setViewportSize({width,height:820});
  for(const dest of ['home','dashboard','population','alerts','funds','map','shops','find']){
    await home();if(dest!=='home')await go(dest);await check(dest+width);
  }
 }
 assert.deepEqual(errors,[]);console.log('OK pencarian, pengingat, dasbor, CSV, rekap, GeoJSON, belanja, anggaran, 4 lebar');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
