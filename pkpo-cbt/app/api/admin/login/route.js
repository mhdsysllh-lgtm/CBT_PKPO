import {db} from '../../../../lib/db';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {NextResponse} from 'next/server';
import {createSession,setSession,sameOrigin} from '../../../../lib/admin-session';

export const runtime='nodejs';

export async function POST(req){
 if(!sameOrigin(req)){
  return NextResponse.json({error:'Asal permintaan tidak valid.'},{status:403});
 }
 try{
  const {password}=await req.json();
  const secret=process.env.ADMIN_RATE_LIMIT_SALT;
  if(!secret||secret.length<32||!process.env.ADMIN_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET.length<32||!process.env.ADMIN_PASSWORD){
   return NextResponse.json({error:'Konfigurasi keamanan belum lengkap.'},{status:503});
  }
  const a=Buffer.from(typeof password==='string'?password:'');
  const b=Buffer.from(process.env.ADMIN_PASSWORD);
  const correct=a.length===b.length&&timingSafeEqual(a,b);
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
  const hash=createHmac('sha256',secret).update(ip).digest('hex');
  const {data:allowed,error}=await db().rpc('check_admin_attempt',{p_ip_hash:hash,p_success:correct});
  if(error){
   console.error('admin login gate',error);
   return NextResponse.json({error:'Pemeriksaan keamanan gagal.'},{status:503});
  }
  if(!allowed)return NextResponse.json({error:'Akses ditolak atau batas percobaan tercapai.'},{status:429});
  return setSession(NextResponse.json({ok:true}),createSession());
 }catch(error){
  console.error('admin login unexpected error',error);
  return NextResponse.json({error:'Terjadi kesalahan saat login.'},{status:500});
 }
}
