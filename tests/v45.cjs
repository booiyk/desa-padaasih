const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
 const p=await b.newPage({reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.goto(pathToFileURL(process.env.DEMO_FILE||'dist/Padaasih-V45.html').href);
 const click=s=>p.locator(s).first().click(),close=()=>click('#portal [data-close]');
 await click('#lansia');await click('#atur');await click('#malam');await p.reload();
 assert.equal(await p.locator('#lansia').getAttribute('aria-pressed'),'true');
 assert.ok(await p.locator('html.malam').count());
 for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:740});
   for(const id of ['kabar','produk'])await click('#'+id+' .daftar45');
   if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'/'+width+'.jpg',fullPage:true});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'lebar '+width);
   await click('#ruang [data-open=new]');
   await p.waitForSelector('#pratinjau');
   assert.ok(await p.evaluate(()=>{const d=document.querySelector('#portal');return d.scrollWidth<=d.clientWidth+1}),'form '+width);
   await close();
 }
 await click('#ruang [data-open=complaint]');
 await p.fill('#portal [name=title]','Contoh uji');
 await p.fill('#portal [name=body]','Uraian jalan desa');
 await p.check('#portal input[type=checkbox]');await close();
 await click('#ruang [data-open=complaint]');
 await p.waitForSelector('#pratinjau');assert.equal(await p.inputValue('#portal [name=title]'),'Contoh uji');
 await click('#pratinjau summary');assert.match(await p.innerText('#pratinjau'),/Uraian jalan/);
 await p.uncheck('#portal input[type=checkbox]');await close();
 await click('#ruang [data-open=complaint]');assert.equal(await p.inputValue('#portal [name=title]'),'');await close();
 await click('[data-open=dokumen]');const dl=p.waitForEvent('download');await click('[data-go=guide]');assert.equal((await dl).suggestedFilename(),'Panduan-Padaasih.txt');await close();
 await click('#ruang [data-open=find]');await p.fill('[name=global]','agenda');await close();
 await click('#atur');await click('#reset');assert.deepEqual(errors,[]);
 console.log('OK V45 mode lansia, tema, daftar, draf, unduhan, pencarian');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
