export const MIN_AGE = 18;

/** Idade completa em anos, numa data de referência (por omissão, hoje). */
export function ageOn(birthDate: Date, reference: Date = new Date()): number {
  let age = reference.getFullYear() - birthDate.getFullYear();
  const monthDiff = reference.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && reference.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

/** Converte "AAAA-MM-DD" numa data local, sem desvios de fuso horário. */
export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function isAdult(birthDate: Date, reference: Date = new Date()): boolean {
  return ageOn(birthDate, reference) >= MIN_AGE;
}

/** Faixa etária (o que pode ser partilhado com serviços externos, nunca a data exata). */
export function ageBand(age: number): string {
  if (age < 40) return "<40";
  if (age >= 65) return "65+";
  const start = Math.floor(age / 5) * 5;
  return `${start}-${start + 4}`;
}
