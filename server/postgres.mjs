import pg from 'pg';
// Mode terkelola hanya membuka basis data yang sudah diprovisi.
export function hostedOptions(env){
  const host=env.PA_SUPABASE_DB_HOST||'';
  if(!/^db\.[a-z0-9]{20}\.supabase\.co$/.test(host)||
     !env.PA_SUPABASE_DB_PASSWORD||env.PA_SUPABASE_CONFIRM!==host||
     !/^-----BEGIN CERTIFICATE-----/.test(env.PA_SUPABASE_CA||''))throw Error('Konfigurasi PostgreSQL terkelola belum lengkap.');
  return {host,user:'padaasih_backend',database:'postgres',port:5432,
    password:env.PA_SUPABASE_DB_PASSWORD,ssl:{ca:env.PA_SUPABASE_CA,rejectUnauthorized:true,servername:host}};
}
export function connectHosted(){
  return adapter(hostedOptions(process.env));
}
export async function connectLocal(){
  const port=Number(process.env.PA_PG_PORT);
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Periksa PA_PG_PORT');
  return adapter({host:'127.0.0.1',port,user:'postgres',password:process.env.PA_PG_PASSWORD,database:'postgres'});
}
function adapter(config){
  const pool=new pg.Pool({...config,max:4,connectionTimeoutMillis:4000,statement_timeout:10000});
  return {query:(...args)=>pool.query(...args),close:()=>pool.end(),
    async transaction(fn){
      const c=await pool.connect();
      try{
        await c.query('BEGIN');
        const result=await fn({query:(...args)=>c.query(...args),exec:sql=>c.query(sql)});
        await c.query('COMMIT');
        return result;
      }catch(e){await c.query('ROLLBACK');throw e;}
      finally{c.release();}
    }};
}
