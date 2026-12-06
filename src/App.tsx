import { useEffect, useState } from 'react';
import Logo from './components/Logo';
import NexaPage from './pages/NexaPage';
import LabPage from './pages/LabPage';
import TeamPage from './pages/TeamPage';
import ApplyPage from './pages/ApplyPage';
import ContactPage from './pages/ContactPage';
import AssessmentPage from './pages/AssessmentPage';
import KayitPage from './pages/KayitPage';
import ArsivPage from './pages/ArsivPage';
import FormModal from './components/FormModal';
import FormLink from './components/FormLink';
import { CONTACT } from './content/site';

type Tab = 'nexa' | 'lab' | 'ekip' | 'basvur' | 'iletisim' | 'test' | 'kayit' | 'arsiv' | 'yok';
const tabFromHash = (): Tab => {
  const [seg, sub] = location.hash.startsWith('#/') ? location.hash.slice(2).split(/[/?]/) : [''];
  if (!seg) return 'nexa';
  // #/test/fellow and #/test/stajyer: the assessment, linked only from the e-mail sent to applicants.
  if (seg === 'test') return sub === 'fellow' || sub === 'stajyer' ? 'test' : 'yok';
  // #/kayit/fellow and #/kayit/stajyer: the joining form, linked only from the acceptance e-mail.
  if (seg === 'kayit') return sub === 'fellow' || sub === 'stajyer' ? 'kayit' : 'yok';
  return seg === 'lab' || seg === 'ekip' || seg === 'basvur' || seg === 'iletisim' || seg === 'arsiv' ? seg : 'yok';
};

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
            : tab === 'iletisim'
              ? 'NEXA · İletişim'
              : tab === 'test'
                ? 'NEXA · Değerlendirme'
                : tab === 'arsiv'
                  ? 'NEXA · Arşiv'
                  : tab === 'kayit'
                    ? 'NEXA · Katılım formu'
                    : tab === 'yok'
                      ? 'NEXA · Sayfa bulunamadı'
                      : 'NEXA · Özel uygulama ve otomasyon';
  }, [tab]);

  // The test runs without the site's menu and footer: nothing to wander off to, no links to it anywhere.
  if (tab === 'test')
    return (
      <div className="site tab-test">
        <AssessmentPage key={hash} track={hash.startsWith('#/test/stajyer') ? 'stajyer' : 'fellow'} />
      </div>
    );

  if (tab === 'kayit')
    return (
      <div className="site tab-test">
        <KayitPage key={hash} track={hash.startsWith('#/kayit/stajyer') ? 'stajyer' : 'fellow'} />
      </div>
    );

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
          <a
            href="#/arsiv"
            className={tab === 'arsiv' ? 'active' : ''}
            aria-current={tab === 'arsiv' ? 'page' : undefined}
          >
            <span className="dot" style={{ background: 'var(--pink)' }} />
            ARŞİV
          </a>
        </nav>
        <div className="nav-end">
          <FormLink kind="apply" className="btn small ghost">
            Başvur
          </FormLink>
          <FormLink kind="contact" preset="proje" className="btn small">
            İletişim
          </FormLink>
        </div>
      </header>
      <main>
        {tab === 'lab' ? (
          <LabPage key={hash} />
        ) : tab === 'ekip' ? (
          <TeamPage />
        ) : tab === 'basvur' ? (
          <ApplyPage key={hash} />
        ) : tab === 'iletisim' ? (
          <ContactPage key={hash} />
        ) : tab === 'arsiv' ? (
          <ArsivPage key={hash} />
        ) : tab === 'yok' ? (
          <section className="wrap notfound">
            <span className="kicker">404 · NEXA</span>
            <h1>Bu sayfa kampüste yok.</h1>
            <p className="lead">Aradığın bölüm taşınmış ya da hiç olmamış olabilir.</p>
            <div className="cta">
              <a className="btn" href="#/">
                Ana sayfa
              </a>
              <a className="btn ghost" href="#/lab">
                NEXA LAB · kampüs
              </a>
              <a className="btn ghost" href="#/ekip">
                Ekip
              </a>
            </div>
          </section>
        ) : (
          <NexaPage />
        )}
      </main>
      <FormModal />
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
            <a href="#/arsiv">Arşiv · kayıt, başvuru, sınav</a>
            <FormLink kind="apply">Stajyer & Fellow başvurusu</FormLink>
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
            <FormLink kind="contact" preset="proje">
              Bize yaz
            </FormLink>
            <FormLink kind="contact" preset="hata">
              Hata / geri bildirim bildir
            </FormLink>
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
