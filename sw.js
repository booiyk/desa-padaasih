const version='padaasih-8c682328cde5', files=["index.html", "app.webmanifest", "css/gaya-inter.css", "css/portal-inter.css", "css/baca60.css", "js/awal.js", "js/portal60.js", "js/aturan.js", "js/qrcode.js", "js/baca60.js", "js/situs.js", "foto/petilasan-640.webp", "foto/pembuka.webp", "foto/petilasan.webp", "foto/kayu.webp", "foto/pandang.webp", "foto/pandang-640.webp", "foto/bata.webp", "foto/opak.webp", "foto/pembuka-hp.webp", "foto/rumah.webp", "foto/panggung.webp", "foto/mozaik.webp", "foto/panggung-640.webp", "foto/pasir.webp", "foto/irigasi.webp", "foto/bungur.webp", "foto/peta-1100.webp", "foto/bungur-640.webp", "foto/peta.webp", "foto/panen.webp", "foto/pasir-640.webp", "foto/bagikan.jpg", "foto/jalan.webp", "font/inter-latin.woff2", "ikon.svg", "ikon-192.png", "ikon-512.png", "ikon-180.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('padaasih-')&&k!==version).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  const path=url.href.slice(self.registration.scope.length).split('?')[0]||'index.html';
  if(!files.includes(path))return;
  if(path.startsWith('foto/')||path.startsWith('font/')){
    e.respondWith(caches.open(version).then(async cache=>(await cache.match(path))||fetch(e.request)));
    return;
  }
  e.respondWith(fetch(e.request).catch(async()=>{
    const r=await (await caches.open(version)).match(path);
    if(path!=='index.html')return r;
    return new Response((await r.text()).replace(/<meta name="portal" content="(?:lokal|hosted)">/g,''),{headers:{'Content-Type':'text/html;charset=utf-8'}});
  }));
});
