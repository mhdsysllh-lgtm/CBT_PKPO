import {db} from '../../../../lib/db';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {createSession,setSession,sameOrigin} from '../../../../lib/admin-session';
export const runtime='nodejs';
export async function POST(req){
 if(!sameOrigin(req))return Response.json({error:'Asal permintaan tidak valid.'},{status:403});
 try{
  const {password}=await req.json();const secret=process.env.ADMIN_RATE_LIMIT_SALT;
  if(!secret||secret.length<32||!process.env.ADMIN_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET.length<32||!process.env.ADMIN_PASSWORD)return Response.json({error:'Konfigurasi keamanan belum lengkap.'},{status:503});
  const a=Buffer.from(typeof password==='string'?password:''),b=Buffer.from(process.env.ADMIN_PASSWORD);
  const correct=a.length===b.length&&timingSafeEqual(a,b);
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
  const hash=createHmac('sha256',secret).update(ip).digest('hex');
  const {data:allowed,error}=await db().rpc('check_admin_attempt',{p_ip_hash:hash,p_success:correct});
  if(error){console.error('admin login gate',error);return Response.json({error:'Pemeriksaan keamanan gagal.'},{status:503})}
  if(!allowed)return Response.json({error:'Akses ditolak atau batas percobaan tercapai.'},{status:429});
  return setSession(Response.json({ok:true}),createSession());
 }catch{return Response.json({error:'Permintaan tidak valid.'},{status:400})}
}
