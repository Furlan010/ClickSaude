-- ClickSaúde: execute este arquivo no SQL Editor do Supabase.
-- A chave service_role NUNCA deve ser usada no navegador.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_clicksaude_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()); $$;
revoke all on function public.is_clicksaude_admin() from public;
grant execute on function public.is_clicksaude_admin() to authenticated;

drop policy if exists admin_users_read_own on public.admin_users;
create policy admin_users_read_own on public.admin_users for select to authenticated using (auth.uid() = user_id);

create table if not exists public.solicitacoes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(trim(full_name)) between 3 and 120),
  phone text not null check (char_length(trim(phone)) between 10 and 20),
  email text not null check (position('@' in email) > 1),
  main_reason text not null,
  symptoms_summary text not null check (char_length(trim(symptoms_summary)) between 6 and 1500),
  onset_time text not null,
  preferred_period text not null default 'Qualquer horário',
  lgpd_consent boolean not null default false check (lgpd_consent = true),
  status text not null default 'pendente' check (status in ('pendente','em_analise','concluido','cancelado')),
  internal_notes text not null default ''
);
alter table public.solicitacoes enable row level security;
drop policy if exists public_insert_solicitacoes on public.solicitacoes;

drop policy if exists admin_select_solicitacoes on public.solicitacoes;
create policy admin_select_solicitacoes on public.solicitacoes for select to authenticated using (public.is_clicksaude_admin());
drop policy if exists admin_update_solicitacoes on public.solicitacoes;
create policy admin_update_solicitacoes on public.solicitacoes for update to authenticated using (public.is_clicksaude_admin()) with check (public.is_clicksaude_admin());


create or replace function public.submit_solicitacao(
  p_full_name text, p_phone text, p_email text, p_main_reason text,
  p_symptoms_summary text, p_onset_time text, p_preferred_period text,
  p_lgpd_consent boolean
) returns jsonb language plpgsql security definer set search_path = public
as $$
declare created public.solicitacoes;
begin
  if p_lgpd_consent is distinct from true then raise exception 'Consentimento obrigatório.'; end if;
  if char_length(trim(coalesce(p_full_name,''))) not between 3 and 120 then raise exception 'Nome inválido.'; end if;
  if char_length(trim(coalesce(p_phone,''))) not between 10 and 20 then raise exception 'Telefone inválido.'; end if;
  if position('@' in coalesce(p_email,'')) < 2 then raise exception 'E-mail inválido.'; end if;
  if char_length(trim(coalesce(p_symptoms_summary,''))) not between 6 and 1500 then raise exception 'Relato inválido.'; end if;
  insert into public.solicitacoes(full_name,phone,email,main_reason,symptoms_summary,onset_time,preferred_period,lgpd_consent,status)
  values(trim(p_full_name),trim(p_phone),lower(trim(p_email)),left(trim(p_main_reason),160),trim(p_symptoms_summary),left(trim(p_onset_time),80),left(coalesce(p_preferred_period,'Qualquer horário'),80),true,'pendente')
  returning * into created;
  return jsonb_build_object('id',created.id,'created_at',created.created_at);
end; $$;
revoke all on function public.submit_solicitacao(text,text,text,text,text,text,text,boolean) from public;
grant execute on function public.submit_solicitacao(text,text,text,text,text,text,text,boolean) to anon,authenticated;

-- Chat: visitantes só acessam mensagens por RPC usando um token aleatório por sessão.
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  session_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  visitor_name text,
  visitor_contact text,
  status text not null default 'aberto' check (status in ('aberto','em_atendimento','encerrado')),
  human_requested boolean not null default false
);
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  sender text not null check (sender in ('visitor','admin','system')),
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_session_created_idx on public.chat_messages(session_id,created_at);
create index if not exists chat_sessions_last_message_idx on public.chat_sessions(last_message_at desc);
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- Permissões SQL para a API: leitura/atualização apenas para usuários autenticados;
-- RLS continua exigindo que o usuário esteja em admin_users.
grant usage on schema public to anon, authenticated;
revoke all on public.admin_users, public.solicitacoes, public.chat_sessions, public.chat_messages from anon;
grant select on public.admin_users to authenticated;
grant select, update on public.solicitacoes to authenticated;
grant select, update on public.chat_sessions to authenticated;
grant select on public.chat_messages to authenticated;
drop policy if exists admin_read_chat_sessions on public.chat_sessions;
create policy admin_read_chat_sessions on public.chat_sessions for select to authenticated using (public.is_clicksaude_admin());
drop policy if exists admin_update_chat_sessions on public.chat_sessions;
create policy admin_update_chat_sessions on public.chat_sessions for update to authenticated using (public.is_clicksaude_admin()) with check (public.is_clicksaude_admin());
drop policy if exists admin_read_chat_messages on public.chat_messages;
create policy admin_read_chat_messages on public.chat_messages for select to authenticated using (public.is_clicksaude_admin());

create or replace function public.chat_start(p_name text default null, p_contact text default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare s public.chat_sessions;
begin
  insert into public.chat_sessions(visitor_name,visitor_contact) values (nullif(left(trim(coalesce(p_name,'')),120),''),nullif(left(trim(coalesce(p_contact,'')),40),'')) returning * into s;
  insert into public.chat_messages(session_id,sender,body) values(s.id,'system','Conversa iniciada pelo site.');
  return jsonb_build_object('session_id',s.id,'session_token',s.session_token);
end; $$;

create or replace function public.chat_send(p_session_id uuid, p_session_token uuid, p_message text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare s public.chat_sessions;
begin
  if char_length(trim(coalesce(p_message,''))) not between 1 and 1000 then raise exception 'Mensagem inválida.'; end if;
  select * into s from public.chat_sessions where id=p_session_id and session_token=p_session_token for update;
  if not found or s.status='encerrado' then raise exception 'Sessão não encontrada ou encerrada.'; end if;
  insert into public.chat_messages(session_id,sender,body) values(p_session_id,'visitor',trim(p_message));
  update public.chat_sessions set last_message_at=now() where id=p_session_id;
  return jsonb_build_object('ok',true);
end; $$;

create or replace function public.chat_get_messages(p_session_id uuid, p_session_token uuid)
returns table(id bigint, sender text, body text, created_at timestamptz)
language plpgsql security definer set search_path = public
as $$
begin
  if not exists(select 1 from public.chat_sessions where chat_sessions.id=p_session_id and session_token=p_session_token) then raise exception 'Sessão inválida.'; end if;
  return query select m.id,m.sender,m.body,m.created_at from public.chat_messages m where m.session_id=p_session_id order by m.created_at asc limit 200;
end; $$;

create or replace function public.chat_request_human(p_session_id uuid, p_session_token uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  update public.chat_sessions set human_requested=true,status='em_atendimento',last_message_at=now()
  where id=p_session_id and session_token=p_session_token and status<>'encerrado';
  if not found then raise exception 'Sessão não encontrada.'; end if;
  return jsonb_build_object('ok',true);
end; $$;

create or replace function public.admin_chat_reply(p_session_id uuid, p_message text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_clicksaude_admin() then raise exception 'Acesso não autorizado.'; end if;
  if char_length(trim(coalesce(p_message,''))) not between 1 and 1000 then raise exception 'Mensagem inválida.'; end if;
  if not exists(select 1 from public.chat_sessions where id=p_session_id and status<>'encerrado') then raise exception 'Conversa indisponível.'; end if;
  insert into public.chat_messages(session_id,sender,body) values(p_session_id,'admin',trim(p_message));
  update public.chat_sessions set last_message_at=now(),human_requested=false,status='em_atendimento' where id=p_session_id;
  return jsonb_build_object('ok',true);
end; $$;

revoke all on function public.chat_start(text,text) from public;
revoke all on function public.chat_send(uuid,uuid,text) from public;
revoke all on function public.chat_get_messages(uuid,uuid) from public;
revoke all on function public.chat_request_human(uuid,uuid) from public;
revoke all on function public.admin_chat_reply(uuid,text) from public;
grant execute on function public.chat_start(text,text) to anon,authenticated;
grant execute on function public.chat_send(uuid,uuid,text) to anon,authenticated;
grant execute on function public.chat_get_messages(uuid,uuid) to anon,authenticated;
grant execute on function public.chat_request_human(uuid,uuid) to anon,authenticated;
grant execute on function public.admin_chat_reply(uuid,text) to authenticated;

-- Depois de criar o usuário em Authentication > Users, substitua o UUID abaixo
-- e execute: insert into public.admin_users(user_id) values ('UUID-DO-USUARIO');
