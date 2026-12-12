begin;

alter table mares_em_acao.acoes
  add column tipo_limpeza text check (
    tipo_limpeza is null
    or (tipo = 'limpeza' and tipo_limpeza in ('praia', 'entorno_corpo_dagua', 'area_urbana'))
  );

update mares_em_acao.acoes
set tipo_limpeza = 'praia'
where tipo = 'limpeza' and tipo_limpeza is null;

commit;
