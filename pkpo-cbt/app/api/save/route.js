import {db} from '../../../lib/db';
export async function POST(req){try{
 const {code,id,answer}=await req.json();
 if(!Number.isInteger(id)||id<1||id>35||!Number.isInteger(answer)||answer<0||answer>4)return Response.json({error:'Jawaban tidak valid.'},{status:400});
 const client=db();const [r,s]=await Promise.all([client.from('participants').select('*').eq('code',code).single(),client.from('exam_settings').select('*').eq('id',1).single()]);
 const p=r.data,settings=s.data;
 if(!p||!settings||!p.active||!p.started_at||p.finished_at)return Response.json({error:'Ujian tidak aktif.'},{status:403});
 const deadline=Math.min(new Date(p.started_at).getTime()+settings.duration_minutes*60000,settings.closes_at?new Date(settings.closes_at).getTime():Infinity);
 if(Date.now()>=deadline)return Response.json({error:'Waktu habis.'},{status:403});
 const {error}=await client.from('participants').update({answers:{...p.answers,[id]:answer}}).eq('code',code).is('finished_at',null);
 if(error)throw error;return Response.json({ok:true});
 }catch{return Response.json({error:'Gagal menyimpan jawaban.'},{status:500})}}
