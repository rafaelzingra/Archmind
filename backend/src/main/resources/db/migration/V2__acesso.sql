create table escritorio (
    id uuid primary key,
    nome text not null,
    criado_em timestamptz not null
);

create table usuario (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    nome text not null,
    email text not null,
    senha_hash text not null,
    papel text not null check (papel in ('TITULAR', 'EQUIPE')),
    criado_em timestamptz not null
);

create unique index usuario_email_unico on usuario (lower(email));

create table tentativa_login (
    email_normalizado text primary key,
    falhas integer not null,
    bloqueado_ate timestamptz
);

create table convite (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    email text not null,
    papel text not null check (papel in ('TITULAR', 'EQUIPE')),
    token_hash text not null unique,
    expira_em timestamptz not null,
    usado_em timestamptz,
    revogado_em timestamptz,
    criado_por uuid not null references usuario (id),
    criado_em timestamptz not null
);
