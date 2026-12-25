import {openDB,hash} from './db.mjs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

// Hanya operator mesin lokal dengan server berhenti. Tidak tersedia melalui HTTP.
export async function maintain(db,action,arg,confirm,password) {
  if(action==='reset'){
    if(!password||password.length<12||password.length>128)throw Error('Gunakan PA_NEW_PASSWORD 12–128 karakter.');
    const digest=await hash(password);
    const {rows}=await db.query('update padaasih.accounts set password_hash=$1 where username=$2 returning username',[digest,arg]);
    if(!rows.length)throw Error('Akun tidak ditemukan.');
    return 'Sandi diganti.';
  }
  if(action!=='retention'||!/^\d{1,5}$/.test(arg)||Number(arg)<1)throw Error('Pilih reset nama_akun atau retention jumlah_hari.');
  const where="where status in ('Selesai','Ditolak') and coalesce((history->-1->>'at')::timestamptz,created)<now()-make_interval(days=>$1)";
  if(confirm!=='--hapus'){
    const {rows}=await db.query('select count(*) as total from padaasih.tickets '+where,[Number(arg)]);
    return 'Tiket yang memenuhi kriteria (belum dihapus) '+rows[0].total;
  }
  const {rows}=await db.query('delete from padaasih.tickets '+where+' returning code',[Number(arg)]);
  return 'Tiket dihapus '+rows.length;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const folder=process.env.PA_FOLDER==='restored'?'restored':'local';
  const {db,close}=await openDB(fileURLToPath(new URL('../.data/'+folder,import.meta.url)));
  try {console.log(await maintain(db,process.argv[2],process.argv[3],process.argv[4],process.env.PA_NEW_PASSWORD));}
  finally {await close();}
}
