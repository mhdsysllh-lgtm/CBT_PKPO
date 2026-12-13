import {createHmac,timingSafeEqual} from 'node:crypto';
const cookieName='pkpo_admin_session';
const ttl=8*60*60;
function signature(value){return createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(value).digest('base64url')}
export function createSession(){const payload=Buffer.from(JSON.stringify({role:'admin',exp:Math.floor(Date.now()/1000)+ttl})).toString('base64url');return `${payload}.${signature(payload)}`}
export function validSession(req){if(!process.env.ADMIN_SESSION_SECRET||process.env.ADMIN_SESSION_SECRET.length<32)return false;const raw=req.cookies.get(cookieName)?.value;if(!raw)return false;const parts=raw.split('.');if(parts.length!==2)return false;const [payload,mac]=parts;const expected=signature(payload);const a=Buffer.from(mac),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return false;try{const data=JSON.parse(Buffer.from(payload,'base64url').toString());return data.role==='admin'&&Number.isSafeInteger(data.exp)&&data.exp>Math.floor(Date.now()/1000)}catch{return false}}
export function setSession(response,value){response.cookies.set(cookieName,value,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/admin',maxAge:ttl});return response}
export function clearSession(response){response.cookies.set(cookieName,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/admin',maxAge:0});return response}
export function sameOrigin(req){const origin=req.headers.get('origin');if(!origin)return false;try{return new URL(origin).host===new URL(req.url).host}catch{return false}}
