create table instagram_conexao (
    escritorio_id uuid primary key references escritorio (id),
    situacao text not null check (situacao in ('DESCONECTADA', 'ESCOLHER', 'CONECTADA', 'VENCIDA')),
    conta_id text,
    usuario text,
    token_cifrado bytea,
    vence_em timestamptz,
    contas_pendentes jsonb,
    atualizada_em timestamptz,
    ultima_manual_em timestamptz,
    sincronizando_desde timestamptz,
    ultimo_erro text,
    criado_em timestamptz not null
);

create table instagram_estado_login (
    state_hash text primary key,
    escritorio_id uuid not null references escritorio (id) on delete cascade,
    expira_em timestamptz not null
);

alter table instagram_semana drop constraint instagram_semana_escritorio_id_inicio_key;
alter table instagram_semana add constraint instagram_semana_chave unique (escritorio_id, inicio, fonte);

alter table instagram_publicacao add column externo_id text;
alter table instagram_publicacao add constraint instagram_publicacao_externo unique (escritorio_id, externo_id);
