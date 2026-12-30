-- Trabalho do escritório (sem projeto), como o do agente de Instagram
alter table trabalho_agente alter column projeto_id drop not null;

alter table instagram_roteiro drop constraint instagram_roteiro_fonte_check;
alter table instagram_roteiro add check (fonte in ('MANUAL', 'API', 'AGENTE'));
alter table instagram_cena drop constraint instagram_cena_fonte_check;
alter table instagram_cena add check (fonte in ('MANUAL', 'API', 'AGENTE'));

-- Um pedido aberto por escritório: o banco decide quando dois chegam juntos
create unique index trabalho_instagram_aberto on trabalho_agente (escritorio_id)
    where agente = 'instagram' and estado in ('ANDANDO', 'PRONTO', 'DEVOLVIDO');
