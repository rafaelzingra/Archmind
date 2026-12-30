-- Parar o agente e excluir o trabalho (feature 038)
-- PDF do caderno enviado pela rodada em andamento: só vira o caderno do trabalho quando o resultado chega
alter table trabalho_agente add column caderno_pendente_chave text, add column caderno_pendente_tamanho bigint;

-- Marca que sobrevive à exclusão do trabalho: o PDF continua sendo "entrega de agente" em Arquivos
alter table arquivo_versao add column entrega_agente text;
update arquivo_versao v set entrega_agente = t.agente from trabalho_agente t where t.id = v.trabalho_id;

alter table trabalho_agente drop constraint trabalho_agente_estado_check;
alter table trabalho_agente add constraint trabalho_agente_estado_check
    check (estado in ('ANDANDO', 'PRONTO', 'APROVADO', 'DEVOLVIDO', 'FALHOU', 'PARADO'));
