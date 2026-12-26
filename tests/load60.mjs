import {start} from '../server/local.mjs';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const app=await start({password:randomBytes(24).toString('hex')});
try{
 const startTime=Date.now();
 await Promise.all(Array.from({length:10},async()=>{
   for(let i=0;i<10;i++){
     const res=await fetch(app.url+'/api/list');
     assert.equal(res.status,200);
     const data=await res.json();
     assert.equal(data.me,null);
     for(const k of ['tickets','audit','accounts','editorial'])assert.deepEqual(data[k],[]);
   }
 }));
 console.log('100 pembacaan publik tanpa data privat, 10 klien lokal,',Date.now()-startTime,'ms');
}finally{await app.stop()}
