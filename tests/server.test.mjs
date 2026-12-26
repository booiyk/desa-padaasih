import {maintain} from "../server/maintenance.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {start} from '../server/local.mjs';
import {scoped,openDB} from '../server/db.mjs';
import {backup,restore,daily} from '../server/backup.mjs';

test('Portal lokal dan pemulihan',async t=>{
  const folder=await mkdtemp(tmpdir()+'/padaasih-'),dir=folder+'/src', file=folder+'/test.backup';
  const password=randomBytes(18).toString('hex');
  const {url,db,stop}=await start({dir,password});
  let running=true;
  t.after(async()=>{if(running) await stop();await rm(folder,{force:true,recursive:true});});
  function client(){
    let cookie='';
    return async (path='state',data,status=200,origin=url)=>{
      const res=await fetch(url+'/api/'+path,{
        method:data?'POST':'GET',headers:{'content-type':'application/json',cookie,origin},body:JSON.stringify(data)
      });
      if(res.headers.get('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0];
      const value=await res.json();
      assert.equal(res.status,status,path+' '+(value.error||''));
      return value;
    };
  }
  const a=client(),b=client(),admin=client(),guest=client(),clerk=client();
  let ticket,clerkId;
  const form={title:'Surat percobaan',body:'Contoh pengajuan warga.',kind:'Surat',area:'Pendeuy'};
  await t.test('Isolasi server dan sesi',async()=>{
    assert.equal((await fetch(url+'/server/local.mjs')).status,404);
    assert.equal((await fetch(url+'/.data/local/pg/PG_VERSION')).status,404);
    await guest('ticket',form,401);
    await guest('register',{username:'budi',password},403,'http://example.test');
    await guest('ticket',{body:'a'.repeat(17000)},413);
    await a('register',{username:'warga_a',password,access:'admin'});
    await b('register',{username:'warga_b',password});
    await clerk('register',{username:'petugas',password});
    await admin('login',{username:'admin',password:password+'x'},401);
    await admin('login',{username:'admin',password});
    assert.equal((await a()).me.access,'warga');
    clerkId=(await clerk()).me.id;
    await b('access',{id:clerkId,access:'petugas'},403);
    await admin('access',{id:clerkId,access:'petugas'});
    assert.equal((await clerk()).me.access,'petugas');
    assert.equal((await clerk()).accounts.length,0);
    await admin('access',{id:(await admin()).me.id,access:'warga'},403);
  });
  await t.test('Privasi, RLS langsung, dan atribusi pemilik',async()=>{
    const id=(await b()).me.id;
    await a('ticket',{...form,body:'1234567890123456'},400);
    const r=await a('ticket',{...form,owner:id,status:'Selesai'});
    ticket=(await a()).tickets[0];
    assert.equal(ticket.code,r.code);
    assert.equal(ticket.status,'Diterima');
    assert.equal((await b()).tickets.length,0);
    assert.equal((await guest()).tickets.length,0);
    await scoped(db,id,async rows=>{
      assert.deepEqual(await rows('select * from padaasih.tickets'),[]);
      assert.deepEqual(await rows('select * from padaasih.audit'),[]);
      assert.deepEqual(await rows("update padaasih.tickets set status='Selesai' returning code"),[]);
    });
    await assert.rejects(scoped(db,id,rows=>rows('select password_hash from padaasih.accounts')),e=>e.code==='42501');
    await assert.rejects(scoped(db,id,rows=>rows("insert into padaasih.posts(kind,title,body) values ('UMKM','Nama','Uji coba')")),e=>e.code==='42501');
    assert.equal((await clerk()).tickets.length,1);
  });
  await t.test('Perbaikan, konflik versi, riwayat, status akhir',async()=>{
    const change=(who,version,status,expected)=>who('change',{id:ticket.id,status,version,note:'Contoh catatan.'},expected);
    await change(b,1,'Diproses',409);
    await change(a,1,'Diproses',400);
    await change(clerk,1,'Selesai',400);
    await change(clerk,1,'Perlu perbaikan');
    await change(admin,1,'Diproses',409);
    await change(b,2,'Diterima',409);
    await change(a,2,'Diterima');
    await change(clerk,3,'Diproses');
    await change(clerk,4,'Selesai');
    await change(clerk,5,'Ditolak',400);
    assert.equal((await a()).tickets[0].history.length,4);
    for(const kind of ['Aduan','Informasi','Usaha']) await b('ticket',{...form,kind});
    assert.equal((await b()).tickets.length,3);
  });
  await t.test('Draf, publikasi, edit, tarik, hapus, cabut akses',async()=>{
    const post={...form,kind:'UMKM',category:'Pangan',price:12000,day:'2026-05-01'};
    await a('post',post,403);
    await clerk('post',{...post,url:'javascript:void(0)'},400);
    await clerk('post',{...post,kind:'Agenda',day:'2026-02-31'},400);
    await clerk('post',post);
    assert.equal((await b()).posts.length,0);
    const {id}= (await clerk()).posts[0];
    await admin('post',{...post,id,version:1,published:true});
    assert.equal((await guest()).posts[0].day,post.day);
    await clerk('remove',{id,version:2},409);
    await clerk('post',{...post,id,version:2});
    await clerk('remove',{id,version:3});
    await admin('access',{id:clerkId,access:'warga'});
    await clerk('post',post,403);
    assert.equal((await clerk()).tickets.length,0);
    assert.ok((await admin()).audit.length>=10);
    await a('logout',{});
    assert.equal((await a()).me,null);
  });
  await t.test('Cadangan saat berhenti dan pemulihan ke direktori baru',async()=>{
    await assert.rejects(backup(dir,file),/terkunci/);
    assert.match(await maintain(db,'retention','30'),/ 0$/);
    await assert.rejects(maintain(db,'retention','0','--hapus'));
    await maintain(db,'reset','warga_a',null,password+'baru');
    await a('login',{username:'warga_a',password:password+'baru'});
    process.env.PA_BACKUP_KEY=password;
    await daily(dir,db);
    const [saved]=(await (await import("node:fs/promises")).readdir(dir+"/snapshots"));
    assert.equal(Number(await restore(folder+"/online",dir+"/snapshots/"+saved)),4);
    await stop();running=false;
    process.env.PA_BACKUP_KEY=password;
    await daily(dir);await daily(dir);
    assert.equal((await (await import("node:fs/promises")).readdir(dir+"/snapshots")).length,1);
    await backup(dir,file);
    process.env.PA_BACKUP_KEY=password+'wrong';
    await assert.rejects(restore(folder+'/wrong',file));
    process.env.PA_BACKUP_KEY=password;
    assert.equal(Number(await restore(folder+'/copy',file)),4);
    await assert.rejects(restore(dir,file),e=>e.code==='EEXIST');
    const restored=await openDB(folder+'/copy');
    try {assert.equal((await restored.db.query('select status from padaasih.tickets where code=$1',[ticket.code])).rows[0].status,'Selesai');}
    finally {await restored.close();}
  });
});
