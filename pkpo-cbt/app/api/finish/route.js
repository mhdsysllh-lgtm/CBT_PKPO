import {db} from '../../../lib/db';
import {finalizeParticipant} from '../../../lib/finalize';
export async function POST(req){try{
 const {code}=await req.json();
 if(typeof code!=='string'||!/^[A-Za-z0-9-]{4,40}$/.test(code))return Response.json({error:'Kode tidak valid.'},{status:400});
 const result=await finalizeParticipant(db(),code);
 return Response.json(result);
 }catch(e){console.error('finish error',e);return Response.json({error:'Gagal menyelesaikan ujian.'},{status:500})}}
