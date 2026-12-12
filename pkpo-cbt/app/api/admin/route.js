import {db} from '../../../lib/db';
import {randomBytes} from 'node:crypto';
export async function POST(req){
 try{
  const body=await req.json();
  if(!process.env.ADMIN_PASSWORD||body.password!==process.env.ADMIN_PASSWORD)return Response.json({error:'Akses ditolak.'},{status:401});
  const client=db();const action=body.action||'list';
  if(action==='generate'){
   const count=Number(body.count);
   if(!Number.isInteger(count)||count<1||count>100)return Response.json({error:'Jumlah harus 1 sampai 100.'},{status:400});
   const items=Array.from({length:count},()=>({code:'PKPO-'+randomBytes(7).toString('hex').toUpperCase()}));
   const {data,error}=await client.from('participants').insert(items).select('code');
   if(error)throw error;
   // Continue to refreshed listing after creation.
   body._created=data;
  }
  if(action==='toggle'){
   if(typeof body.code!=='string'||typeof body.active!=='boolean')return Response.json({error:'Data tidak valid.'},{status:400});
   const {data,error}=await client.from('participants').update({active:body.active}).eq('code',body.code).select('code').single();
   if(error||!data)throw error||Error('Kode tidak ditemukan');
  }
  if(action==='settings'){
   const duration=Number(body.duration_minutes),passing=Number(body.passing_score);
   const open=body.opens_at?new Date(body.opens_at):null,close=body.closes_at?new Date(body.closes_at):null;
   if(!Number.isInteger(duration)||duration<5||duration>240||!Number.isInteger(passing)||passing<0||passing>100||open&&isNaN(open.getTime())||close&&isNaN(close.getTime())||open&&close&&open>=close)return Response.json({error:'Pengaturan jadwal atau nilai tidak valid.'},{status:400});
   const {error}=await client.from('exam_settings').upsert({id:1,opens_at:open?.toISOString()||null,closes_at:close?.toISOString()||null,duration_minutes:duration,passing_score:passing});if(error)throw error;
  }
  const [r,s]=await Promise.all([client.from('participants').select('code,name,unit,started_at,finished_at,score,active').order('started_at',{ascending:false}),client.from('exam_settings').select('*').eq('id',1).single()]);
  if(r.error||s.error)throw r.error||s.error;
  return Response.json({rows:r.data,settings:s.data,created:body._created});
 }catch(e){console.error('admin error',e);return Response.json({error:'Operasi gagal. Pastikan upgrade-v2.sql sudah dijalankan.'},{status:500})}
}
