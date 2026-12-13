import {questions} from './questions';
export async function finalizeParticipant(client,code){
 const {data:p,error}=await client.from('participants').select('*').eq('code',code).single();
 if(error||!p?.started_at)throw Error('Peserta tidak ditemukan');
 if(p.finished_at)return {score:p.score};
 const score=questions.reduce((sum,q)=>sum+(p.answers?.[q.id]===q.correct?q.points:0),0);
 const {data:updated,error:ue}=await client.from('participants').update({score,finished_at:new Date().toISOString()}).eq('code',code).is('finished_at',null).select('score').maybeSingle();
 if(ue)throw ue;
 if(updated)return {score:updated.score};
 const {data:latest,error:le}=await client.from('participants').select('score').eq('code',code).single();if(le)throw le;
 return {score:latest.score};
}
