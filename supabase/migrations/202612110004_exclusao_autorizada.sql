begin;

-- Administrator membership is managed by a trusted database operator.
create table mares_em_acao.administradores (
  usuario_id uuid primary key references auth.users(id) on delete cascade
);
alter table mares_em_acao.administradores enable row level security;
revoke all on mares_em_acao.administradores from public, anon, authenticated;

-- Keep a removal record for accountability and recovery.
alter table mares_em_acao.acoes
  alter column responsavel_id set default auth.uid(),
  add column excluida_em timestamptz,
  add column excluida_por uuid references auth.users(id) on delete set null;

-- Future create endpoints must assign responsavel_id using auth.uid()
-- and omit it from writable fields. Public queries must omit archived records.
create function public.mares_em_acao_excluir(acao_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  solicitante uuid := auth.uid();
begin
  if solicitante is null then
    return false;
  end if;

  update mares_em_acao.acoes as a
  set estado = 'arquivada',
      excluida_em = now(),
      excluida_por = solicitante
  where a.id = acao_id
    and a.excluida_em is null
    and (
      a.responsavel_id = solicitante
      or exists (
        select 1 from mares_em_acao.administradores as admin
        where admin.usuario_id = solicitante
      )
    );
  return found;
end;
$$;

revoke all on function public.mares_em_acao_excluir(uuid) from public, anon, authenticated;
grant execute on function public.mares_em_acao_excluir(uuid) to authenticated;

commit;
