import { DESKS, SERVICES } from '../content/home';
import { PEOPLE, firstName } from '../content/team';

const OTHER: Record<string, string> = {
  giris: 'Başlangıç',
  ekip: 'Tüm ekip',
  bench: 'NEXA-Bench',
  hafta: 'Haftalık düzen',
  basvur: 'Başvuru',
  iletisim: 'İletişim'
};

/** Name of a stop, as shown in the index and on the tags over the model. */
export function nameOf(id: string) {
  const service = SERVICES.find(x => x.id === id),
    person = PEOPLE.find(x => x.id === id);
  return service?.name ?? (person ? firstName(person) : OTHER[id]);
}
/** Second line of a tag: what the object on that person's desk is. */
export const objectOf = (id: string) => DESKS[id]?.object ?? '';
