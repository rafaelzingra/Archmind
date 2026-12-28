create table arquivo (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    projeto_id uuid not null references projeto (id),
    nome text not null,
    criado_em timestamptz not null
);

create unique index arquivo_projeto_nome on arquivo (projeto_id, lower(nome));
create index arquivo_escritorio on arquivo (escritorio_id);

create table arquivo_versao (
    id uuid primary key,
    arquivo_id uuid not null references arquivo (id),
    numero int not null check (numero > 0),
    nome_original text not null,
    extensao text not null,
    tamanho bigint not null check (tamanho > 0),
    chave text not null unique,
    enviado_por uuid not null references usuario (id),
    criado_em timestamptz not null,
    unique (arquivo_id, numero)
);
