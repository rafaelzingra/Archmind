create table tarefa (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    projeto_id uuid references projeto (id),
    titulo text not null,
    dia date,
    concluida_em timestamptz,
    criado_em timestamptz not null
);

create index tarefa_escritorio_dia on tarefa (escritorio_id, dia);
