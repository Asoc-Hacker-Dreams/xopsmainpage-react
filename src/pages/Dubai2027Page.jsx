import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BsCalendar3, BsGeoAlt, BsEnvelope } from 'react-icons/bs';
import SEO from '../components/SEO';
import { dubai2027 } from '../data/dubai2027';
import { dubaiProgramme2026 } from '../data/dubaiProgramme2026';
import { dubaiSpeakers2026 } from '../data/dubaiAcceptedSessions2026';
import { dubaiSponsors2026 } from '../data/dubaiSponsors2026';
import { dubaiMediaPartners2026 } from '../data/dubaiMediaPartners2026';
import { cityUrl } from '../data/cityEvents';
// Fondo de Dubái: skyline real (mismos formatos que el archivo 2026).
import dubaiSkylineJpg from '../assets/dubai-skyline.jpg';
import dubaiSkylineAvif from '../assets/dubai-skyline.avif';
import dubaiSkylineWebp from '../assets/dubai-skyline.webp';
import './CityEventPage.css';
import './Dubai2027Page.css';

const dubaiSkylinePicture = (
  <picture className="city-hero__photo" aria-hidden="true">
    <source type="image/avif" srcSet={dubaiSkylineAvif} />
    <source type="image/webp" srcSet={dubaiSkylineWebp} />
    <img src={dubaiSkylineJpg} alt="" loading="eager" decoding="async" />
  </picture>
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Compone el mailto de alta en la newsletter. El asunto y el cuerpo (que
 * llevan el correo tecleado) pasan siempre por encodeURIComponent: una
 * dirección con metacaracteres (&, ?, #, <, >) no puede inyectar otro
 * parámetro ni romper la URL. `to` es una constante del fichero de datos.
 */
export const buildNewsletterMailto = ({ to, subject, body }) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
 * «Dubai 2026 in numbers»: SOLO cifras derivadas de los propios datos del repo
 * (agenda, ponentes, patrocinadores y media partners publicados). Las cifras de
 * asistencia, impacto o facturación NO están aquí: son las que Antonio tiene que
 * confirmar antes de publicarse (no se inventan números). Antonio (2-dic): sin
 * cifra de asistencia ni de aforo; se destaca el formato taller a puertas abiertas.
 */
const useDubai2026Numbers = () => {
  const { t } = useTranslation();
  const items = dubaiProgramme2026.items;
  const first = items[0];
  const last = items[items.length - 1];
  return [
    { key: 'talks', value: String(items.filter((slot) => slot.sessionId).length) },
    { key: 'speakers', value: String(Object.keys(dubaiSpeakers2026).length) },
    { key: 'days', value: '01' },
    { key: 'programme', value: `${first.start}–${last.end}` },
    { key: 'format', value: t('dubai2027.numbers.formatValue') },
    { key: 'sponsors', value: String(dubaiSponsors2026.length) },
    { key: 'mediaPartners', value: String(dubaiMediaPartners2026.length) },
  ];
};

/**
 * Anuncio de X-Ops Dubai 2027 (página /dubai).
 *
 * Fecha: SOLO se publica la ventana («Late November 2027») hasta que Antonio
 * confirme el día concreto (dubai2027.exactDate). Por eso esta página no lleva
 * structuredData de Event: emitir un startDate inventado sería peor que no
 * emitirlo; se añade el JSON-LD en cuanto haya fecha.
 */
const Dubai2027Page = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language?.startsWith('es') ? 'es' : 'en';
  const numbers = useDubai2026Numbers();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');

  const onSubscribe = (event) => {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setStatus('error');
      return;
    }
    // Sin backend público de newsletter todavía (listmonk solo en la tailnet):
    // el alta sale como correo predirigido a info@ con el email tecleado, para
    // que ninguna solicitud se pierda. Ver dubai2027.js (newsletter.to).
    window.location.href = buildNewsletterMailto({
      to: dubai2027.newsletter.to,
      subject: t('dubai2027.newsletter.mailSubject'),
      body: t('dubai2027.newsletter.mailBody', { email: value }),
    });
    setStatus('ok');
  };

  const dossierUrl = dubai2027.dossier[language] || dubai2027.dossier.en;

  return (
    <main className="city-page city-page--dubai" id="main-content">
      <SEO
        title={`X-Ops Dubai 2027 · ${dubai2027.dates.en} · Dubai`}
        description={`X-Ops returns to Dubai: ${dubai2027.dates.en.toLowerCase()}, Dubai (exact date to be announced). Subscribe for updates and download the 2027 sponsorship dossier.`}
        path="/"
        baseUrl={cityUrl('dubai')}
        lang="en"
        keywords="X-Ops Dubai 2027, DevSecOps, Platform Engineering, AIOps, conference Dubai, sponsorship, call for papers"
        alternates={[{ hrefLang: 'en-AE', href: cityUrl('dubai') }]}
      />

      <section className="city-hero" aria-labelledby="dubai-2027-title">
        {dubaiSkylinePicture}
        <div className="city-hero__grid" aria-hidden="true" />
        <div className="container city-hero__content">
          <p className="city-eyebrow"><span>🇦🇪</span> {t('dubai2027.kicker')}</p>
          <h1 id="dubai-2027-title">{t('dubai2027.title')}</h1>
          <p className="city-hero__statement">{t('dubai2027.statement')}</p>
          <div className="city-hero__facts" aria-label={t('cityEvent.hero.facts')}>
            <span><BsCalendar3 aria-hidden="true" /> {dubai2027.dates[language] || dubai2027.dates.en}</span>
            <span><BsGeoAlt aria-hidden="true" /> {dubai2027.countryLabel[language] || dubai2027.countryLabel.en}</span>
            <span><BsCalendar3 aria-hidden="true" /> {dubai2027.dateNote[language] || dubai2027.dateNote.en}</span>
          </div>
          <nav className="city-hero__nav" aria-label={t('dubai2027.navLabel')}>
            <a href="#newsletter">{t('dubai2027.nav.newsletter')}</a>
            <a href="#patrocinio">{t('dubai2027.nav.sponsorship')}</a>
            <a href="#numbers">{t('dubai2027.nav.numbers')}</a>
            <Link to="/dubai/2026">{t('dubai2027.nav.recap')}</Link>
          </nav>
          <div className="city-hero__ticket-row">
            <a className="city-hero__ticket-link" href="#newsletter">
              {t('dubai2027.heroCta')} <span aria-hidden="true">↓</span>
            </a>
            <span>{t('dubai2027.noTickets')}</span>
          </div>
        </div>
      </section>

      <section className="city-program" aria-labelledby="coming-title">
        <div className="container">
          <div className="city-section-heading">
            <p className="city-kicker">{t('dubai2027.intro.kicker')}</p>
            <h2 id="coming-title">{t('dubai2027.intro.title')}</h2>
            <p>{t('dubai2027.intro.text')}</p>
          </div>
          <div className="city-program__tracks">
            <article className="city-track city-track--summit">
              <span className="city-track__number">01</span>
              <p className="city-track__label">{t('dubai2027.intro.cardLabel')}</p>
              <h3>{dubai2027.dates[language] || dubai2027.dates.en}</h3>
              <p>{t('dubai2027.intro.cardText')}</p>
              <dl>
                <div>
                  <dt>{t('dubai2027.intro.whenLabel')}</dt>
                  <dd>{dubai2027.dateNote[language] || dubai2027.dateNote.en}</dd>
                </div>
                <div>
                  <dt>{t('dubai2027.intro.whereLabel')}</dt>
                  <dd>{dubai2027.countryLabel[language] || dubai2027.countryLabel.en}</dd>
                </div>
              </dl>
              <a href="#newsletter">
                {t('dubai2027.heroCta')} <span aria-hidden="true">↓</span>
              </a>
            </article>
          </div>
        </div>
      </section>

      <section className="city-agenda" id="newsletter" aria-labelledby="newsletter-title">
        <div className="container city-agenda__layout">
          <div className="city-agenda__heading">
            <p className="city-kicker city-kicker--gold">{t('dubai2027.newsletter.kicker')}</p>
            <h2 id="newsletter-title">{t('dubai2027.newsletter.title')}</h2>
            <p>{t('dubai2027.newsletter.text')}</p>
          </div>
          <form className="dubai-newsletter" onSubmit={onSubscribe} noValidate>
            <label className="dubai-newsletter__label" htmlFor="newsletter-email">
              {t('dubai2027.newsletter.label')}
            </label>
            <div className="dubai-newsletter__row">
              <input
                id="newsletter-email"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t('dubai2027.newsletter.placeholder')}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (status !== 'idle') setStatus('idle');
                }}
                aria-describedby="newsletter-note"
                aria-invalid={status === 'error' ? 'true' : undefined}
                required
              />
              <button type="submit">{t('dubai2027.newsletter.cta')}</button>
            </div>
            <p className="dubai-newsletter__note" id="newsletter-note" aria-live="polite">
              {status === 'error' && t('dubai2027.newsletter.invalid')}
              {status === 'ok' && `${t('dubai2027.newsletter.opened')} `}
              {(status === 'idle' || status === 'ok') && t('dubai2027.newsletter.note')}
            </p>
            <p className="dubai-newsletter__alt">
              <BsEnvelope aria-hidden="true" />{' '}
              <a href={`mailto:${dubai2027.newsletter.to}`}>
                {t('dubai2027.newsletter.alternative', { email: dubai2027.newsletter.to })}
              </a>
            </p>
          </form>
        </div>
      </section>

      <section className="city-summit" id="patrocinio" aria-labelledby="sponsorship-title">
        <div className="container">
          <div className="city-summit__intro">
            <div>
              <p className="city-kicker city-kicker--gold">{t('dubai2027.sponsorship.kicker')}</p>
              <h2 id="sponsorship-title">{t('dubai2027.sponsorship.title')}</h2>
            </div>
            <p>{t('dubai2027.sponsorship.text')}</p>
          </div>
          <div className="city-final-cta__actions">
            <a className="city-final-cta__primary" href={dossierUrl} download>
              {t('dubai2027.sponsorship.cta')}
            </a>
            <a
              className="city-final-cta__secondary"
              href={`mailto:${dubai2027.newsletter.to}?subject=${encodeURIComponent(t('dubai2027.sponsorship.mailSubject'))}`}
            >
              {t('dubai2027.sponsorship.secondary')}
            </a>
          </div>
        </div>
      </section>

      {/* CFP: solo se pinta cuando Sessionize 2027 esté abierto (t_cace0f3e).
          Mientras `dubai2027.cfp.open` sea false no hay sección: no se promete
          una convocatoria que todavía no existe. */}
      {dubai2027.cfp.open && dubai2027.cfp.url && (
        <section className="city-program" id="cfp" aria-labelledby="cfp-title">
          <div className="container">
            <div className="city-section-heading">
              <p className="city-kicker">{t('dubai2027.cfp.kicker')}</p>
              <h2 id="cfp-title">{t('dubai2027.cfp.title')}</h2>
              <p>{t('dubai2027.cfp.text')}</p>
            </div>
            <a className="city-final-cta__primary" href={dubai2027.cfp.url} target="_blank" rel="noopener noreferrer">
              {dubai2027.cfp.label[language] || dubai2027.cfp.label.en} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      )}

      <section className="city-connections" id="numbers" aria-labelledby="numbers-title">
        <div className="container">
          <p className="city-kicker city-kicker--gold">{t('dubai2027.numbers.kicker')}</p>
          <div className="city-connections__intro">
            <h2 id="numbers-title">{t('dubai2027.numbers.title')}</h2>
            <p>{t('dubai2027.numbers.text')}</p>
          </div>
          <div className="city-connections__grid">
            {numbers.map(({ key, value }, index) => (
              <article key={key}>
                <span className="city-connections__number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{value}</h3>
                <p>{t(`dubai2027.numbers.items.${key}`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="city-final-cta">
        <div className="container">
          <p>{t('dubai2027.recap.kicker')}</p>
          <h2>{t('dubai2027.recap.title')}</h2>
          <div className="city-final-cta__actions">
            <Link to="/dubai/2026" className="city-final-cta__primary">{t('dubai2027.recap.cta')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Dubai2027Page;
