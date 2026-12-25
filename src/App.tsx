import { useEffect, useState } from 'react';
import Logo from './components/Logo';
import HomePage from './pages/HomePage';
import LabPage from './pages/LabPage';
import TeamPage from './pages/TeamPage';
import ApplyPage from './pages/ApplyPage';
import ContactPage from './pages/ContactPage';
import AssessmentPage from './pages/AssessmentPage';
import ArsivPage from './pages/ArsivPage';
import FormModal from './components/FormModal';
import FormLink from './components/FormLink';
import { CONTACT } from './content/site';
import { TEAM_SIZE } from './content/team';

type Tab = 'nexa' | 'lab' | 'ekip' | 'basvur' | 'iletisim' | 'test' | 'arsiv' | 'yok';
/** Shortcuts into the walk on the home page: #/isler opens it at the first service. */
const HOME_AT: Record<string, string> = { isler: 'uygulama', nasil: 'hafta' };
const segment = () => (location.hash.startsWith('#/') ? location.hash.slice(2).split(/[/?]/) : ['']);
const tabFromHash = (): Tab => {
  const [seg, sub] = segment();
  if (!seg || HOME_AT[seg]) return 'nexa';
  // #/test/fellow and #/test/stajyer: the assessment, linked only from the e-mail sent to applicants.
  if (seg === 'test') return sub === 'fellow' || sub === 'stajyer' ? 'test' : 'yok';
  // #/kayit/fellow and #/kayit/stajyer (old acceptance e-mail links) open the kayıt form in Arşiv.
  if (seg === 'kayit') return 'arsiv';
  return seg === 'lab' || seg === 'ekip' || seg === 'basvur' || seg === 'iletisim' || seg === 'arsiv' ? seg : 'yok';
};
const TITLES: Record<Tab, string> = {
  nexa: 'NEXA · Uygulama, otomasyon ve yapay zekâ ajanı',
  lab: 'NEXA LAB · Canlı ofis',
  ekip: 'NEXA · Ekip',
  basvur: 'NEXA · Başvuru',
  iletisim: 'NEXA · İletişim',
  arsiv: 'NEXA · Arşiv',
  test: 'NEXA · Değerlendirme',
  yok: 'NEXA · Sayfa bulunamadı'
};

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => {
      setTab(tabFromHash());
      setHash(location.hash);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    document.title = TITLES[tab];
  }, [tab]);

  // The test runs without the site's menu and footer: nothing to wander off to, no links to it anywhere.
  if (tab === 'test')
    return (
      <div className="site tab-test">
        <AssessmentPage key={hash} track={hash.startsWith('#/test/stajyer') ? 'stajyer' : 'fellow'} />
      </div>
    );

  const seg = segment()[0];
  const link = (href: string, label: string, on: boolean) => (
    <a href={href} aria-current={on ? 'page' : undefined}>
      {label}
    </a>
  );
  return (
    <div className={'site tab-' + tab}>
      <a
        className="skip"
        href="#icerik"
        onClick={e => (e.preventDefault(), document.getElementById('icerik')?.focus())}
      >
        İçeriğe geç
      </a>
      <header className="nav">
        <a href="#/" className="nav-brand" aria-label="NEXA ana sayfa">
          <Logo />
        </a>
        <nav className="nav-links" aria-label="Bölümler">
          {link('#/isler', 'Hizmetler', seg === 'isler')}
          {link('#/ekip', 'Ekip', tab === 'ekip')}
          {link('#/lab', 'Canlı ofis', tab === 'lab')}
          {link('#/basvur', 'Başvur', tab === 'basvur')}
        </nav>
        <FormLink kind="contact" preset="proje" className="btn small">
          Projeni anlat
        </FormLink>
      </header>
      <main id="icerik" tabIndex={-1}>
        {tab === 'lab' ? (
          <LabPage key={hash} />
        ) : tab === 'ekip' ? (
          <TeamPage key={hash} />
        ) : tab === 'basvur' ? (
          <ApplyPage key={hash} />
        ) : tab === 'iletisim' ? (
          <ContactPage key={hash} />
        ) : tab === 'arsiv' ? (
          <ArsivPage key={hash} />
        ) : tab === 'yok' ? (
          <section className="wrap notfound">
            <h1 className="title">Bu sayfa bulunamadı</h1>
            <p className="lead">Aradığın bölüm taşınmış ya da hiç olmamış olabilir.</p>
            <div className="row">
              <a className="btn" href="#/">
                Ana sayfa
              </a>
              <a className="btn ghost" href="#/ekip">
                Ekip
              </a>
              <a className="btn ghost" href="#/lab">
                Canlı ofis
              </a>
            </div>
          </section>
        ) : (
          <HomePage key={seg} start={HOME_AT[seg]} />
        )}
      </main>
      <FormModal />
      <footer className="footer">
        <div className="wrap footer-grid">
          <div>
            <Logo />
            <p>Uygulama, otomasyon ve yapay zekâ ajanı geliştiren {TEAM_SIZE} kişilik ekip. İstanbul.</p>
          </div>
          <nav aria-label="Site haritası">
            <h2>Site</h2>
            <a href="#/isler">Hizmetler</a>
            <a href="#/ekip">Ekip</a>
            <a href="#/lab">Canlı ofis</a>
            <a href="#/arsiv">Arşiv: kayıt, başvuru, sınav</a>
          </nav>
          <div>
            <h2>Katıl</h2>
            <FormLink kind="apply" preset="fellow">
              Fellowship başvurusu
            </FormLink>
            <FormLink kind="apply" preset="stajyer">
              Staj başvurusu
            </FormLink>
          </div>
          <div>
            <h2>İletişim</h2>
            <FormLink kind="contact" preset="proje">
              Bize yaz
            </FormLink>
            <a href={'mailto:' + CONTACT.email}>{CONTACT.email}</a>
            <a href={CONTACT.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={CONTACT.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <FormLink kind="contact" preset="hata">
              Hata bildir
            </FormLink>
          </div>
        </div>
        <p className="wrap footer-base">© {new Date().getFullYear()} NEXA</p>
      </footer>
    </div>
  );
}
