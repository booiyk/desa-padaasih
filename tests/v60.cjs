const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
 p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(process.env.DEMO_FILE||'dist/Padaasih-V60.html').href);
 const go=id=>p.locator('#portal [data-go='+id+']').first().click();
 await p.click('#atur');await p.selectOption('#laju','0.7');await p.click('#malam');await p.click('#lansia');await p.reload();
 assert.equal(await p.inputValue('#laju'),'0.7');assert.ok(await p.isVisible('#mudah'));
 await p.click('#ruang [data-open=home]');await go('loket');await go('visit');
 assert.ok(await p.isChecked('[name=visit]'));
 await p.selectOption('#portal [name=kind]','Aduan');
 await p.setInputFiles('[name=attachment]','ikon-180.png');
 await p.fill('#portal [name=title]','Uji loket');await p.fill('#portal [name=body]','Contoh aduan latihan');
 await p.click('#portal button[type=submit]');
 await go('evidence');await p.waitForFunction(()=>document.querySelector('#portal .pa-photo')?.naturalWidth);
 await go('home');await go('loket');assert.match(await p.innerText('#p-isi'),/A–001/);
 await go('lookup');assert.match(await p.innerText('#p-list'),/Uji loket/);
 await go('home');await go('shops');await go('petashop');
 await p.selectOption('[name=mapArea]','Pendeuy');
 assert.equal(await p.inputValue('[name=mapArea]'),'Pendeuy');
 assert.deepEqual(errors,[]);console.log('OK V60 antrean, foto, mode lansia, laju suara dan filter dusun');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
