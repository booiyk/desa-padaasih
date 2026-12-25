import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
// Hanya aset publik. Tidak ada koneksi ke hosting.
const out=resolve('dist','publik-'+Date.now());
await mkdir(out,{recursive:true});
const list=['index.html','404.html','robots.txt','sitemap.xml','ikon.svg','ikon-180.png','ikon-192.png','ikon-512.png','app.webmanifest','sw.js'];
for(const folder of ['css','js','font','foto']){
 await mkdir(resolve(out,folder));
 for(const entry of await readdir(folder,{withFileTypes:true})){
  if(entry.isFile()&&/^[\w.-]+\.(js|css|woff2|jpg|webp|txt|md)$/i.test(entry.name))list.push(folder+'/'+entry.name);
 }
}
const manifest={};
for(const file of list){
 const data=await readFile(file);
 if(file==='index.html'&&/name="portal" content="(demo|lokal)"/.test(data.toString()))throw Error('Mode privat aktif');
 manifest[file]=createHash('sha256').update(data).digest('hex');
 await cp(file,resolve(out,file));
}
const files=JSON.parse((await readFile('sw.js','utf8')).match(/files=(\[.*\]);/)[1]);
for(const f of files)if(!manifest[f])throw Error('Aset tidak ditemukan '+f);
await writeFile(out+'.json',JSON.stringify(manifest,null,2));
console.log(out);
