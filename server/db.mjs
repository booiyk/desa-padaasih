import {verify} from './factor.mjs';
import {normalize} from './photo.mjs';
import {connectLocal,connectHosted} from './postgres.mjs';
import { PGlite } from '@electric-sql/pglite';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import '../js/aturan.js';
const R = globalThis.PadaasihRules;
export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const deny = () => { throw new Problem(403,'Akses ditolak.'); };
const stale = () => { throw new Problem(409,'Data berubah atau tidak tersedia. Muat ulang daftar.'); };
const derive = promisify(scrypt);
const secret = () => randomBytes(24).toString('hex');
export async function hash(password, salt = secret()) {
  const key = await derive(password, salt, 64, {N:131072,r:8,p:1,maxmem:192*1024*1024});
  return salt + '.' + key.toString('hex');
}
export async function openDB(dir, password, snapshot, external=false) {
  if(external==='hosted'){
    const db=connectHosted();
    try{
      const {rows}=await db.query("select exists(select 1 from padaasih.accounts where access='admin') as ready,to_regclass('padaasih.public_copy') as cms");
      if(!rows[0].ready||!rows[0].cms)throw Error('Skema atau admin belum tersedia.');
      await scoped(db,null,rows=>rows('select id,loket,bukti from padaasih.tickets limit 1'));
      return {db,close:()=>db.close()};
    }catch(e){await db.close();throw e;}
  }
  if (dir) {
    await mkdir(dir, {recursive:true,mode:0o700});
    await mkdir(dir + '/lock').catch(() => { throw Error('Folder data terkunci. Hentikan proses lain sebelum membuka database.'); });
  }
  const db = external ? await connectLocal() : new PGlite(dir ? dir + '/pg' : 'memory://', snapshot ? {loadDataDir:snapshot} : {});
  const close = async () => {
    try { await db.close(); } finally { if (dir) await rm(dir+'/lock',{recursive:true,force:true}); }
  };
  try {
    await db.waitReady;
    const ready = (await db.query("select to_regclass('padaasih.accounts') as name")).rows[0].name;
    if (!ready) {
      if (snapshot) throw Error('Bukan cadangan portal.');
      R.check(password?.length >= 12 && password.length <= 128, 'Atur ADMIN_PASSWORD sepanjang 12–128 karakter untuk inisialisasi.');
      const sql = await readFile(new URL('../supabase/migrations/20261224155401_portal_padaasih.sql',import.meta.url),'utf8');
      const digest = await hash(password);
      await db.transaction(async tx => {
        await tx.exec(sql);
        await tx.query("insert into padaasih.accounts(username,password_hash,access) values ('admin',$1,'admin')",[digest]);
      });
    }
    if(!(await db.query("select 1 from information_schema.columns where table_schema='padaasih' and table_name='accounts' and column_name='otp_secret'")).rows.length){
      const sql=await readFile(new URL('../supabase/migrations/20261225005025_akun_foto_persetujuan.sql',import.meta.url),'utf8');
      await db.transaction(tx=>tx.exec(sql));
    }
    if(!(await db.query("select 1 from information_schema.columns where table_schema='padaasih' and table_name='posts' and column_name='details'")).rows.length){
      const sql=await readFile(new URL('../supabase/migrations/20261226052621_statistik_layanan.sql',import.meta.url),'utf8');
      await db.transaction(tx=>tx.exec(sql));
    }
    if(!(await db.query("select to_regclass('padaasih.editorial') as name")).rows[0].name){
      const sql=await readFile(new URL('../supabase/migrations/20261226053927_portal_editorial.sql',import.meta.url),'utf8');
      await db.transaction(tx=>tx.exec(sql));
    }
    if(!(await db.query("select to_regclass('padaasih.loket_seq') as name")).rows[0].name){
      const sql=await readFile(new URL('../supabase/migrations/20261226070000_loket.sql',import.meta.url),'utf8');
      await db.transaction(tx=>tx.exec(sql));
    }
    await db.query("select id from padaasih.accounts where access='admin'");
    return {db, close};
  } catch (e) { await close(); throw e; }
}
export async function authenticate(db, p, register) {
  const username = typeof p.username === 'string' ? p.username.trim().toLowerCase() : '';
  R.check(/^[a-z0-9_]{4,32}$/.test(username), 'Gunakan 4–32 huruf, angka atau garis bawah.');
  R.check(typeof p.password === 'string' && p.password.length >= 12 && p.password.length <= 128,'Gunakan sandi 12–128 karakter.');
  if (register) {
    const row = (await db.query('insert into padaasih.accounts(username,password_hash) values ($1,$2) on conflict do nothing returning id',[username,await hash(p.password)])).rows[0];
    if (!row) throw new Problem(409,'Nama akun telah digunakan.');
    return row.id;
  }
  const user = (await db.query('select id,password_hash,otp_secret from padaasih.accounts where username=$1',[username])).rows[0];
  const candidate = await hash(p.password,user?.password_hash.split('.')[0]);
  if (!user || !timingSafeEqual(Buffer.from(candidate),Buffer.from(user.password_hash))) throw new Problem(401,'Akun atau sandi salah.');
  if(!await verify(db,user,p.otp))throw new Problem(401,'Masukkan kode authenticator baru yang berlaku.');
  return user.id;
}
// Hanya identitas dari sesi server yang digunakan. Hak dibaca ulang untuk setiap permintaan.
export function scoped(db, uid, work) {
  return db.transaction(async tx => {
    const me = uid ? (await tx.query('select id, username, access, otp_secret is not null as secured from padaasih.accounts where id=$1',[uid])).rows[0] : null;
    await tx.query("select set_config('padaasih.uid',$1,true),set_config('padaasih.access',$2,true)",[me?.id || '',me?.access || '']);
    await tx.exec('set local role padaasih_app');
    const rows = async (sql,values=[]) => (await tx.query(sql,values)).rows;
    return work(rows, me);
  });
}
export async function portal(db, uid, route, p) {
  return scoped(db, uid, async (rows,me) => {
    const admin = me?.access === 'admin', staff = admin || me?.access === 'petugas';
    const log = (action,target) => rows('insert into padaasih.audit(action,target) values ($1,$2)',[action,target]);
    if (route === 'updates') {
      const [result]=await rows('select count(*) as total,coalesce(sum(version),0) as versions from padaasih.tickets');
      const [news]=await rows('select count(*) as posts,max(updated) as latest from padaasih.posts');
      const [copy]=await rows('select count(*) as copies,max(updated) as changed from padaasih.public_copy');
      return {uid:me?.id,role:me?.access,...result,...news,...copy};
    }
    if(route==='photo'){
      const [photo]=await rows('select photo from padaasih.posts where id=$1 and version=$2',[p.id,p.version]);
      if(!photo?.photo)throw new Problem(404,'Foto tidak tersedia.');
      return photo.photo;
    }
    if (route === 'state'||route==='list') {
      const posts = await rows(route==='list'?
        "select id,kind,title,body,url,area,category,price,day::text as day_text,published,version,updated,details,photo<>'' as has_photo from padaasih.posts order by updated desc":
        'select *,day::text as day_text from padaasih.posts order by updated desc');
      for (const post of posts) {post.day = post.day_text; delete post.day_text;}
      return {me,posts,
        copy:await rows('select slot,content from padaasih.public_copy'),
        editorial:admin?await rows('select * from padaasih.editorial'):[],
        tickets:me ? await rows("select id,code,owner,kind,title,body,area,created,status,history,version,reviewed_at,rating,letter_type,loket,bukti<>'' as has_bukti from padaasih.tickets order by created desc") : [],
        accounts:admin ? await rows('select id,username,access from padaasih.accounts order by username') : [],
        audit:admin ? await rows('select a.at,a.action,a.target,u.username from padaasih.audit a join padaasih.accounts u on u.id=a.actor order by a.at desc limit 100') : []};
    }
    if (!me) throw new Problem(401,'Masuk kembali untuk melanjutkan.');
    if (p.id !== undefined) R.check(typeof p.id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.id));
    if(route==='editorial'&&admin){
      const {slot,draft,action,version}=R.copy(p);
      const [saved]=version===0?
        await rows('insert into padaasih.editorial(slot,draft) values ($1,$2) on conflict do nothing returning version',[slot,draft]):
        await rows('update padaasih.editorial set draft=$2,version=version+1,updated=now() where slot=$1 and version=$3 returning version',[slot,draft,version]);
      if(!saved)stale();
      if(action!=='draft'){
        const live=action==='publish'?draft:'';
        await rows('update padaasih.editorial set live=$2 where slot=$1',[slot,live]);
        if(live)await rows('insert into padaasih.public_copy(slot,content) values($1,$2) on conflict(slot) do update set content=excluded.content,updated=now()',[slot,live]);
        else await rows('delete from padaasih.public_copy where slot=$1',[slot]);
      }
      await log('Konten '+action,slot);
      return {};
    }
    if(route==='bukti'){
      const [t]=await rows('select bukti from padaasih.tickets where id=$1',[p.id]);
      if(!t?.bukti)throw new Problem(404,'Lampiran tidak tersedia.');
      return t.bukti;
    }
    if (route === 'ticket') {
      const t = R.ticket(p);
      R.check(!p.bukti||t.kind==='Aduan','Foto hanya untuk aduan.');
      const bukti=await normalize(p.bukti);
      const visit=p.visit===true;
      if(visit){
        const active=await rows("select id from padaasih.tickets where owner=padaasih.actor() and loket is not null and status not in ('Selesai','Ditolak')");
        R.check(!active.length,'Anda masih punya antrean aktif.');
      }
      const [row]=await rows("insert into padaasih.tickets(kind,title,body,area,letter_type,bukti,loket) values ($1,$2,$3,$4,$5,$6,case when $7 then nextval('padaasih.loket_seq') end) returning code,loket",[t.kind,t.title,t.body,t.area,t.letter_type,bukti,visit]);
      await log('Permohonan baru',row.code);
      return row;
    }
    if(route==='rate'){
      R.check(Number.isInteger(p.rating)&&p.rating>=1&&p.rating<=5);
      const [row]=await rows("update padaasih.tickets set rating=$1,version=version+1 where id=$2 and owner=padaasih.actor() and status='Selesai' and rating is null returning code",[p.rating,p.id]);
      if(!row)stale();
      await log('Survei layanan',row.code);
      return {};
    }
    if(route==='review'&&admin){
      const [row]=await rows("update padaasih.tickets set reviewed_at=now(),version=version+1 where id=$1 and version=$2 and kind='Surat' and status='Selesai' and reviewed_at is null returning code",[p.id,p.version]);
      if(!row)stale();
      await log('Persetujuan latihan',row.code);
      return {};
    }
    if (route === 'change') {
      const [t] = await rows('select * from padaasih.tickets where id=$1',[p.id]);
      if (!t || t.version !== p.version) stale();
      const event = R.change(t,p,me);
      if (!(await rows('update padaasih.tickets set status=$1,history=history || $2::jsonb,version=version+1 where id=$3 and version=$4 returning code',[event.status,JSON.stringify([event]),p.id,p.version])).length) stale();
      await log(event.status,t.code);
    } else if (route === 'access' && admin) {
      R.check(['warga','petugas'].includes(p.access));
      const [user] = await rows('update padaasih.accounts set access=$1 where id=$2 returning username',[p.access,p.id]);
      if (!user) deny();
      await log('Akses ' + p.access,user.username);
    } else if (route === 'post' && staff) {
      if(p.keepPhoto===true&&p.id){
        const [old]=await rows('select photo from padaasih.posts where id=$1',[p.id]);
        if(!old)stale();
        p.photo=old.photo;
      }
      const post = R.post(p);
      const photo = p.keepPhoto===true&&p.id ? post.photo : await normalize(post.photo);
      const values = [post.kind,post.title,post.body,post.url,post.area,post.day,post.category,post.price,post.published,photo,JSON.stringify(post.details)];
      const [row] = p.id ?
        await rows('update padaasih.posts set kind=$1,title=$2,body=$3,url=$4,area=$5,day=$6,category=$7,price=$8,published=$9,photo=$10,details=$11::jsonb,updated=now(),version=version+1 where id=$12 and version=$13 returning id',[...values,p.id,p.version]) :
        await rows('insert into padaasih.posts(kind,title,body,url,area,day,category,price,published,photo,details) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb) returning id',values);
      if (!row) stale();
      await log((post.published ? 'Terbit ' : 'Draf ') + post.kind,row.id);
    } else if (route === 'remove' && staff) {
      const [row] = await rows('delete from padaasih.posts where id=$1 and version=$2 and not published returning id',[p.id,p.version]);
      if (!row) stale();
      await log('Hapus draf',row.id);
    } else deny();
    return {};
  });
}
