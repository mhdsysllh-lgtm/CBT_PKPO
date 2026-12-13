import {db} from '../../../lib/db';
import {publicQuestions} from '../../../lib/questions';
import {finalizeParticipant} from '../../../lib/finalize';
export async function POST(req){try{
 const {code,name,unit}=await req.json();
 if(!/^[A-Za-z0-9-]{4,40}$/.test(code||'')||typeof name!=='string'||typeof unit!=='string'||!name.trim()||!unit.trim()||name.length>120||unit.length>120)return Response.json({error:'Isi identitas dan kode dengan benar.'},{status:400});
 const client=db();let {data:p,error}=await client.from('participants').select('*').eq('code',code).single();
 if(error||!p)return Response.json({error:'Kode peserta tidak ditemukan.'},{status:404});
 if(!p.active)return Response.json({error:'Kode peserta dinonaktifkan.'},{status:403});
 if(p.finished_at)return Response.json({done:true,score:p.score});
 const {data:cfg,error:ce}=await client.from('exam_settings').select('*').eq('id',1).single();if(ce)throw ce;
 const now=Date.now();
 if(!p.started_at){
  if(cfg.opens_at&&now<new Date(cfg.opens_at).getTime())return Response.json({error:'Periode ujian belum dibuka.'},{status:403});
  if(cfg.closes_at&&now>=new Date(cfg.closes_at).getTime())return Response.json({error:'Periode ujian sudah ditutup.'},{status:403});
  const deadline=new Date(Math.min(now+cfg.duration_minutes*60000,cfg.closes_at?new Date(cfg.closes_at).getTime():Infinity)).toISOString();
  const result=await client.from('participants').update({name:name.trim(),unit:unit.trim(),started_at:new Date(now).toISOString(),deadline_at:deadline}).eq('code',code).is('started_at',null).select().single();
  if(result.data)p=result.data;else{const r=await client.from('participants').select('*').eq('code',code).single();if(!r.data)throw Error('Gagal memuat peserta');p=r.data}
 }
 if(p.name!==name.trim()||p.unit!==unit.trim())return Response.json({error:'Kode sudah digunakan dengan identitas berbeda.'},{status:403});
 if(!p.deadline_at)return Response.json({error:'Deadline peserta lama belum ditetapkan. Hubungi panitia.'},{status:409});
 if(Date.now()>=new Date(p.deadline_at).getTime()){
  const result=await finalizeParticipant(client,code);
  return Response.json({done:true,score:result.score});
 }
 return Response.json({questions:publicQuestions,answers:p.answers,deadline:new Date(p.deadline_at).getTime()});
 }catch(e){console.error('entry error',e);return Response.json({error:'Gagal memulai atau melanjutkan ujian.'},{status:500})}}
