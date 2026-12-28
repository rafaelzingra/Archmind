create table cotacao (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    titulo text not null,
    descricao text,
    solicitante_nome text not null,
    solicitante_email text,
    solicitante_telefone text,
    area_m2 numeric(10, 2) check (area_m2 > 0),
    inicio_desejado text,
    contato_preferido text,
    canal text not null
        check (canal in ('FORMULARIO', 'WHATSAPP', 'EMAIL', 'INSTAGRAM', 'TELEFONE', 'INDICACAO', 'OUTRO')),
    id_externo text,
    situacao text not null default 'NOVO'
        check (situacao in ('NOVO', 'A_ENVIAR', 'AGUARDANDO', 'ACEITO', 'RECUSADO')),
    prazo_orcamento date,
    criado_em timestamptz not null,
    enviado_em timestamptz,
    aceito_em timestamptz,
    projeto_id uuid references projeto (id)
);

create unique index cotacao_escritorio_id_externo on cotacao (escritorio_id, id_externo) where id_externo is not null;
create index cotacao_escritorio_situacao on cotacao (escritorio_id, situacao);
