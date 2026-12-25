import FormLink from '../components/FormLink';
import { DESKS } from '../content/home';
import {
  PEOPLE,
  TEAMS,
  TEAM_SIZE,
  colorOf,
  firstName,
  inWords,
  profile,
  teamOf,
  type Links,
  type Person
} from '../content/team';
import { TEAM } from '../maket/plan';
import StopSection, { Poke } from '../walk/StopSection';
import { useWalk } from '../walk/context';
import Walk from '../walk/Walk';

const LINKS: { key: keyof Links; label: string }[] = [
  { key: 'portfolio', label: 'Portföy' },
  { key: 'github', label: 'GitHub' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'email', label: 'E-posta' }
];
const Size = TEAM_SIZE.charAt(0).toLocaleUpperCase('tr') + TEAM_SIZE.slice(1);
const count = (t: Person['team']) => inWords(PEOPLE.filter(p => p.team === t).length);

/** Everyone at a glance; a name leads to that person's desk. */
function Overview() {
  const { go } = useWalk();
  return (
    <StopSection id="ekip" wide>
      <h1 id="baslik-ekip" className="title">
        {Size} kişilik bir ekip
      </h1>
      <p>
        Bir kurucu, {count('fellow')} fellow ve {count('stajyer')} stajyer. Herkesin masasında kendi işinden bir obje
        duruyor.
      </p>
      <dl className="roster">
        {TEAMS.map(t => (
          <div key={t.id}>
            <dt>{t.one}</dt>
            <dd>
              {PEOPLE.filter(p => p.team === t.id).map(p => (
                <button key={p.id} type="button" onClick={() => go(p.id)}>
                  {firstName(p)}
                </button>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </StopSection>
  );
}

/** One desk: who sits there and what the object on it is. */
function Desk({ person }: { person: Person }) {
  const p = profile(person.id);
  const desk = DESKS[person.id];
  const school = p?.school.replaceAll(' · ', ', ').replace('. sınıf', '.\u00a0sınıf');
  return (
    <StopSection id={person.id} wide color={colorOf(person.id)}>
      <h2 id={'baslik-' + person.id} className="title">
        {person.name}
      </h2>
      <p className="who">
        {person.role || teamOf(person.team).one}
        {school && <> · {school}</>}
      </p>
      {p?.bio && <p>{p.bio}</p>}
      {p?.skills.length ? (
        <p className="fine">
          <b>Kullandıkları:</b> {p.skills.join(', ')}
        </p>
      ) : null}
      <p className="fine">
        <b>Masasında:</b> {desk.object}
      </p>
      <p className="member-links">
        {LINKS.filter(l => p?.links[l.key]).map(l => {
          const v = p!.links[l.key]!;
          const mail = l.key === 'email';
          return (
            <a
              key={l.key}
              href={mail ? 'mailto:' + v : v}
              target={mail ? undefined : '_blank'}
              rel="noreferrer"
              aria-label={`${person.name}: ${l.label}`}
            >
              {l.label}
            </a>
          );
        })}
      </p>
      <div className="row">
        <a className="btn ghost small" href={'#/lab/' + person.id} aria-label={`${person.name}: canlı ofiste göster`}>
          Canlı ofiste göster
        </a>
        <Poke id={person.id}>{desk.poke}</Poke>
      </div>
    </StopSection>
  );
}

export default function TeamPage() {
  // #/ekip/<id> opens the page at that person's desk
  const id = location.hash.split('/')[2];
  return (
    <Walk stops={TEAM} start={PEOPLE.some(p => p.id === id) ? id : undefined}>
      <Overview />
      {PEOPLE.map(p => (
        <Desk key={p.id} person={p} />
      ))}
      <StopSection id="basvur">
        <h2 id="baslik-basvur" className="title">
          Sıradaki masa boş
        </h2>
        <p>Fellowship alana yeni girenler için, staj sektördeki projelerde çalışmak isteyenler için.</p>
        <div className="row">
          <FormLink kind="apply" className="btn">
            Başvur
          </FormLink>
          <FormLink kind="contact" preset="isbirligi" className="btn ghost">
            İşbirliği için yaz
          </FormLink>
        </div>
      </StopSection>
    </Walk>
  );
}
