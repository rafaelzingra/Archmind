create table trabalho_agente (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    projeto_id uuid not null references projeto (id),
    agente text not null,
    pedido text not null,
    estado text not null default 'ANDANDO'
        check (estado in ('ANDANDO', 'PRONTO', 'APROVADO', 'DEVOLVIDO', 'FALHOU')),
    rodada int not null default 1,
    comentario text,
    passo text,
    erro text,
    resultado jsonb,
    decisoes jsonb not null default '{}'::jsonb,
    -- Quem está fazendo o trabalho agora: muda a cada vez que um programa o assume
    vez uuid,
    visto_em timestamptz,
    criado_por uuid not null references usuario (id),
    criado_em timestamptz not null
);

create index trabalho_agente_escritorio on trabalho_agente (escritorio_id, criado_em desc);
create index trabalho_agente_projeto on trabalho_agente (projeto_id);

-- Último sinal do programa que liga o Estúdio ao Claude do computador
create table estudio_sinal (
    id int primary key check (id = 1),
    visto_em timestamptz not null
);
