import {enroll,confirmFactor} from './factor.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { extname,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDB, authenticate, portal, Problem } from './db.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const mime = {'.css':'text/css','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.xml':'application/xml','.txt':'text/plain'};
const headers = {
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};
async function body(req,limit) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Problem(413,'Isian terlalu besar.');
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString()); } catch {}
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Problem(400,'Format tidak sesuai.');
  return data;
}
export async function start({dir, password, external=false, port=0}={}) {
  const {db,close} = await openDB(dir,password,undefined,external);
  const sessions = new Map(), streams=new Map();
  const signal=async(out,client)=>{
    if(out.destroyed||out.writableNeedDrain)return;
    try{
      const active=sessions.get(client.token);
      const uid=active?.until>Date.now()?active.uid:null;
      const signature=JSON.stringify(await portal(db,uid,'updates'));
      if(client.signature!==signature)out.write('data: refresh\n\n');
      client.signature=signature;
    }catch{out.end();}
  };
  const heartbeat=setInterval(()=>{
    for(const out of streams.keys())out.write(': keepalive\n\n');
  },20000);
  heartbeat.unref();
  let budget = 0, reset = 0, processing = false;
  const server = createServer(async (req,res) => {
    const send = (status,obj) => res.writeHead(status,{'content-type':'application/json;charset=utf-8'}).end(JSON.stringify(obj));
    for (const [k,v] of Object.entries(headers)) res.setHeader(k,v);
    const host = '127.0.0.1:'+server.address().port;
    const path = req.url.split('?')[0];
    try {
      if (req.headers.host !== host) throw new Problem(403,'Alamat tidak sesuai.');
      if (!path.startsWith('/api/')) {
        const file = path==='/' ? '/index.html' : path;
        if (req.method!=='GET' || !/^\/(?:index\.html|404\.html|ikon\.svg|ikon-(?:180|192|512)\.png|sw\.js|app\.webmanifest|robots\.txt|sitemap\.xml|(?:css|js|font|foto)\/[\w.-]+\.(?:css|js|webp|woff2|jpg|txt))$/.test(file)) return send(404,{error:'Tidak ditemukan.'});
        let content = await readFile(root+file.slice(1));
        if (file==='/index.html') content=content.toString().replace('</head>',`<meta name="portal" content="${external==='hosted'?'hosted':'lokal'}"></head>`);
        return res.writeHead(200,{'content-type':mime[extname(file)]}).end(content);
      }
      const route = path.slice(5);
      const now = Date.now();
      for (const [key,value] of sessions) if (value.until <= now) sessions.delete(key);
      const token = /(?:^|; *)pa_session=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
      const uid = sessions.get(token)?.uid;
      if(route==='events'&&req.method==='GET'){
        if(streams.size>=32)throw new Problem(429,'Terlalu banyak tab.');
        const signature=JSON.stringify(await portal(db,uid,'updates'));
        res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
        res.write(': ready\n\n');
        streams.set(res,{token,signature});res.once('close',()=>streams.delete(res));return;
      }
      const evidence=/^bukti\/([a-f0-9-]{36})$/.exec(route);
      if(evidence&&req.method==='GET'){
        const data=await portal(db,uid,'bukti',{id:evidence[1]});
        return res.writeHead(200,{'content-type':'image/webp','Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin'}).end(Buffer.from(data.split(',')[1],'base64'));
      }
      const image=/^photo\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/([1-9][0-9]{0,8})$/.exec(route);
      if(image&&req.method==='GET'){
        const data=await portal(db,uid,'photo',{id:image[1],version:Number(image[2])});
        return res.writeHead(200,{'content-type':'image/webp','Cross-Origin-Resource-Policy':'same-origin'}).end(Buffer.from(data.split(',')[1],'base64'));
      }
      if(route==='list'&&req.method==='GET')return send(200,await portal(db,uid,'list'));
      if (route==='updates' && req.method==='GET') return send(200,await portal(db,uid,'updates'));
      if (route==='state' && req.method==='GET') return send(200,await portal(db,uid,'state'));
      if (req.method!=='POST' || req.headers.origin!=='http://'+host || req.headers['content-type']?.split(';')[0]!=='application/json') throw new Problem(403,'Gunakan halaman portal lokal.');
      if (now>=reset) { reset=now+60000; budget=0; }
      if(!['editorial','register','login','logout','otp-start','otp-confirm','ticket','change','access','post','remove','rate','review'].includes(route))throw new Problem(404,'Tidak ditemukan.');
      const auth = ['login','register'].includes(route);
      budget += (auth||route.startsWith("otp-")) ? 10 : 1;
      if (budget>180 || (auth && processing)) throw new Problem(429,'Tunggu sebentar lalu ulangi.');
      const p = await body(req,uid&&['post','ticket'].includes(route)?780000:16384);
      if(route==='otp-start'&&uid){
        const {me}=await portal(db,uid,'state');
        if(me.secured||await authenticate(db,{username:me.username,password:p.password},false)!==uid)throw new Problem(403,'Periksa akun.');
        return send(200,enroll(sessions.get(token),me.username));
      }
      if(route==='otp-confirm'&&uid){
        if(!await confirmFactor(db,sessions.get(token),p.otp))throw new Problem(400,'Kode salah atau sesi aktivasi berakhir.');
        for(const [key,s] of sessions)if(s.uid===uid&&key!==token)sessions.delete(key);
        return send(200,{});
      }
      const cookie = (key,age) => res.setHeader('Set-Cookie','pa_session='+key+'; Path=/api; Max-Age='+age+'; HttpOnly; SameSite=Strict');
      if (route==='logout') {
        sessions.delete(token);
        cookie('',0);
        return send(200,{});
      }
      if (auth) {
        if (processing) throw new Problem(429,'Tunggu sebentar lalu ulangi.');
        processing = true;
        try {
          const id = await authenticate(db,p,route==='register');
          sessions.delete(token);
          const key = randomBytes(32).toString('hex');
          sessions.set(key,{uid:id,until:now+3600000});
          cookie(key,3600);
          return send(200,{});
        } finally { processing=false; }
      }
      const result=await portal(db,uid,route,p);
      // Sinyal tanpa isi atau identitas. Setiap tab membaca ulang lewat RLS.
      for(const [out,client] of streams)void signal(out,client);
      return send(200,result);
    } catch(e) {
      if (e instanceof globalThis.PadaasihRules.Invalid) return send(400,{error:e.message});
      if (e instanceof Problem) return send(e.status,{error:e.message});
      if(e.code==='23505'&&e.constraint==='loket_active_owner')return send(409,{error:'Anda masih punya antrean aktif.'});
      if(e.code==='23505')return send(409,{error:'Rekap dusun pada tanggal ini sudah terbit. Sunting entri yang ada.'});
      if (e.code==='ENOENT') return send(404,{error:'Tidak ditemukan.'});
      console.error('Kegagalan internal', e.code || e.name);
      send(500,{error:'Permintaan belum berhasil. Periksa daftar sebelum mencoba lagi.'});
    }
  });
  try {
    await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok));
  } catch(e) {await close();throw e;}
  return {url:'http://127.0.0.1:'+server.address().port, db,
    stop:async()=>{clearInterval(heartbeat);for(const out of streams.keys())out.end();await new Promise(ok=>server.close(ok)); await close();}};
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const dir=resolve(root,'.data',process.env.PA_FOLDER==='restored'?'restored':'local');
  const hosted=process.env.PA_DB_MODE==='supabase';
  if(hosted&&process.env.PA_PG_PORT)throw Error('Pilih satu mode database.');
  if(!hosted&&process.env.PA_DAILY_BACKUP==='1'&&!process.env.PA_PG_PORT){
    const {daily}=await import('./backup.mjs');
    await daily(dir);
  }
  const app = await start({dir,password:process.env.ADMIN_PASSWORD,port:4173,external:hosted?"hosted":!!process.env.PA_PG_PORT});
  delete process.env.ADMIN_PASSWORD;
  let timer,job;
  if(!hosted&&process.env.PA_DAILY_BACKUP==='1'&&!process.env.PA_PG_PORT){
    const {daily}=await import('./backup.mjs');
    const tick=()=>job??=daily(dir,app.db).catch(()=>console.error('Cadangan harian gagal. Periksa kunci dan ruang disk.')).finally(()=>{job=null});
    await tick();
    timer=setInterval(tick,3600000);
  }
  console.log('Portal lokal',app.url);
  for (const event of ['SIGINT','SIGTERM']) process.once(event,async()=>{clearInterval(timer);await job;await app.stop(); process.exit(0);});
}
