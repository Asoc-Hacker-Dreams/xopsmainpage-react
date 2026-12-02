import PropTypes from 'prop-types';
import SEO from '../components/SEO';
import MadridPostponementNotice from '../components/MadridPostponementNotice';
import Dubai2027Page from './Dubai2027Page';
import { cityEvents, cityUrl } from '../data/cityEvents';
import { ORGANIZER } from '../legal/identity';
import './CityEventPage.css';

/**
 * Página de ciudad (dispatch por ciudad).
 *
 * - Madrid: aplazada, solo el comunicado oficial. Nunca se presenta su
 *   programa ni sus sedes como actuales.
 * - Dubái: el anuncio de X-Ops Dubai 2027 vive en Dubai2027Page (/dubai). El
 *   contenido de la edición de 2026 (agenda final, ponentes, patrocinadores y
 *   media partners) pasó al archivo /dubai/2026 (Dubai2026Archive), que ya no
 *   tiene registro, venta ni CTAs de compra.
 *
 * El CSS de ciudad se importa aquí porque lo comparten las tres pantallas.
 */
const CityEventPage = ({ city }) => {
  const isMadrid = city === 'madrid';
  const canonicalUrl = cityUrl(city);
  const event = cityEvents[city];

  // Madrid is postponed; never present its former programme or venues as current.
  if (isMadrid) {
    return (
      <main className="city-page city-page--madrid" id="main-content">
        <SEO
          title="X-Ops Madrid 2026 aplazado · Comunicado oficial"
          description="La edición de Madrid del 19 al 21 de noviembre de 2026 se aplaza. X-Ops Dubai 2027 se anuncia para finales de noviembre de 2027. Nueva fecha de Madrid por confirmar."
          path="/"
          baseUrl={canonicalUrl}
          lang="es"
          structuredData={{
            '@context': 'https://schema.org',
            '@type': 'Event',
            name: 'X-Ops Madrid 2026',
            startDate: event.startDate,
            endDate: event.endDate,
            eventStatus: 'https://schema.org/EventPostponed',
            organizer: { '@type': 'Organization', name: ORGANIZER.name, url: 'https://xopsconference.com' },
            url: canonicalUrl,
          }}
        />
        <MadridPostponementNotice expanded />
      </main>
    );
  }

  return <Dubai2027Page />;
};

CityEventPage.propTypes = {
  city: PropTypes.oneOf(['madrid', 'dubai']).isRequired,
};

export default CityEventPage;
