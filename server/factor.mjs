import {Secret,TOTP} from 'otpauth';
function counter(secret,code) {
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
  const timestamp=Date.now();
  const delta=new TOTP({secret}).validate({token:code,timestamp,window:1});
  return delta===null?null:Math.floor(timestamp/30000)+delta;
}
export async function verify(db,user,code){
  if(!user.otp_secret)return true;
  const step=counter(user.otp_secret,code);
  if(step===null)return false;
  return !!(await db.query('update padaasih.accounts set otp_step=$2 where id=$1 and otp_secret=$3 and otp_step<$2 returning id',[user.id,step,user.otp_secret])).rows.length;
}
export function enroll(session,name){
  const otp=new TOTP({issuer:'Padaasih Lokal',label:name,secret:new Secret({size:20})});
  session.pending={secret:otp.secret.base32,until:Date.now()+300000};
  return {uri:otp.toString(),key:otp.secret.base32};
}
export async function confirmFactor(db,session,code){
  if(!session?.pending||session.pending.until<Date.now())return false;
  const secret=session.pending.secret,step=counter(secret,code);
  if(step===null)return false;
  delete session.pending;
  return !!(await db.query('update padaasih.accounts set otp_secret=$2,otp_step=$3 where id=$1 and otp_secret is null returning id',[session.uid,secret,step])).rows.length;
}
