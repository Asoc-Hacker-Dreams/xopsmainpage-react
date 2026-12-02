import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BsCalendar3, BsGeoAlt } from 'react-icons/bs';
import SEO from '../components/SEO';
import DubaiProgrammeTimeline from '../components/DubaiProgrammeTimeline';
import DubaiSpeakersGallery from '../components/DubaiSpeakersGallery';
import DubaiSummitCompanies from '../components/DubaiSummitCompanies';
import DubaiSponsors2026 from '../components/DubaiSponsors2026';
import DubaiMediaPartners from '../components/DubaiMediaPartners';
import { dubaiProgramme2026, dubaiVenue } from '../data/dubaiProgramme2026';
import { dubaiAcceptedSessions2026, dubaiSpeakers2026 } from '../data/dubaiAcceptedSessions2026';
// Fondo de Dubái: skyline real (mismos formatos que la página de ciudad).
import dubaiSkylineJpg from '../assets/dubai-skyline.jpg';
import dubaiSkylineAvif from '../assets/dubai-skyline.avif';
import dubaiSkylineWebp from '../assets/dubai-skyline.webp';
import { ORGANIZER } from '../legal/identity';
import './CityEventPage.css';

const dubaiSkylinePicture = (
  <picture className="city-hero__photo" aria-hidden="true">
    <source type="image/avif" srcSet={dubaiSkylineAvif} />
    <source type="image/webp" srcSet={dubaiSkylineWebp} />
    <img src={dubaiSkylineJpg} alt="" loading="eager" decoding="async" />
  </picture>
);

const ARCHIVE_BASE = 'https://xopsconference.com';

/**
 * Archivo de X-Ops Dubai 2026 (evento celebrado el 30-nov-2026).
 *
 * Sin registro, sin venta y sin CTAs de compra: la página solo recoge lo que
 * ocurrió (agenda final, ponentes, patrocinadores y media partners). Cuando
 * Antonio cierre el álbum de fotos se añade la sección #fotos con el mismo
 * patrón que las demás (los datos van en un fichero, no hardcodeados).
 */
const Dubai2026Archive = () => {
  const { t } = useTranslation();
  const talkCount = dubaiProgramme2026.items.filter((slot) => slot.sessionId).length;
  const speakerCount = Object.keys(dubaiSpeakers2026).length;

  const performers = [...new Set(
    dubaiProgramme2026.items
      .filter((slot) => slot.sessionId)
      .flatMap((slot) => dubaiAcceptedSessions2026[slot.sessionId].speakers),
  )].map((id) => dubaiSpeakers2026[id]).filter(Boolean);

  return (
    <main className="city-page city-page--dubai" id="main-content">
      <SEO
        title={`X-Ops Dubai 2026 · 30 November 2026 · Archive (${talkCount} talks)`}
        description={`Archive of X-Ops Dubai 2026: the final one-day agenda of 30 November 2026 at ${dubaiVenue}, with ${talkCount} talks, ${speakerCount} speakers, sponsors and media partners.`}
        path="/dubai/2026"
        baseUrl={ARCHIVE_BASE}
        lang="en"
        keywords="X-Ops Dubai 2026, archive, agenda, speakers, sponsors, DevSecOps, Platform Engineering, Dubai"
        alternates={[
          { hrefLang: 'en', href: `${ARCHIVE_BASE}/dubai/2026` },
          { hrefLang: 'es', href: `${ARCHIVE_BASE}/dubai/2026` },
        ]}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Event',
          name: 'X-Ops Dubai 2026',
          description: `The one-day X-Ops edition held on 30 November 2026 at ${dubaiVenue}: ${talkCount} talks in a single room.`,
          startDate: '2026-11-30T09:00:00+04:00',
          endDate: '2026-11-30T17:45:00+04:00',
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          location: {
            '@type': 'Place',
            name: dubaiVenue,
            address: { '@type': 'PostalAddress', addressLocality: 'Dubai', addressCountry: 'AE' },
          },
          organizer: { '@type': 'Organization', name: ORGANIZER.name, url: ARCHIVE_BASE },
          url: `${ARCHIVE_BASE}/dubai/2026`,
          performer: performers.map((speaker) => ({
            '@type': 'Person',
            name: speaker.name,
            image: speaker.photo,
            ...(speaker.linkedIn ? { sameAs: speaker.linkedIn } : {}),
          })),
        }}
      />

      <section className="city-hero" aria-labelledby="dubai-2026-title">
        {dubaiSkylinePicture}
        <div className="city-hero__grid" aria-hidden="true" />
        <div className="container city-hero__content">
          <p className="city-eyebrow"><span>🇦🇪</span> {t('dubaiArchive.kicker')}</p>
          <h1 id="dubai-2026-title">{t('dubaiArchive.title')}</h1>
          <p className="city-hero__statement">{t('dubaiArchive.statement')}</p>
          <div className="city-hero__facts" aria-label={t('cityEvent.hero.facts')}>
            <span><BsCalendar3 aria-hidden="true" /> {t('dubaiArchive.date')}</span>
            <span><BsGeoAlt aria-hidden="true" /> {t('dubaiArchive.venue')}</span>
            <span><BsGeoAlt aria-hidden="true" /> {t('dubaiArchive.city')}</span>
          </div>
          <nav className="city-hero__nav" aria-label={t('dubaiArchive.navLabel')}>
            <a href="#agenda">{t('dubaiArchive.navAgenda')}</a>
            <a href="#ponentes">{t('cityEvent.hero.navSpeakers')}</a>
            <a href="#patrocinadores">{t('dubaiArchive.navSponsors')}</a>
            <a href="#media-partners">{t('dubaiArchive.navMedia')}</a>
          </nav>
          <div className="city-hero__lineup" aria-label={t('cityEvent.experience.lineupSummary')}>
            <div className="city-hero__lineup-stat">
              <strong>{talkCount}</strong>
              <span>{t('cityEvent.experience.acceptedTalks')}</span>
            </div>
            <div className="city-hero__lineup-stat">
              <strong>{speakerCount}</strong>
              <span>{t('cityEvent.experience.speakers')}</span>
            </div>
            <div className="city-hero__lineup-stat">
              <strong>01</strong>
              <span>{t('cityEvent.experience.days')}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="city-agenda" id="agenda" aria-labelledby="agenda-title">
        <div className="container city-agenda__layout">
          <div className="city-agenda__heading">
            <p className="city-kicker city-kicker--gold">30 NOV · MON</p>
            <h2 id="agenda-title">{t('cityEvent.summit.agendaTitle')}</h2>
            <p>{t('cityEvent.summit.agendaSubtitle')}</p>
          </div>
          <DubaiProgrammeTimeline sessions={dubaiProgramme2026.items} variant="summit" showCalendar={false} />
        </div>
      </section>

      <DubaiSpeakersGallery />

      <DubaiSummitCompanies />

      <DubaiSponsors2026 />

      <DubaiMediaPartners />

      {/* Álbum de fotos: pendiente de que Antonio cierre el material del 30-nov.
          Cuando exista, se añade aquí una sección #fotos con los mismos
          componentes de estilo (mismo patrón que DubaiSponsors2026). */}

      <div className="container">
        <p className="small mt-4">
          <Link to="/politica-de-privacidad">{t('legalLinks.privacy', { defaultValue: 'Privacy notice / Privacidad' })}</Link>
          {' · '}
          <Link to="/fotografia-y-video">{t('legalLinks.media', { defaultValue: 'Recording & image rights / Fotografía y vídeo' })}</Link>
        </p>
      </div>

      <section className="city-final-cta">
        <div className="container">
          <p>{t('dubaiArchive.finalKicker')}</p>
          <h2>{t('dubaiArchive.finalTitle')}</h2>
          <div className="city-final-cta__actions">
            <Link to="/dubai" className="city-final-cta__primary">{t('dubaiArchive.finalCta')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Dubai2026Archive;
