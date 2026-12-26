from pathlib import Path
import json,hashlib
assets=['index.html','app.webmanifest']+[str(f) for d in ['css','js','foto','font','.'] for f in Path(d).glob('*') if f.suffix in ['.js','.css','.jpg','.webp','.woff2','.png','.svg'] and f.name!='sw.js']
version=hashlib.sha256(b''.join(Path(x).read_bytes() for x in assets)).hexdigest()[:12]
Path('sw.js').write_text("const version='padaasih-"+version+"', files="+json.dumps(assets)+""";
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
""")
