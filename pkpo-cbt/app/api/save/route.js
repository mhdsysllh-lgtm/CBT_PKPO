import {db} from '../../../lib/db';
export async function POST(req){
 try{
  const {code,id,answer}=await req.json();
  if(typeof code!=='string'||!/^[A-Za-z0-9-]{4,40}$/.test(code)||!Number.isInteger(id)||id<1||id>35||!Number.isInteger(answer)||answer<0||answer>4)
   return Response.json({error:'Jawaban tidak valid.'},{status:400});
  const {data,error}=await db().rpc('save_pkpo_answer',{p_code:code,p_id:id,p_answer:answer});
  if(error)throw error;
  if(data!==true)return Response.json({error:'Ujian sudah berakhir atau kode tidak aktif.'},{status:403});
  return Response.json({ok:true});
 }catch(e){console.error('save error',e);return Response.json({error:'Jawaban gagal disimpan. Periksa koneksi dan coba lagi.'},{status:500})}
}
