-- O que o sistema acrescenta ao pedido quando o agente começa a partir de uma entrega aprovada. Não aparece no título.
alter table trabalho_agente add column instrucoes text;
