import { useState } from 'react';
import { CONTACT } from '../content/site';
import FormLink from '../components/FormLink';
import { FELLOW_SEATS, PEOPLE, profile, type Person } from '../content/team';
import { NAMES, OWNED, shortName } from '../campus/engine';
import CharacterSvg from '../campus/Character';

type Filter = 'all' | Person['team'];
const FILTERS: { id: Filter; label: string; color: string }[] = [
  { id: 'all', label: 'Herkes', color: '#e8ebff' },
  { id: 'ekip', label: 'NEXA Ekip', color: '#ffd166' },
  { id: 'stajyer', label: 'NEXA Stajyer', color: '#38d9c0' },
  { id: 'fellow', label: 'NEXA Fellow', color: '#aab3d9' }
];
const LINKS: { key: 'linkedin' | 'github' | 'portfolio' | 'email'; label: string; icon: string }[] = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    icon: 'M4 9h3v11H4zM5.5 4a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zM10 9h3v1.6c.5-.9 1.7-1.8 3.4-1.8 3.2 0 3.6 2.1 3.6 4.8V20h-3v-5.6c0-1.3 0-3-1.8-3s-2.2 1.4-2.2 2.9V20h-3z'
  },
  {
    key: 'github',
    label: 'GitHub',
    icon: 'M12 3a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.5.5-3-1.1-3-1.1-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.4 0-1 .4-1.8 1-2.4-.1-.2-.4-1.2.1-2.4 0 0 .8-.3 2.5.9a8.6 8.6 0 0 1 4.6 0c1.7-1.2 2.5-.9 2.5-.9.5 1.2.2 2.2.1 2.4.6.6 1 1.4 1 2.4 0 3.4-2.1 4.2-4.1 4.4.3.3.6.8.6 1.6v2.4c0 .2.2.5.6.4A9 9 0 0 0 12 3z'
  },
  {
    key: 'portfolio',
    label: 'Portföy',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm6.9 8h-3a14 14 0 0 0-1.3-5.4A7 7 0 0 1 18.9 11zM12 5c.9 1.2 1.7 3.4 1.9 6h-3.8c.2-2.6 1-4.8 1.9-6zM9.4 5.6A14 14 0 0 0 8.1 11h-3a7 7 0 0 1 4.3-5.4zM5.1 13h3a14 14 0 0 0 1.3 5.4A7 7 0 0 1 5.1 13zm6.9 6c-.9-1.2-1.7-3.4-1.9-6h3.8c-.2 2.6-1 4.8-1.9 6zm2.6-.6a14 14 0 0 0 1.3-5.4h3a7 7 0 0 1-4.3 5.4z'
  },
  { key: 'email', label: 'E-posta', icon: 'M3 6h18v12H3zm2 2v.4l7 4.6 7-4.6V8l-7 4.6z' }
];

function initials(name: string) {
  return name
    .split(' ')
    .map(s => s[0])
    .join('')
    .slice(0, 2);
}

function Card({ person }: { person: Person }) {
  const m = NAMES[person.id];
  const p = profile(person.id);
  const color = m?.color || '#9d8cff';
  const assistant = (OWNED[person.id] || [])[0];
  const base = import.meta.env.BASE_URL;
  const links = p ? LINKS.filter(l => p.links?.[l.key]) : [];
  return (
    <article className="profile" style={{ ['--c' as string]: color }}>
      <header>
        {p?.photo ? (
          <img
            className="profile-photo"
            src={p.photo.startsWith('http') ? p.photo : base + p.photo}
            alt=""
            loading="lazy"
          />
        ) : (
          <span className="profile-photo initials">{initials(person.name)}</span>
        )}
        <div>
          <h3>{person.name}</h3>
          <span className="profile-role">
            {p?.role ||
              (person.team === 'stajyer' ? 'NEXA Stajyer' : person.team === 'fellow' ? 'NEXA Fellow' : 'NEXA Ekip')}
          </span>
          {p?.school && <span className="profile-school">{p.school}</span>}
        </div>
        {m && (
          <span className="profile-sprite" title="Kampüsteki karakteri" aria-hidden="true">
            <CharacterSvg id={person.id} width={39} height={64} />
          </span>
        )}
      </header>
      {p?.bio && <p className="profile-bio">{p.bio}</p>}
      {p?.focus && (
        <p className="profile-focus">
          <span className="mono">Şu an</span>
          {p.focus}
        </p>
      )}
      {p?.skills?.length ? (
        <ul className="skills">
          {p.skills.slice(0, 6).map(s => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ) : null}
      {!p && <p className="profile-empty">Profil yakında.</p>}
      <footer>
        <div className="profile-links">
          {links.map(l => {
            const v = p!.links[l.key]!;
            const href = l.key === 'email' ? 'mailto:' + v : v;
            return (
              <a
                key={l.key}
                href={href}
                target={l.key === 'email' ? undefined : '_blank'}
                rel="noreferrer"
                aria-label={`${person.name} — ${l.label}`}
                title={l.label}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={l.icon} fill="currentColor" />
                </svg>
                <span>{l.label}</span>
              </a>
            );
          })}
        </div>
        <div className="profile-campus">
          {assistant && person.id !== 'gorkem' && (
            <span className="assistant-tag">
              <i style={{ background: NAMES[assistant].color }} />
              Asistanı: <b>{shortName(assistant)}</b>
            </span>
          )}
          {m && (
            <a href={'#/lab/' + person.id} aria-label={`${person.name} — kampüste gör, karakteri vurgula`}>
              Kampüste gör →
            </a>
          )}
        </div>
      </footer>
    </article>
  );
}

export default function TeamPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const list = PEOPLE.filter(p => filter === 'all' || p.team === filter);
  const groups: Person['team'][] = filter === 'all' ? ['ekip', 'stajyer', 'fellow'] : [filter];
  const fellows = PEOPLE.filter(p => p.team === 'fellow');
  const openSeats = Math.max(0, FELLOW_SEATS - fellows.length);
  const mail = CONTACT.email;

  return (
    <>
      <section className="team-hero wrap">
        <span className="kicker">NEXA · Ekip & Stajyerler</span>
        <h1>
          NEXA'yı kuran,
          <br />
          <span className="grad">büyüten insanlar.</span>
        </h1>
        <p className="lead">
          Kurucu ve ekip, NEXA stajyer ekibi ve fellow'lar. Her kartta LinkedIn, GitHub ve portföy bağlantıları; her
          kişinin kampüste bir masası ve bir karakteri var.
        </p>
        <div className="cta">
          <FormLink kind="apply" className="btn">
            Ekibe katıl — başvur →
          </FormLink>
        </div>
        <div className="chips team-chips" role="group" aria-label="Ekip filtresi">
          {FILTERS.map(f => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              className={filter === f.id ? 'on' : ''}
              onClick={() => setFilter(f.id)}
            >
              <i style={{ background: f.color }} />
              {f.label}
              <small>{f.id === 'all' ? PEOPLE.length : PEOPLE.filter(p => p.team === f.id).length}</small>
            </button>
          ))}
        </div>
      </section>

      {groups.map(g => {
        const people = list.filter(p => p.team === g);
        if (!people.length && g !== 'fellow') return null;
        return (
          <section key={g} className="wrap team-group">
            <h2 className="group-title big">
              <i style={{ background: g === 'ekip' ? '#ffd166' : g === 'stajyer' ? '#38d9c0' : '#aab3d9' }} />
              {g === 'ekip' ? 'NEXA Ekip' : g === 'stajyer' ? 'NEXA Stajyer' : 'NEXA Fellow'}
            </h2>
            <div className="profiles">
              {people.map(p => (
                <Card key={p.id} person={p} />
              ))}
              {g === 'fellow' &&
                Array.from({ length: openSeats }).map((_, i) => (
                  <FormLink key={'seat' + i} kind="apply" preset="fellow" className="profile seat-card">
                    <span className="mono">Masa {fellows.length + i + 1}</span>
                    <b>Bu masa boş</b>
                    <span>Fellowship'e başvur →</span>
                  </FormLink>
                ))}
            </div>
          </section>
        );
      })}

      <section className="wrap">
        <div className="sponsor">
          <div>
            <span className="kicker">İşbirliği & sponsorluk</span>
            <h2>Ekibimizle birlikte bir şey yapalım.</h2>
            <p>Proje, işbirliği, etkinlik ya da sponsorluk için bize yaz.</p>
          </div>
          <div className="cta">
            <FormLink kind="contact" preset="isbirligi" className="btn">
              Bize yaz
            </FormLink>
            <a className="btn small ghost" href="#/arsiv">
              Arşiv · kayıt, başvuru, sınav
            </a>
            {mail && (
              <a className="btn ghost" href={`mailto:${mail}?subject=NEXA işbirliği`}>
                {mail}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
