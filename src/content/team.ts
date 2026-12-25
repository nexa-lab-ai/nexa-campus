import TEAM from './team.json';
import { NAMES } from '../campus/engine';

export type Team = 'ekip' | 'fellow' | 'stajyer';
/** Site-wide team labels, in display order (team page, campus filters). */
export const TEAMS: { id: Team; label: string; one: string; color: string }[] = [
  { id: 'ekip', label: 'Kurucu', one: 'Kurucu', color: '#ffd21f' },
  { id: 'fellow', label: 'Fellow’lar', one: 'Fellow', color: '#c7b9ff' },
  { id: 'stajyer', label: 'Stajyerler', one: 'Stajyer', color: '#8fe3c0' }
];
export const teamOf = (t: Team) => TEAMS.find(x => x.id === t)!;
export type Links = { linkedin?: string; github?: string; portfolio?: string; email?: string };
export type Person = {
  id: string;
  name: string;
  /** what everyone calls them, when it is more than the first word of the name */
  short?: string;
  team: Team;
  role: string;
  school: string;
  bio: string;
  focus: string;
  skills: string[];
  links: Links;
  photo: string;
  avatar: { style: string; acc: string; color: string };
  hangout: string;
  consent: boolean;
  assistant?: string;
  assistantName?: string;
};
export const PEOPLE = TEAM.people as Person[];
/** Each person's colour in the model: their own choice from the profile form, or the campus colour when left empty. */
const FALLBACK: Record<string, string> = {
  gorkem: '#ffd21f',
  kutay: '#2f5bea',
  elif: '#e5484d',
  duygu: '#12a594',
  alper: '#86ad1e'
};
export const colorOf = (id: string) => PEOPLE.find(p => p.id === id)?.avatar.color || FALLBACK[id] || '#ffffff';
export const firstName = (p: Person) => p.short ?? p.name.split(' ')[0];

const WORDS = 'sıfır bir iki üç dört beş altı yedi sekiz dokuz on'.split(' ');
/** 7 -> "yedi", 12 -> "on iki": headcounts in running text always follow team.json. */
export const inWords = (n: number) => (n <= 10 ? WORDS[n] : n < 20 ? 'on ' + WORDS[n - 10] : String(n));
export const TEAM_SIZE = inWords(PEOPLE.length);

const NOTES = TEAM.notes as Record<string, string[]>;

/** Public profile: details are shown only after the person consented in the form. */
export function profile(id: string) {
  const p = PEOPLE.find(q => q.id === id);
  if (!p || !p.consent) return null;
  return p;
}

/** Notes shown in the campus detail panel. Falls back to a description derived from the roster. */
export function notesFor(id: string): string[] {
  if (NOTES[id]?.length) return NOTES[id];
  const m = NAMES[id];
  if (!m) return [];
  if (m.kind === 'human') {
    const p = profile(id);
    if (p) return [p.bio, p.focus && 'Şu an: ' + p.focus].filter(Boolean) as string[];
    const t = PEOPLE.find(q => q.id === id);
    return [`${m.name}, ${t ? teamOf(t.team).one : m.role}.`];
  }
  return [`Ofisin ortak ajanı · ${m.role}.`];
}
