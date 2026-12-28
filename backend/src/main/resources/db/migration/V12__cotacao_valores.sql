alter table cotacao add column valor_levantamento bigint check (valor_levantamento >= 0 and valor_levantamento <= 9999999999);
alter table cotacao add column valor_estudo bigint check (valor_estudo >= 0 and valor_estudo <= 9999999999);
alter table cotacao add column valor_anteprojeto bigint check (valor_anteprojeto >= 0 and valor_anteprojeto <= 9999999999);
alter table cotacao add column valor_executivo bigint check (valor_executivo >= 0 and valor_executivo <= 9999999999);
