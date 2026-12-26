// Uji paket statis, bukan sertifikasi kesiapan produksi.
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]);
const file=name=>readFile(resolve(dir,name),'utf8');
const sums=JSON.parse(await readFile(dir+'.json','utf8'));
const actual=await readdir(dir,{recursive:true,withFileTypes:true});
for(const entry of actual){
  assert.ok(!entry.isSymbolicLink(),'Tautan simbolik tidak diizinkan');
  if(!entry.isFile())continue;
  const path=resolve(entry.parentPath,entry.name).slice(dir.length+1).replaceAll('\\','/');
  assert.ok(/^(?:(?:font|foto|js|css)\/[\w-]+\.(?:js|css|txt|webp|jpg|woff2)|index\.html|404\.html|sitemap\.xml|robots\.txt|ikon(?:-\d+)?\.(svg|png)|sw\.js|app\.webmanifest)$/.test(path),path);
  assert.equal(createHash('sha256').update(await readFile(resolve(dir,path))).digest('hex'),sums[path]);
}
assert.equal(actual.filter(e=>e.isFile()).length,Object.keys(sums).length);
const html=await file('index.html'),manifest=JSON.parse(await file('app.webmanifest'));
const meta=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
assert.ok(html.includes('rel="canonical" href="'+meta.url+'"'));
assert.ok((await file('sitemap.xml')).includes('<loc>'+meta.url+'</loc>'));
assert.ok((await file('robots.txt')).includes(meta.url+'sitemap.xml'));
assert.ok(!html.includes('name="portal"'));
for(const icon of manifest.icons)assert.ok(sums[icon.src]);
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g))if(!/^(#|[a-z]+:)/i.test(url))assert.ok(sums[url],url);
const cache=JSON.parse((await file('sw.js')).match(/files=(\[.*\]);/)[1]);
assert.ok(cache.every(x=>sums[x]&&!x.startsWith('api/')));
console.log('Lulus pemeriksaan aset publik, checksum, metadata SEO, manifest dan daftar cache.',Object.keys(sums).length,'berkas.');
