import type { Papel, Usuario } from "./api";

export type Area = {
  caminho: string;
  titulo: string;
  icone: string;
  papeis: Papel[];
  // No celular: na barra de baixo ou dentro de "Mais".
  celular: "barra" | "mais";
};

const TODOS: Papel[] = ["TITULAR", "EQUIPE"];
const SO_TITULAR: Papel[] = ["TITULAR"];

// Única fonte das áreas: ordem do menu, papéis, posição no celular e proteção de rota.
export const areas: Area[] = [
  {
    caminho: "/painel",
    titulo: "Painel",
    icone: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/agenda",
    titulo: "Agenda",
    icone: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/tarefas",
    titulo: "Tarefas",
    icone: "M5 12l4 4 10-10M4 20h16",
    papeis: TODOS,
    celular: "mais",
  },
  {
    caminho: "/cotacoes",
    titulo: "Cotações",
    icone: "M4 4h12l4 4v12H4zM8 12h8M8 16h8",
    papeis: SO_TITULAR,
    celular: "mais",
  },
  {
    caminho: "/projetos",
    titulo: "Projetos",
    icone: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/estudio",
    titulo: "Estúdio",
    icone: "M12 3l8 5v8l-8 5-8-5V8zM12 12l8-4M12 12L4 8M12 12v9",
    papeis: TODOS,
    celular: "mais",
  },
  {
    caminho: "/financeiro",
    titulo: "Financeiro",
    icone: "M3 6h18v12H3zM3 10h18M7 15h4",
    papeis: SO_TITULAR,
    celular: "mais",
  },
  {
    caminho: "/instagram",
    titulo: "Instagram",
    icone: "M4 4h16v16H4zM12 8a4 4 0 100 8 4 4 0 000-8M17 7h.01",
    papeis: SO_TITULAR,
    celular: "mais",
  },
  {
    caminho: "/equipe",
    titulo: "Equipe",
    icone:
      "M9 11a3 3 0 100-6 3 3 0 000 6M3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 100-6M18 15c2 .5 3 2.5 3 5",
    papeis: SO_TITULAR,
    celular: "mais",
  },
];

// Sem login, só a arquiteta usa o sistema: não há equipe para gerir.
export function areasDe(usuario: Usuario): Area[] {
  return areas.filter(
    (a) =>
      podeAbrir(a, usuario.papel) &&
      !(usuario.semLogin && a.caminho === "/equipe"),
  );
}

export function podeAbrir(area: Area, papel: Papel): boolean {
  return area.papeis.includes(papel);
}

// Área a que um endereço pertence (inclusive telas internas, como /projetos/:id).
export function areaDoCaminho(caminho: string): Area | undefined {
  return areas.find(
    (a) => caminho === a.caminho || caminho.startsWith(`${a.caminho}/`),
  );
}
