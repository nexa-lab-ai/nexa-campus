import { useEffect, useState } from 'react';
import Logo from './components/Logo';
import NexaPage from './pages/NexaPage';
import LabPage from './pages/LabPage';
import TeamPage from './pages/TeamPage';
import ApplyPage from './pages/ApplyPage';
import { CONTACT } from './content/site';

type Tab = 'nexa' | 'lab' | 'ekip' | 'basvur';
const tabFromHash = (): Tab =>
  location.hash.startsWith('#/lab')
    ? 'lab'
    : location.hash.startsWith('#/ekip')
      ? 'ekip'
      : location.hash.startsWith('#/basvur')
        ? 'basvur'
        : 'nexa';

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => {
      setTab(tabFromHash());
      setHash(location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    document.title =
      tab === 'lab'
        ? 'NEXA LAB · Kampüs'
        : tab === 'ekip'
          ? 'NEXA · Ekip & Stajyerler'
          : tab === 'basvur'
            ? 'NEXA · Başvuru'
            : 'NEXA · Özel uygulama ve otomasyon';
  }, [tab]);

  return (
    <div className={'site tab-' + tab}>
      <header className="nav">
        <a href="#/" className="nav-brand" aria-label="NEXA ana sayfa">
          <Logo lab={tab === 'lab'} />
        </a>
        <nav className="tabs" aria-label="Bölümler">
          <a href="#/" className={tab === 'nexa' ? 'active' : ''} aria-current={tab === 'nexa' ? 'page' : undefined}>
            <span className="dot" style={{ background: 'var(--teal)' }} />
            NEXA
          </a>
          <a href="#/lab" className={tab === 'lab' ? 'active' : ''} aria-current={tab === 'lab' ? 'page' : undefined}>
            <span className="dot live" style={{ background: 'var(--violet)' }} />
            NEXA LAB
          </a>
          <a
            href="#/ekip"
            className={tab === 'ekip' ? 'active' : ''}
            aria-current={tab === 'ekip' ? 'page' : undefined}
          >
            <span className="dot" style={{ background: 'var(--gold)' }} />
            EKİP
          </a>
        </nav>
        <div className="nav-end">
          <a className={'btn small' + (tab === 'basvur' ? '' : ' ghost')} href="#/basvur">
            Başvur
          </a>
          <a
            className="btn small"
            href={tab === 'lab' ? '#/lab' : '#/'}
            onClick={e => {
              e.preventDefault();
              document.getElementById('iletisim')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            İletişim
          </a>
        </div>
      </header>
      <main>
        {tab === 'lab' ? (
          <LabPage key={hash} />
        ) : tab === 'ekip' ? (
          <TeamPage />
        ) : tab === 'basvur' ? (
          <ApplyPage key={hash} />
        ) : (
          <NexaPage />
        )}
      </main>
      <footer className="footer" id="iletisim">
        <div className="wrap footer-grid">
          <div>
            <Logo />
            <p>İşine özel uygulamalar, otomasyonlar ve AI ajanları. İstanbul.</p>
          </div>
          <div>
            <h4>Bölümler</h4>
            <a href="#/">NEXA</a>
            <a href="#/lab">NEXA LAB · Kampüs</a>
            <a href="#/ekip">Ekip & Stajyerler</a>
            <a href="#/basvur">Stajyer & Fellow başvurusu</a>
            <a
              href="#/lab"
              onClick={() =>
                setTimeout(() => document.getElementById('fellowship')?.scrollIntoView({ behavior: 'smooth' }), 60)
              }
            >
              Fellowship
            </a>
          </div>
          <div>
            <h4>İletişim</h4>
            <a href={CONTACT.github} target="_blank" rel="noreferrer">
              github.com/nexa-lab-ai
            </a>
            {CONTACT.email && (
              <a href={'mailto:' + CONTACT.email + '?subject=NEXA işbirliği'}>
                {CONTACT.email}
                <small className="footer-note">İşbirliği ve sponsorluk</small>
              </a>
            )}
          </div>
        </div>
        <div className="wrap footer-base">
          <span>© {new Date().getFullYear()} NEXA</span>
          <span className="mono">Kampüs her commit'te güncellenir</span>
        </div>
      </footer>
    </div>
  );
}
