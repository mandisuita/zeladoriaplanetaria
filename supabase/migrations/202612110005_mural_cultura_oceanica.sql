begin;

-- The shared mural will read only approved submissions after moderation is enabled.
create schema cultura_oceanica;
revoke all on schema cultura_oceanica from public, anon, authenticated;

create table cultura_oceanica.contribuicoes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  autor_id uuid references auth.users(id) on delete set null,
  assinatura text check (char_length(assinatura) <= 60),
  tipo text not null check (tipo in ('principios','contribuicao')),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  respostas jsonb,
  vinculo text,
  formato text,
  descricao text check (char_length(descricao) <= 2500),
  link text check (char_length(link) <= 400 and link like 'https://%'),
  chave_anexo text,
  estado text not null default 'pendente' check (estado in ('pendente','aprovado','recusado','arquivado')),
  revisado_por uuid references auth.users(id) on delete set null,
  revisado_em timestamptz,
  check (
    (tipo = 'principios' and respostas is not null and jsonb_typeof(respostas) = 'object')
    or (tipo = 'contribuicao' and nullif(btrim(descricao), '') is not null and respostas is null)
  )
);

create index cultura_contribuicoes_estado_data_idx on cultura_oceanica.contribuicoes (estado,criado_em desc);
alter table cultura_oceanica.contribuicoes enable row level security;
revoke all on cultura_oceanica.contribuicoes from public, anon, authenticated;

commit;
