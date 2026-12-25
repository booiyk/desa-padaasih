const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const app=await (await import('../server/local.mjs')).start({password:require('node:crypto').randomBytes(20).toString('hex')});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu']});
 try{
 const page=await browser.newPage();
 await page.goto(app.url);
 await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,null,{timeout:20000});
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.reload();
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 const paths=await page.evaluate(async()=> (await (await caches.open((await caches.keys())[0])).keys()).map(r=>r.url));
 assert.ok(paths.length>20&&!paths.some(x=>x.includes('/api/')));
 await page.context().setOffline(true);await page.reload();
 assert.equal(await page.textContent('#p-mode'),'Panduan');
 console.log('OK cache publik dan panduan offline');
 }finally{await browser.close();await app.stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
