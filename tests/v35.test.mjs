import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {start} from '../server/local.mjs';
import {hostedOptions} from '../server/postgres.mjs';
import {scoped} from '../server/db.mjs';
test('Konfigurasi cloud menolak host tanpa konfirmasi dan CA',()=>{
 assert.throws(()=>hostedOptions({}));
 assert.throws(()=>hostedOptions({PA_SUPABASE_DB_HOST:'db.abcdefghijklmnopqrst.supabase.co'}));
});
test('Editor, rekap lanjutan, layanan dan notifikasi',async t=>{
 const password=randomBytes(24).toString('base64'),app=await start({password});
 t.after(app.stop);
 function client(){
  let cookie='';
  return async (route='list',data,status=200)=>{
   const r=await fetch(app.url+'/api/'+route,{method:data?'POST':'GET',headers:{origin:app.url,cookie,'content-type':'application/json'},body:JSON.stringify(data)});
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
   assert.equal(r.status,status,route);
   if(route==='events')return r.body.getReader();
   return r.json();
  };
 }
 const admin=client(),user=client(),guest=client();
 await admin('login',{username:'admin',password});
 await user('register',{username:'penguji',password});
 const copy={slot:'intro',draft:'Contoh baru',version:0,action:'draft'};
 await user('editorial',copy,403);
 await admin('editorial',copy);
 assert.equal((await guest()).copy.length,0);
 assert.deepEqual((await user()).editorial,[]);
 await scoped(app.db,(await user()).me.id,async rows=>assert.deepEqual(await rows('select * from padaasih.editorial'),[]));
 await admin('editorial',{...copy,action:'publish'},409);
 await admin('editorial',{...copy,version:1,action:'publish'});
 assert.equal((await guest()).copy[0].content,copy.draft);
 await admin('editorial',{...copy,version:2,draft:'Teks privat'});
 assert.equal((await guest()).copy[0].content,copy.draft);
 await admin('editorial',{...copy,version:3,action:'withdraw'});
 assert.equal((await guest()).copy.length,0);
 const post={kind:'Data desa',area:'Pendeuy',title:'Latihan',body:'Contoh data',day:'2026-01-02',published:true,url:'https://example.org/',details:{female:5,male:5,families:3,child:2,adult:6,senior:1}};
 await admin('post',post,400);post.details.senior=2;
 await admin('post',post);assert.equal((await guest()).posts[0].details.adult,6);
 const reader=await admin('events');await reader.read();
 try{
  const ticket={kind:'Surat',area:'Hambawang',title:'Latihan',body:'Data latihan simulasi',letter_type:'Domisili'};
  await user('ticket',{...ticket,letter_type:'xyz'},400);
  await user('ticket',ticket);
  const timer=setTimeout(()=>reader.cancel(),4000);
  try{assert.equal(new TextDecoder().decode((await reader.read()).value),'data: refresh\n\n');}
  finally{clearTimeout(timer);}
  assert.equal((await admin()).tickets[0].letter_type,'Domisili');
 }finally{await reader.cancel();}
});
