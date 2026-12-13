import {db} from '../../../lib/db';
import {randomBytes,timingSafeEqual,createHmac} from 'node:crypto';
import {finalizeParticipant} from '../../../lib/finalize';
export const runtime='nodejs';
function equalPassword(input){const expected=process.env.ADMIN_PASSWORD;if(!expected||typeof input!=='string')return false;const a=Buffer.from(input),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b)}
export async function POST(req){
 try{
  const body=await req.json();
  // Use platform-provided client IP header; never expose/store raw IP.
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
  const salt=process.env.ADMIN_RATE_LIMIT_SALT;
  if(!salt||salt.length<32)return Response.json({error:'Konfigurasi keamanan admin belum lengkap.'},{status:503});
  const hash=createHmac('sha256',salt).update(ip).digest('hex');
  const client=db();
  const {data:allowed,error:limitError}=await client.rpc('check_admin_attempt',{p_ip_hash:hash,p_success:equalPassword(body.password)});
  if(limitError){console.error('admin gate',limitError);return Response.json({error:'Pemeriksaan keamanan tidak tersedia.'},{status:503})}
  if(!allowed)return Response.json({error:'Akses ditolak atau terlalu banyak percobaan. Coba lagi setelah 15 menit.'},{status:429});
  const action=body.action||'list';let created=null,synced=0,skipped=0;
  if(action==='generate'){
   const count=Number(body.count);if(!Number.isInteger(count)||count<1||count>100)return Response.json({error:'Jumlah harus 1-100.'},{status:400});
   const items=Array.from({length:count},()=>({code:'PKPO-'+randomBytes(7).toString('hex').toUpperCase()}));
   const {data,error}=await client.from('participants').insert(items).select('code');if(error)throw error;created=data;
  }else if(action==='toggle'){
   if(typeof body.code!=='string'||typeof body.active!=='boolean')return Response.json({error:'Data tidak valid.'},{status:400});
   const {data,error}=await client.from('participants').update({active:body.active}).eq('code',body.code).select('code').maybeSingle();if(error||!data)throw error||Error('Kode tidak ditemukan');
  }else if(action==='settings'){
   const duration=Number(body.duration_minutes),passing=Number(body.passing_score),open=body.opens_at?new Date(body.opens_at):null,close=body.closes_at?new Date(body.closes_at):null;
   if(!Number.isInteger(duration)||duration<5||duration>240||!Number.isInteger(passing)||passing<0||passing>100||open&&isNaN(open.getTime())||close&&isNaN(close.getTime())||open&&close&&open>=close)return Response.json({error:'Pengaturan tidak valid.'},{status:400});
   const {error}=await client.from('exam_settings').upsert({id:1,opens_at:open?.toISOString()||null,closes_at:close?.toISOString()||null,duration_minutes:duration,passing_score:passing});if(error)throw error;
  }else if(action==='sync'){
   const {data:expired,error}=await client.from('participants').select('code').is('finished_at',null).not('started_at','is',null).not('deadline_at','is',null).lte('deadline_at',new Date().toISOString()).limit(100);
   if(error)throw error;
   for(const p of expired){try{await finalizeParticipant(client,p.code);synced++}catch(e){skipped++;console.error('sync failed',e)}}
  }else if(action!=='list')return Response.json({error:'Aksi tidak dikenal.'},{status:400});
  if(action!=='list'){
   const details=action==='generate'?{count:created.length}:action==='toggle'?{code:body.code,active:body.active}:action==='settings'?{duration_minutes:Number(body.duration_minutes),passing_score:Number(body.passing_score)}:{synced,skipped};
   const {error:ae}=await client.from('admin_audit_log').insert({action,details});if(ae)console.error('audit write failed',ae);
  }
  const [r,s]=await Promise.all([client.from('participants').select('code,name,unit,started_at,finished_at,deadline_at,score,active').order('started_at',{ascending:false}).limit(5000),client.from('exam_settings').select('*').eq('id',1).single()]);
  if(r.error||s.error)throw r.error||s.error;
  return Response.json({rows:r.data,settings:s.data,created,synced,skipped});
 }catch(e){console.error('admin error',e);return Response.json({error:'Operasi gagal. Periksa konfigurasi server.'},{status:500})}
}
