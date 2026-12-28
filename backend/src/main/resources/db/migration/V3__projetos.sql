create table cliente (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    nome text not null,
    email text,
    telefone text,
    criado_em timestamptz not null
);

create table projeto (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    cliente_id uuid not null references cliente (id),
    nome text not null,
    prazo date not null,
    area_m2 numeric(10, 2) not null check (area_m2 > 0),
    etapa text not null default 'BRIEFING'
        check (etapa in ('BRIEFING', 'ESTUDO_PRELIMINAR', 'ANTEPROJETO', 'EXECUTIVO', 'OBRA')),
    criado_em timestamptz not null
);

create index projeto_escritorio_prazo on projeto (escritorio_id, prazo);
create index cliente_escritorio_nome on cliente (escritorio_id, nome);
