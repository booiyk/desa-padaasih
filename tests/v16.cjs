const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:360,height:780},reducedMotion:'reduce'});
 p.setDefaultTimeout(8000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(process.env.DEMO_FILE||'index.html').href);
 const click=s=>p.click('#portal '+s);
 const go=x=>click('[data-go="'+x+'"]');
 const fill=(name,v)=>p.fill('#portal [name='+name+']',v);
 const submit=()=>click('[type=submit]');
 const home=()=>go('home');
 await p.click('#ruang [data-open=new]');
 await fill('title','Surat contoh');await fill('body','Keterangan latihan warga');await submit();
 await go('letter');await p.waitForSelector('.surat svg');
 const num=await p.innerText('.surat p');
 const pdf=await p.pdf({format:'A4'});assert.ok(pdf.length>10000);
 if(process.env.PDF)require('fs').writeFileSync(process.env.PDF,pdf);
 await home();await go('verify');await fill('number',num);await submit();
 assert.match(await p.innerText('#check-result'),/cocok/);
 await home();await go('map');assert.equal(await p.locator('.atlas a').count(),5);
 await p.selectOption('[name=layer]','Fasilitas');await home();await go('news');await home();await go('switch');
 await go('report');assert.equal(await p.locator('meter').count(),13);
 await home();await go('manage');await go('edit');await p.selectOption('#portal [name=kind]','Pembangunan');
 await fill('title','Contoh proyek');await fill('body','Kegiatan simulasi');await fill('day','2026-12-25');await fill('plan','100');await fill('spent','40');
 await p.check('#portal [name=published]');await submit();await p.waitForSelector('#p-list article');
 await home();await go('funds');assert.match(await p.innerText('#p-isi'),/40%/);
 assert.deepEqual(errors,[]);console.log('OK surat, PDF, QR, peta, kalender, laporan, anggaran');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
