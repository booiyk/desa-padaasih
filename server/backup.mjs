import {openDB} from './db.mjs';
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, createCipheriv, createDecipheriv, scryptSync} from 'node:crypto';
function protect(data,read=false) {
  const pass=process.env.PA_BACKUP_KEY;
  if(!pass || pass.length<16) throw Error('Atur PA_BACKUP_KEY minimal 16 karakter.');
  const salt=read?data.subarray(0,16):randomBytes(16);
  const iv=read?data.subarray(16,28):randomBytes(12);
  const key=scryptSync(pass,salt,32,{N:131072,maxmem:192*1024*1024});
  const cipher=(read?createDecipheriv:createCipheriv)('aes-256-gcm',key,iv);
  if(read) cipher.setAuthTag(data.subarray(-16));
  const output=Buffer.concat([cipher.update(read?data.subarray(28,-16):data),cipher.final()]);
  return read?output:Buffer.concat([salt,iv,output,cipher.getAuthTag()]);
}
export async function backup(dir,file) {
  await stat(dir+'/pg/PG_VERSION');
  const {db,close}=await openDB(dir);
  try {
    const blob=await db.dumpDataDir('gzip');
    await writeFile(file,protect(Buffer.from(await blob.arrayBuffer())),{mode:0o600,flag:'wx'});
  } finally {await close();}
}
export async function daily(dir,live){
  if(!await stat(dir+'/pg/PG_VERSION').catch(e=>{if(e.code!=='ENOENT')throw e;}))return;
  const day=new Date(Date.now()+25200000).toISOString().slice(0,10);
  const folder=dir+'/snapshots';
  await mkdir(folder,{mode:0o700,recursive:true});
  const file=folder+'/'+day+'.backup';
  if(await stat(file).catch(e=>{if(e.code!=='ENOENT')throw e;}))return;
  const temp=file+'.'+randomBytes(6).toString('hex')+'.tmp';
  if(live){
    const blob=await live.dumpDataDir('gzip');
    await writeFile(temp,protect(Buffer.from(await blob.arrayBuffer())),{mode:0o600,flag:'wx'});
  }else await backup(dir,temp);
  const {rename}=await import('node:fs/promises');
  await rename(temp,file);
}
export async function restore(dir,file) {
  const blob=new Blob([protect(await readFile(file),true)],{type:'application/gzip'});
  await mkdir(dir,{mode:0o700});
  const {db,close}=await openDB(dir,undefined,blob);
  try {return (await db.query('select count(*) as total from padaasih.tickets')).rows[0].total;}
  finally {await close();}
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../.data/',import.meta.url));
  const [, ,mode, file]=process.argv;
  if (!file || !['save','restore'].includes(mode)) throw Error('Gunakan npm run backup -- save|restore nama.backup');
  await mkdir(root,{recursive:true,mode:0o700});
  if (mode==='save') {
    await backup(root+(process.env.PA_FOLDER==='restored'?'restored':'local'),file);
    console.log('Cadangan disimpan.');
  } else console.log('Jumlah tiket setelah pemulihan',await restore(root+'restored',file));
}
