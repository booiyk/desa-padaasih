import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {start} from '../server/local.mjs';
test("V60 loket dan foto aduan terisolasi",async t=>{
 const password=randomBytes(24).toString('base64'),app=await start({password});
 t.after(app.stop);
 function client(){
  let cookie='';
  return async (route='list',data,status=200)=>{
   const r=await fetch(app.url+'/api/'+route,{method:data?'POST':'GET',headers:{origin:app.url,cookie,'content-type':'application/json'},body:JSON.stringify(data)});
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
   assert.equal(r.status,status,route);
   if(route.startsWith('bukti/')&&r.ok){assert.match(r.headers.get('cache-control'),/no-store/);return r.arrayBuffer()}
   return r.json();
  };
 }
 const admin=client(),user=client(),guest=client();
 await admin('login',{username:'admin',password});
 await user('register',{username:'penguji',password});
 const other=client();
 await other('register',{username:'pengunjung2',password});
 const sharp=(await import('sharp')).default;
 const bukti='data:image/webp;base64,'+(await sharp({create:{width:16,height:10,channels:3,background:'red'}}).webp().toBuffer()).toString('base64');
 const data={title:'Jalan umum',area:'Pendeuy',kind:'Aduan',body:'Contoh jalan desa yang berlubang',visit:true,bukti};
 await user('ticket',{...data,kind:'Surat'},400);
 await user('ticket',{...data,bukti:'rusak'},400);
 const {loket}=await user('ticket',data);
 assert.equal(loket,1);
 await user('ticket',data,400);
 assert.equal((await other('ticket',{...data,bukti:''})).loket,2);
 const [item]=(await user()).tickets;
 assert.ok(item.has_bukti&&!item.bukti);
 assert.equal((await admin()).tickets.length,2);
 assert.ok((await user('bukti/'+item.id)).byteLength);assert.ok((await admin('bukti/'+item.id)).byteLength);
 await other('bukti/'+item.id,undefined,404);
 await guest('bukti/'+item.id,undefined,401);
 assert.equal((await user()).tickets.length,1);
});
