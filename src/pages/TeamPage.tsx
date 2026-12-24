import { useEffect, type CSSProperties } from 'react';
import FormLink from '../components/FormLink';
import Kesim from '../components/Kesim';
import { DESKS } from '../content/home';
import { PEOPLE, colorOf, firstName, profile, teamOf, type Links, type Person } from '../content/team';

const LINKS: { key: keyof Links; label: string }[] = [
  { key: 'portfolio', label: 'Portföy' },
  { key: 'github', label: 'GitHub' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'email', label: 'E-posta' }
];

/** One person per row, like the parts list of a drawing: their object from the model, then who they are. */
function Row({ person }: { person: Person }) {
  const p = profile(person.id);
  const links = LINKS.filter(l => p?.links[l.key]);
  const first = firstName(person);
  return (
    <article id={'kisi-' + person.id} className="member" style={{ '--c': colorOf(person.id) } as CSSProperties}>
      <figure>
        <img
          src={`${import.meta.env.BASE_URL}maket/${person.id}.webp`}
          alt={`${first} için maketteki obje: ${DESKS[person.id].object}`}
          width={1200}
          height={900}
          loading="lazy"
        />
      </figure>
      <div className="member-text">
        <p className="sheet-top">
          <span className="who">{p?.role || teamOf(person.team).one}</span>
        </p>
        <h2>{person.name}</h2>
        {p?.school && <p className="fine">{p.school}</p>}
        {p?.bio && <p>{p.bio}</p>}
        {p?.skills.length ? (
          <p className="fine">
            <b>Kullandıkları:</b> {p.skills.join(', ')}
          </p>
        ) : null}
        <p className="member-links">
          {links.map(l => {
            const v = p!.links[l.key]!;
            return (
              <a
                key={l.key}
                href={l.key === 'email' ? 'mailto:' + v : v}
                target={l.key === 'email' ? undefined : '_blank'}
                rel="noreferrer"
                aria-label={`${person.name}: ${l.label}`}
              >
                {l.label}
              </a>
            );
          })}
          <a href={'#/lab/' + person.id} aria-label={`${person.name}: canlı ofiste göster`}>
            Canlı ofiste göster
          </a>
        </p>
      </div>
    </article>
  );
}

export default function TeamPage() {
  // #/ekip/<id> opens the page at that person (links from the home page)
  useEffect(() => {
    const id = location.hash.split('/')[2];
    if (id) document.getElementById('kisi-' + id)?.scrollIntoView({ block: 'center' });
  }, []);
  const count = (t: Person['team']) => PEOPLE.filter(p => p.team === t).length;
  return (
    <>
      <section className="wrap page-head">
        <div className="apply-head">
          <Kesim as="h1" max={110} lines={['Yedi kişi,', 'yedi masa']} />
          <p className="lead">
            Bir kurucu, {count('fellow')} fellow ve {count('stajyer')} stajyer. Fotoğraflar maketten: herkesin masasında
            kendi işinden bir obje duruyor.
          </p>
        </div>
      </section>
      <section className="wrap members" aria-label="Ekip">
        {PEOPLE.map(p => (
          <Row key={p.id} person={p} />
        ))}
      </section>
      <section className="wrap page-end">
        <Kesim max={72} lines={['Sekizinci masa boş']} />
        <p className="lead">
          Fellowship alana yeni girenler için, staj sektördeki projelerde çalışmak isteyenler için.
        </p>
        <div className="row">
          <FormLink kind="apply" className="btn">
            Başvur
          </FormLink>
          <FormLink kind="contact" preset="isbirligi" className="btn ghost">
            İşbirliği için yaz
          </FormLink>
        </div>
      </section>
    </>
  );
}
