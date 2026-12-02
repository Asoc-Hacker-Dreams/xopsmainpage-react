import { useTranslation } from 'react-i18next';
import { dubaiSponsors2026 } from '../data/dubaiSponsors2026';
import './DubaiSponsors2026.css';

/**
 * Patrocinadores de X-Ops Dubai 2026 (sección del archivo /dubai/2026).
 * Mismo patrón visual que DubaiMediaPartners: rejilla de tarjetas con logo
 * oficial, nombre y enlace a la web del patrocinador.
 */
const DubaiSponsors2026 = () => {
  const { t } = useTranslation();
  return (
    <section className="dubai-sponsors" id="patrocinadores" aria-labelledby="dubai-sponsors-heading">
      <div className="container">
        <header className="dubai-sponsors__heading">
          <p className="city-kicker city-kicker--gold">{t('dubaiSponsors.kicker')}</p>
          <h2 id="dubai-sponsors-heading">{t('dubaiSponsors.title')}</h2>
          <p>{t('dubaiSponsors.intro')}</p>
        </header>
        <div className="dubai-sponsors__grid">
          {dubaiSponsors2026.map((sponsor) => (
            <article className="dubai-sponsors__card" key={sponsor.id}>
              <a
                href={sponsor.url}
                className="dubai-sponsors__logo-link"
                rel="noopener noreferrer"
                target="_blank"
                aria-label={t('dubaiSponsors.visitWebsite', { sponsor: sponsor.name })}
              >
                <span className="dubai-sponsors__logo-area">
                  <img src={sponsor.logo} alt={`${sponsor.name} logo`} loading="lazy" decoding="async" />
                </span>
              </a>
              <div className="dubai-sponsors__body">
                <h3>{sponsor.name}</h3>
                <a
                  href={sponsor.url}
                  className="dubai-sponsors__website"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t('dubaiSponsors.website')} <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
        <p className="dubai-sponsors__disclaimer">{t('dubaiSponsors.disclaimer')}</p>
      </div>
    </section>
  );
};

export default DubaiSponsors2026;
