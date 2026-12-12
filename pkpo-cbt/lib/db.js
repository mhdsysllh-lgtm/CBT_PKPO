import {createClient} from '@supabase/supabase-js';
export function db(){return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})}
export const deadline=p=>new Date(p.started_at).getTime()+45*60*1000;
