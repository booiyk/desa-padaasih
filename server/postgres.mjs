import pg from 'pg';
// Koneksi PostgreSQL lokal, termasuk port Supabase lokal. Tidak memakai proyek cloud.
export async function connectLocal(){
  const port=Number(process.env.PA_PG_PORT);
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Periksa PA_PG_PORT');
  const pool=new pg.Pool({host:'127.0.0.1',port,user:'postgres',password:process.env.PA_PG_PASSWORD,database:'postgres',max:4,connectionTimeoutMillis:4000});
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
