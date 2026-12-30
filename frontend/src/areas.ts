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
    icone: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/agenda",
    titulo: "Agenda",
    icone: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/tarefas",
    titulo: "Tarefas",
    icone: "M4 7l2 2 3-4M4 16l2 2 3-4M12 7h8M12 17h8",
    papeis: TODOS,
    celular: "mais",
  },
  {
    caminho: "/cotacoes",
    titulo: "Cotações",
    icone: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
    papeis: SO_TITULAR,
    celular: "mais",
  },
  {
    caminho: "/projetos",
    titulo: "Projetos",
    icone: "M4 20V9l8-5 8 5v11zM4 14h9v6M13 14v-3",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/estudio",
    titulo: "Estúdio",
    icone: "M12 3l8 5v8l-8 5-8-5V8zM12 12l8-4M12 12L4 8M12 12v9",
    papeis: TODOS,
    celular: "barra",
  },
  {
    caminho: "/financeiro",
    titulo: "Financeiro",
    icone: "M4 6h16v12H4zM4 10h16M8 15h3",
    papeis: SO_TITULAR,
    celular: "mais",
  },
  {
    caminho: "/instagram",
    titulo: "Instagram",
    icone: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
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
  // /clientes não tem item no menu: fica dentro de Projetos
  if (caminho === "/clientes") caminho = "/projetos";
  return areas.find(
    (a) => caminho === a.caminho || caminho.startsWith(`${a.caminho}/`),
  );
}
