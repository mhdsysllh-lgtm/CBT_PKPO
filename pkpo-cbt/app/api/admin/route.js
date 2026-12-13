import {clearSession,sameOrigin} from '../../../../lib/admin-session';
export async function POST(req){if(!sameOrigin(req))return Response.json({error:'Asal permintaan tidak valid.'},{status:403});return clearSession(Response.json({ok:true}))}
