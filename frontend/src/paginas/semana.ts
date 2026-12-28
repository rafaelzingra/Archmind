export type Tipo = "REUNIAO" | "VISITA";

// Rótulos de tipo em português, num lugar só.
export const ROTULO_TIPO: Record<Tipo, string> = {
  REUNIAO: "Reunião",
  VISITA: "Visita",
};
export const TIPOS: Tipo[] = ["REUNIAO", "VISITA"];

export type Compromisso = {
  id: string;
  titulo: string;
  tipo: Tipo;
  dia: string;
  inicio: string;
  fim: string;
  projeto: { id: string; nome: string } | null;
};

export type Prazo = {
  projetoId: string;
  projetoNome: string;
  etapa: string;
  dia: string;
};

const DIAS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];
const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const p2 = (n: number) => String(n).padStart(2, "0");

function paraData(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function paraISO(d: Date): string {
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
}

export function dataValida(iso: string | null): iso is string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return paraISO(paraData(iso)) === iso;
}

export function somarDias(iso: string, n: number): string {
  const d = paraData(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return paraISO(d);
}

// Segunda-feira da semana que contém o dia
export function segundaDe(iso: string): string {
  const dow = (paraData(iso).getUTCDay() + 6) % 7;
  return somarDias(iso, -dow);
}

export function diasDaSemana(segunda: string): string[] {
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}

export function nomeDoDia(iso: string): string {
  return `${DIAS[(paraData(iso).getUTCDay() + 6) % 7]}, ${paraData(iso).getUTCDate()}`;
}

export function tituloDaSemana(segunda: string): string {
  const a = paraData(segunda);
  const b = paraData(somarDias(segunda, 6));
  if (a.getUTCFullYear() !== b.getUTCFullYear())
    return `${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} de ${a.getUTCFullYear()} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]} de ${b.getUTCFullYear()}`;
  if (a.getUTCMonth() !== b.getUTCMonth())
    return `${a.getUTCDate()} de ${MESES[a.getUTCMonth()]} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`;
  return `${a.getUTCDate()} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`;
}
