import { useEffect, useState } from 'react';
import Logo from './components/Logo';
import NexaPage from './pages/NexaPage';
import LabPage from './pages/LabPage';
import { CONTACT } from './content/site';

type Tab = 'nexa' | 'lab';
const tabFromHash = (): Tab => (location.hash.startsWith('#/lab') ? 'lab' : 'nexa');

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  useEffect(() => {
    const on = () => {
      setTab(tabFromHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    document.title = tab === 'lab' ? 'NEXA LAB · Kampüs' : 'NEXA · Özel uygulama ve otomasyon';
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
        </nav>
        <div className="nav-end">
          <a className="btn ghost small" href={CONTACT.github} target="_blank" rel="noreferrer">
            GitHub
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
      <main>{tab === 'lab' ? <LabPage /> : <NexaPage />}</main>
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
            {CONTACT.email && <a href={'mailto:' + CONTACT.email}>{CONTACT.email}</a>}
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
