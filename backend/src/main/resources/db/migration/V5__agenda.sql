create table compromisso (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    projeto_id uuid references projeto (id),
    titulo text not null,
    tipo text not null check (tipo in ('REUNIAO', 'VISITA')),
    dia date not null,
    inicio time not null,
    fim time not null,
    criado_em timestamptz not null,
    check (fim > inicio)
);

create index compromisso_escritorio_dia on compromisso (escritorio_id, dia);
