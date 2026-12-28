alter table conta add column contraparte text check (char_length(contraparte) <= 120);
