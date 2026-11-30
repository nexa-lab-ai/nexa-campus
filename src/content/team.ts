import TEAM from './team.json';
import { NAMES } from '../campus/engine';

export type Person = {
  id: string;
  name: string;
  role: string;
  team: 'lead' | 'intern';
  bio: string;
  assistant?: string;
  links?: { github?: string; web?: string };
};
export const PEOPLE = TEAM.people as Person[];
export const FELLOW_SEATS = TEAM.fellowshipSeats;
const NOTES = TEAM.notes as Record<string, string[]>;

/** Notes shown in the campus detail panel. Falls back to a description derived from the roster. */
export function notesFor(id: string): string[] {
  if (NOTES[id]?.length) return NOTES[id];
  const m = NAMES[id];
  if (!m) return [];
  if (m.kind === 'human') {
    if (m.group === 'genel') return ["Yeni katılan fellow. İsmi ve odak alanı team.json'a eklenince burada görünür."];
    const p = PEOPLE.find(q => q.id === id);
    return [p?.bio || `${m.name} — ${m.role}.`];
  }
  return [`Ofisin ortak ajanı · ${m.role}.`, "Görev listesi team.json'da tutulur; commit gelince güncellenir."];
}
