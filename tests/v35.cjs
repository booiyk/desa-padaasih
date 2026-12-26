const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
(async()=>{
 const password=randomBytes(20).toString('hex');
 const app=await (await import('../server/local.mjs')).start({password});
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const errors=[];
 async function page(){
  const p=await b.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(app.url);
  return p;
 }
 const a=await page(),u=await page();
 const go=(p,x)=>p.locator('#portal [data-go="'+x+'"]').first().click();
 const fill=(p,n,v)=>p.fill('#portal [name="'+n+'"]',v);
 const send=p=>p.click('#portal [type=submit]');
 const select=(p,n,v)=>p.selectOption('#portal [name="'+n+'"]',v);
 const open=(p,x)=>p.click('#ruang [data-open="'+x+'"]');
 const home=p=>go(p,'home');
 const wait=(p,txt)=>p.locator('#portal').getByText(txt,{exact:true}).first().waitFor();
 async function capture(name){
  assert.ok(await a.evaluate(()=>{const d=document.querySelector('#portal');return d.scrollWidth<=d.clientWidth+1}),name);
  if(process.env.FOTO)await a.screenshot({path:process.env.FOTO+'/'+name+'.png'});
 }
 await open(a,'home');await go(a,'login');await fill(a,'username','admin');await fill(a,'password',password);await send(a);
 await go(a,'cms');await select(a,'slot','dusun_1');await fill(a,'draft','Keterangan uji untuk Pendeuy');await capture('cms');
 await a.click('#portal button[value=draft]');await wait(a,'Draf tersimpan.');
 await open(u,'village');await select(u,'district','Pendeuy');assert.ok(!(await u.innerText('#p-isi')).includes('Keterangan uji'));
 await a.click('#portal button[value=publish]');await wait(a,'Teks terbit di halaman lokal.');
 await u.keyboard.press('Escape');await open(u,'village');await wait(u,'Keterangan uji untuk Pendeuy');
 await home(a);await go(a,'village');await capture('dusun');
 await home(a);await go(a,'population');await go(a,'census');
 await select(a,'area','Hambawang');
 for(const [k,v] of Object.entries({title:'Rekap simulasi',body:'Angka untuk uji',url:'https://example.org/',day:'2026-12-20',female:'15',male:'10',families:'8'}))await fill(a,k,v);
 await a.locator('#v-groups summary').first().click();
 for(const [k,v] of Object.entries({child:'5',adult:'15',senior:'5'}))await fill(a,k,v);
 await a.check('#portal [name=published]');await send(a);await wait(a,'Rekap simulasi');
 await home(a);await go(a,'population');await wait(a,'Usia');await capture('rekap');
 await home(a);await go(a,'tickets');await wait(a,'Belum ada tiket.');
 await u.keyboard.press('Escape');await open(u,'new');await go(u,'register');await fill(u,'username','wargates');await fill(u,'password',password);await send(u);
 await select(u,'letter_type','Domisili');await fill(u,'title','Uji dua sesi');await fill(u,'body','Contoh permohonan surat');await send(u);
 await wait(u,'Uji dua sesi');await wait(a,'Uji dua sesi');
 await fill(a,'note','Permohonan sedang diperiksa');await send(a);
 await wait(u,'Permohonan sedang diperiksa');
 await go(u,'letter');assert.match(await u.innerText('.surat'),/Domisili/);
 assert.deepEqual(errors,[]);console.log('OK CMS privat/publik, dusun, statistik, domisili, pembaruan dua sesi');
 }finally{await b.close();await app.stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
