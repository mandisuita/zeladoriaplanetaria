begin;

-- Records are kept private pending authentication and moderation configuration.
alter table mares_em_acao.acoes
  add column tipo text not null default 'limpeza' check (tipo in ('limpeza', 'relato')),
  add column categoria_relato text,
  add column descricao_relato text,
  add column sugestao_cuidado text,
  add column identificacao_especie text,
  add column confianca_identificacao text,
  add column criancas_adolescentes integer check (criancas_adolescentes >= 0),
  add column adultos integer check (adultos >= 0),
  add column pulso_do_tempo jsonb not null default '{}'::jsonb
    check (jsonb_typeof(pulso_do_tempo) = 'object'),
  add column retrato_do_territorio jsonb not null default '{}'::jsonb
    check (jsonb_typeof(retrato_do_territorio) = 'object'),
  add column ods smallint[] not null default '{}'
    check (array_position(ods, null) is null and ods <@ array[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]::smallint[]),
  add column contribuicao_ods text,
  add constraint relato_com_ponto check (
    tipo <> 'relato' or (
      nullif(btrim(categoria_relato), '') is not null
      and nullif(btrim(descricao_relato), '') is not null
      and latitude is not null and longitude is not null
    )
  ),
  add constraint participantes_consistentes check (
    participantes is null or criancas_adolescentes is null or adultos is null
    or participantes = criancas_adolescentes + adultos
  );

alter table mares_em_acao.residuos add column descricao_outros text;

create table mares_em_acao.comentarios (
  id uuid primary key default gen_random_uuid(),
  acao_id uuid not null references mares_em_acao.acoes(id) on delete cascade,
  autor_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  texto text not null check (char_length(btrim(texto)) between 1 and 600),
  estado text not null default 'pendente' check (estado in ('pendente','aprovado','recusado'))
);

create index mares_comentarios_acao_idx on mares_em_acao.comentarios (acao_id);
alter table mares_em_acao.comentarios enable row level security;
revoke all on mares_em_acao.comentarios from public, anon, authenticated;

commit;
