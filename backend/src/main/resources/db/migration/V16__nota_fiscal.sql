create table nota_fiscal (
    id uuid primary key,
    escritorio_id uuid not null references escritorio (id),
    conta_id uuid not null unique references conta (id),
    numero text not null check (char_length(numero) between 1 and 30),
    pdf_chave text,
    registrada_em timestamptz not null
);

create index nota_fiscal_escritorio on nota_fiscal (escritorio_id);
