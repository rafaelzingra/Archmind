-- PDF da entrega aprovada de um agente, guardado entre os arquivos do projeto
alter table arquivo_versao add column trabalho_id uuid references trabalho_agente (id);
create unique index arquivo_versao_trabalho on arquivo_versao (trabalho_id) where trabalho_id is not null;
