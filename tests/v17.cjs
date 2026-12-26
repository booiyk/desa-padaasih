const {chromium}=require('playwright'),assert=require('node:assert/strict'),{TOTP}=require('otpauth');
(async()=>{
 const password=require('node:crypto').randomBytes(20).toString('hex');
 const app=await (await import('../server/local.mjs')).start({password});
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(8000);
 const go=x=>p.click('#portal [data-go="'+x+'"]');
 const fill=(n,v)=>p.fill('#portal [name='+n+']',v);
 const submit=()=>p.click('#portal [type=submit]');
 await p.goto(app.url);
 await p.click('#pa-lang');await p.click('#ruang [data-open=home]');
 await p.waitForSelector('#portal [data-go=login]');
 assert.equal(await p.innerText('#nama-halaman'),'Pilih palayanan');
 await go('login');await fill('username','admin');await fill('password',password);await submit();
 await go('security');await fill('password',password);await submit();
 await p.waitForSelector('form[data-action=otp-confirm] svg');
 const key=await p.locator('#portal form p').last().innerText();
 await fill('otp',new TOTP({secret:key}).generate());await submit();
 await p.waitForSelector('#portal article');
 assert.match(await p.innerText('#portal article'),/sudah aktif/);
 await go('home');await go('manage');await go('edit');
 await p.selectOption('#portal [name=kind]','Galeri');await fill('title','Galeri uji');await fill('body','Gambar uji');
 await p.setInputFiles('#portal [type=file]','foto/bata.webp');await p.check('#portal [name=published]');await submit();
 await p.waitForSelector('#p-list article');await go('home');await go('news');await p.waitForSelector('.pa-photo');
 assert.ok(await p.evaluate(async()=>{const i=document.querySelector('.pa-photo');await i.decode();return i.naturalWidth>0}));
 assert.deepEqual(errors,[]);console.log('OK UI Sunda, OTP dan galeri');
 }finally{await b.close();await app.stop();}
})().catch(e=>{console.error(e);process.exitCode=1});
