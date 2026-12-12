begin;

-- The pilot keeps records in each browser. These tables are for the shared phase.
-- Access stays restricted until authentication and publication rules are defined.
create schema mares_em_acao;
revoke all on schema mares_em_acao from public, anon, authenticated;

create table mares_em_acao.acoes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  responsavel_id uuid references auth.users(id) on delete set null,
  estado text not null default 'pendente'
    check (estado in ('pendente', 'aprovada', 'arquivada')),
  nome text not null check (char_length(btrim(nome)) between 1 and 160),
  nome_registrante text,
  instituicoes text,
  escola text,
  turma text,
  data_acao date not null,
  municipio_uf text not null check (char_length(btrim(municipio_uf)) between 1 and 120),
  local text not null check (char_length(btrim(local)) between 1 and 160),
  trecho text,
  ambiente text,
  metodo text,
  distancia_m numeric check (distancia_m >= 0),
  area_m2 numeric check (area_m2 >= 0),
  duracao_min integer check (duracao_min > 0),
  participantes integer check (participantes > 0),
  latitude numeric check (latitude between -90 and 90),
  longitude numeric check (longitude between -180 and 180),
  tempo text,
  vento_direcao text,
  vento_intensidade text,
  vento_kmh numeric check (vento_kmh >= 0),
  temperatura_ar_c numeric,
  temperatura_agua_c numeric,
  temperatura_areia_c numeric,
  areia_granulometria text,
  areia_cor text,
  praia_tipo text,
  unidade_conservacao text,
  unidade_nome text,
  -- General observations in both objects, without identifying residents.
  comunidades jsonb not null default '{}'::jsonb
    check (jsonb_typeof(comunidades) = 'object'),
  infraestrutura jsonb not null default '{}'::jsonb
    check (jsonb_typeof(infraestrutura) = 'object'),
  destaque text,
  problemas_ambientais text,
  peso_total_kg numeric check (peso_total_kg >= 0),
  destinacao text,
  check ((latitude is null) = (longitude is null))
);

create table mares_em_acao.residuos (
  id uuid primary key default gen_random_uuid(),
  acao_id uuid not null references mares_em_acao.acoes(id) on delete cascade,
  categoria text not null check (char_length(btrim(categoria)) between 1 and 160),
  quantidade integer check (quantidade >= 0),
  peso_kg numeric check (peso_kg >= 0),
  check (quantidade is not null or peso_kg is not null)
);

create index mares_acoes_data_idx on mares_em_acao.acoes (data_acao desc);
create index mares_residuos_acao_idx on mares_em_acao.residuos (acao_id);

alter table mares_em_acao.acoes enable row level security;
alter table mares_em_acao.residuos enable row level security;
revoke all on all tables in schema mares_em_acao from public, anon, authenticated;

commit;
