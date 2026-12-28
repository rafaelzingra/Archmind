create table conta (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    projeto_id uuid references projeto (id),
    serie_id uuid,
    numero int,
    total int,
    tipo text not null check (tipo in ('PAGAR', 'RECEBER')),
    descricao text not null,
    valor_centavos bigint not null check (valor_centavos > 0),
    vencimento date not null,
    baixa_em timestamptz,
    criado_em timestamptz not null
);

create index conta_escritorio_vencimento on conta (escritorio_id, vencimento);
