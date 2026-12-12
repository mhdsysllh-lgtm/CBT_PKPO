import {db} from '../../../lib/db';
import {publicQuestions} from '../../../lib/questions';
export async function POST(req){try{
 const {code,name,unit}=await req.json();
 if(!/^[A-Za-z0-9-]{4,40}$/.test(code||'')||!name?.trim()||!unit?.trim()||name.length>120||unit.length>120)return Response.json({error:'Isi identitas dan kode dengan benar.'},{status:400});
 const client=db();const {data:p,error}=await client.from('participants').select('*').eq('code',code).single();
 if(error||!p)return Response.json({error:'Kode peserta tidak ditemukan.'},{status:404});
 if(!p.active)return Response.json({error:'Kode peserta dinonaktifkan.'},{status:403});
 if(p.finished_at)return Response.json({done:true,score:p.score});
 const {data:settings,error:se}=await client.from('exam_settings').select('*').eq('id',1).single();if(se)throw se;
 const now=Date.now();
 if(!p.started_at){
  if(settings.opens_at&&now<new Date(settings.opens_at).getTime())return Response.json({error:'Periode ujian belum dibuka.'},{status:403});
  if(settings.closes_at&&now>=new Date(settings.closes_at).getTime())return Response.json({error:'Periode ujian sudah ditutup.'},{status:403});
  const result=await client.from('participants').update({name:name.trim(),unit:unit.trim(),started_at:new Date().toISOString()}).eq('code',code).is('started_at',null).select().single();
  if(result.data)Object.assign(p,result.data);else {const r=await client.from('participants').select('*').eq('code',code).single();if(!r.data)throw Error('Cannot load participant');Object.assign(p,r.data)}
 }
 if(p.name!==name.trim()||p.unit!==unit.trim())return Response.json({error:'Kode sudah digunakan dengan identitas berbeda.'},{status:403});
 const deadline=Math.min(new Date(p.started_at).getTime()+settings.duration_minutes*60000,settings.closes_at?new Date(settings.closes_at).getTime():Infinity);
 if(now>=deadline)return Response.json({expired:true,error:'Waktu ujian telah berakhir. Hubungi panitia.'},{status:403});
 return Response.json({questions:publicQuestions,answers:p.answers,deadline});
 }catch(e){console.error(e);return Response.json({error:'Gagal memulai ujian.'},{status:500})}}
