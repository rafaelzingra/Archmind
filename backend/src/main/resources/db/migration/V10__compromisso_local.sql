alter table compromisso add column local text check (char_length(local) <= 120);
