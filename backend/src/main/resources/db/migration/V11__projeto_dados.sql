alter table projeto add column tipo text check (char_length(tipo) <= 60);
alter table projeto add column local text check (char_length(local) <= 120);
alter table projeto add column marco_rotulo text not null default 'Entrega' check (char_length(marco_rotulo) <= 40);
alter table projeto add column planta_arquivo_id uuid references arquivo (id) on delete set null;
