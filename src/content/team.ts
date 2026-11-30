import TEAM from './team.json';
import { NAMES } from '../campus/engine';

export type Links = { linkedin?: string; github?: string; portfolio?: string; email?: string };
export type Person = {
  id: string;
  name: string;
  team: 'ekip' | 'stajyer' | 'fellow';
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
export const FELLOW_SEATS = TEAM.fellowshipSeats;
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
    if (m.group === 'genel') return ['Yeni katılan fellow. Profili form doldurulunca burada görünür.'];
    return [`${m.name} — ${m.role}.`];
  }
  const owner = NAMES[m.owner];
  if (owner && owner.kind === 'human' && m.owner !== 'gorkem') return [`${owner.name} için çalışan kişisel asistan.`];
  return [`Ofisin ortak ajanı · ${m.role}.`, "Görev listesi team.json'da tutulur; commit gelince güncellenir."];
}
