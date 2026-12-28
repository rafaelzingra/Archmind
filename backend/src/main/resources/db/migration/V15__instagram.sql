create table instagram_semana (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    inicio date not null,
    visualizacoes bigint check (visualizacoes >= 0 and visualizacoes <= 999999999),
    seguidores bigint check (seguidores >= 0 and seguidores <= 999999999),
    interacoes bigint check (interacoes >= 0 and interacoes <= 999999999),
    visitas_perfil bigint check (visitas_perfil >= 0 and visitas_perfil <= 999999999),
    fonte text not null default 'MANUAL' check (fonte in ('MANUAL', 'API')),
    criado_em timestamptz not null,
    unique (escritorio_id, inicio),
    check (extract(isodow from inicio) = 1),
    check (visualizacoes is not null or seguidores is not null or interacoes is not null or visitas_perfil is not null)
);

create table instagram_publicacao (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    titulo text not null,
    formato text not null check (formato in ('VIDEO', 'CARROSSEL', 'FOTO')),
    publicada_em date not null,
    visualizacoes bigint not null check (visualizacoes >= 0 and visualizacoes <= 999999999),
    fonte text not null default 'MANUAL' check (fonte in ('MANUAL', 'API')),
    criado_em timestamptz not null
);

create index instagram_publicacao_escritorio on instagram_publicacao (escritorio_id, visualizacoes desc);

create table instagram_roteiro (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    titulo text not null,
    formato text not null,
    tarefa_id uuid references tarefa (id) on delete set null,
    fonte text not null default 'MANUAL' check (fonte in ('MANUAL', 'API')),
    criado_em timestamptz not null
);

create index instagram_roteiro_escritorio on instagram_roteiro (escritorio_id, criado_em desc);

create table instagram_cena (
    roteiro_id uuid not null references instagram_roteiro (id) on delete cascade,
    ordem int not null,
    quando text not null,
    texto text not null,
    fonte text not null default 'MANUAL' check (fonte in ('MANUAL', 'API')),
    primary key (roteiro_id, ordem)
);
