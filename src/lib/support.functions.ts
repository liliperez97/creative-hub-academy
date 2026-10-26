import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const sendSupport=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>z.object({subject:z.string().trim().min(1).max(200),message:z.string().trim().min(1).max(5000)}).parse(input)).handler(async({data,context})=>{const {error}=await context.supabase.from('support_submissions').insert({user_id:context.userId,...data});if(error)throw new Error('No se pudo enviar la incidencia. Máximo cinco solicitudes por hora.');return {ok:true};});
