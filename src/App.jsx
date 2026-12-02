import 'bootstrap/dist/css/bootstrap.min.css';
import logo from "./assets/xops.png";
import logoAvif from "./assets/xops.avif";
import logoWebp from "./assets/xops.webp";
import bgMain from "./assets/bg-main.jpg";
import { BsCalendar3, BsChevronDown } from 'react-icons/bs';
import { Route, Routes, Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Navbar, Nav, NavDropdown } from 'react-bootstrap';
import ScrollHandler from './ScrollHandler';
import { usePWA } from './hooks/usePWA';
import AddToHomeScreen from './components/AddToHomeScreen';
import OptimizedImage from './components/OptimizedImage';
import { ConsentProvider } from './contexts/ConsentContext';
import CookieConsentBanner from './components/CookieConsentBanner';
import CookiePreferencesManager from './components/CookiePreferencesManager';
import ScriptManager from './components/ScriptManager';
import AttributionBridge from './components/AttributionBridge';
import Home from './pages/Home';
import Organizer from './pages/Organizer';
import Speakers2023 from './pages/archive/2023/Speakers2023';
import Speakers2024 from './pages/archive/2024/Speakers2024';
import Sponsor2024 from './pages/archive/2024/Sponsor2024';
import Events2024 from './pages/archive/2024/Events2024';
import Speakers2025 from './pages/archive/2025/Speakers2025';
import Sponsor2025 from './pages/archive/2025/Sponsor2025';
import Events2025 from './pages/archive/2025/Events2025';
import PrivacyPolicy from './pages/PrivacyPolicy';
import LegalNotice from './pages/LegalNotice';
import CookiePolicy from './pages/CookiePolicy';
import PhotographyPolicy from './pages/PhotographyPolicy';
import SponsorPrivacy from './pages/SponsorPrivacy';
import ExternalApplicationNotice from './pages/ExternalApplicationNotice';
import { ORGANIZER, PAYMENT_COLLECTOR } from './legal/identity';
import TermsOfService from './pages/TermsOfService';

import SpeakerPage from './pages/Speaker';
import MyAgenda from './pages/MyAgenda';
import TicketSuccess from './pages/TicketSuccess';
import PostEventPage from './pages/PostEventPage';
import AnalyticsPage from './pages/Analytics';
import NotFound from './components/NotFound';
import TicketModal from './components/TicketModal';
import SophiaHome from './pages/sophia/SophiaHome';
import SophiaPostulate from './pages/sophia/SophiaPostulate';
import SophiaAbout from './pages/sophia/SophiaAbout';
import SophiaPostulateStatus from './pages/sophia/SophiaPostulateStatus';
import WalletLogin from './pages/wallet/WalletLogin';
import WalletDashboard from './pages/wallet/WalletDashboard';
import CheckoutCancel from './pages/tickets/CheckoutCancel';
import CityEventPage from './pages/CityEventPage';
import Dubai2026Archive from './pages/Dubai2026Archive';
import MadridPostponementNotice from './components/MadridPostponementNotice';
import StartupPack from './pages/StartupPack';
import { getCityFromHostname, cityEvents } from './data/cityEvents';
import './styles/Custom.css';
import './styles/PricingTable.css';
import './styles/Summit.css';
import './styles/theme.css';
import './i18n'; // Import i18n configuration
import { HelmetProvider } from 'react-helmet-async';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

function App() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const hostnameCity = getCityFromHostname(window.location.hostname);
  // Sin barra final: nginx redirige /dubai/2026 a /dubai/2026/ (directorio
  // prerenderizado) y react-router casa ambas, asi que el layout tambien.
  const cityPath = location.pathname.replace(/\/+$/, '') || '/';
  const routeCity = cityPath === '/madrid' ? 'madrid' : cityPath === '/dubai' ? 'dubai' : null;
  const activeCity = hostnameCity || routeCity;
  // El archivo de Dubái 2026 (/dubai/2026) es pagina de ciudad en terminos de
  // layout: sin el hero generico de la home, aunque el host principal no tenga
  // ciudad activa.
  const isArchivePage = cityPath === '/dubai/2026';
  const isCityPage = isArchivePage || (Boolean(activeCity) && ['/', '/madrid', '/dubai'].includes(cityPath));
  // La pagina de registro ya no existe: con el cierre de 2026 se retiro el
  // formulario y /registro redirige al anuncio de 2027. La comprobacion se
  // mantiene para que el cambio de ruta no llegue a pintar el hero ni el aviso
  // de cookies de esa pantalla.
  const isRegistrationPage = location.pathname === '/registro' || location.pathname === '/registration';
  const { canPrompt, promptInstall } = usePWA();
  const [showCookiePreferences, setShowCookiePreferences] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Ticket purchasing lives in TicketModal now, not a dedicated page. Legacy
  // links (old bookmarks, cancelled-checkout retry) redirect here with
  // ?openTickets=1 so they still land the user in the purchase flow instead
  // of on a bare homepage.
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (query.get('openTickets') === '1') {
      setShowTicketModal(true);
      query.delete('openTickets');
      // Do not lose consented campaign tags while resolving legacy ticket links.
      const rest = query.toString();
      navigate(location.pathname + (rest ? '?' + rest : '') + location.hash, { replace: true });
    }
  }, [location.search, location.pathname, location.hash, navigate]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'es' ? 'en' : 'es';
    i18n.changeLanguage(newLang);
    localStorage.setItem('language', newLang);
  };

  const handleInstallClick = async () => {
    const result = await promptInstall();
    console.log('Install prompt result:', result);
  };

  const handleShowCookiePreferences = () => {
    setShowCookiePreferences(true);
  };

  const handleCloseCookiePreferences = () => {
    setShowCookiePreferences(false);
  };

  const isDubaiContext = activeCity === 'dubai'
    || isArchivePage
    || location.pathname.startsWith('/events/x-ops-conference-dubai-2026');

  return (
  <HelmetProvider>
    <ConsentProvider>
      <>
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <ScriptManager />
      <AttributionBridge />
      {!isRegistrationPage && <CookieConsentBanner />}

<ScrollHandler />
<div className="root home-main-section">
        <Navbar expand="lg" className='header'>
        <Navbar.Brand as={Link} to="/" className="d-flex align-items-center" style={{ textDecoration: 'none' }}>
          <OptimizedImage
            src={logo}
            avifSrc={logoAvif}
            webpSrc={logoWebp}
            alt="X-Ops Logo"
            style={{ height: '51px', width: '56px', marginRight: '15px' }}
            width={56}
            height={51}
            priority={true}
            loading="eager"
          />
          <span className='text-white font-weight-bold navbar-brand-text'>X-OPS CONFERENCE</span>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="responsive-navbar-nav" className='navbar-toggler-custom'/>
        <Navbar.Collapse id="responsive-navbar-nav" className="justify-content-between">
            <Nav className="mx-auto">
                {isCityPage && activeCity === 'madrid' ? (
                  <a className="links px-4 fw-bold text-white" href="#comunicado-madrid"
                    style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>
                    {t('announcement.nav')}
                  </a>
                ) : isCityPage ? (
                  /* Dubái ya no tiene venta ni registro: el navbar lleva al
                     anuncio de 2027, a su archivo de 2026 y a las secciones
                     vivas de 2027 (newsletter y patrocinio). Los anclas
                     #agenda/#ponentes de 2026 vivían en /dubai y han pasado a
                     /dubai/2026. */
                  isDubaiContext ? (
                    <>
                      {/* `end` en /dubai: sin él también se marcaría activo en /dubai/2026.
                          Newsletter y Patrocinio son anclas de /dubai: con NavLink
                          (que ignora el hash) quedarían marcadas a la vez que
                          "Dubai 2027", con tres aria-current="page" en pantalla. */}
                      <NavLink end className={({ isActive }) => `links px-4 fw-bold text-white${isActive ? ' nav-link-active' : ''}`} to="/dubai" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.dubai2027')}</NavLink>
                      <NavLink className={({ isActive }) => `links px-4 fw-bold text-white${isActive ? ' nav-link-active' : ''}`} to="/dubai/2026" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.dubai2026')}</NavLink>
                      <Link className="links px-4 fw-bold text-white" to="/dubai#newsletter" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.newsletter')}</Link>
                      <Link className="links px-4 fw-bold text-white" to="/dubai#patrocinio" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.sponsorship')}</Link>
                    </>
                  ) : (
                    <>
                      <a className="links px-4 fw-bold text-white" href="#summit" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.summit')}</a>
                      <a className="links px-4 fw-bold text-white" href="#conference" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.conference')}</a>
                      <a className="links px-4 fw-bold text-white" href="#main-content" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('archive.agenda')}</a>
                      <a className="links px-4 fw-bold text-white" href="#ponentes" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.speakers')}</a>
                    </>
                  )
                ) : (
                  <>
                    <NavLink className={({ isActive }) => `links px-4 fw-bold text-white${isActive ? ' nav-link-active' : ''}`} to="/#ediciones" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.editions')}</NavLink>
                    <NavLink className={({ isActive }) => `links px-4 fw-bold text-white${isActive ? ' nav-link-active' : ''}`} to="/#patrocinio" style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}>{t('nav.sponsor')}</NavLink>
                  </>
                )}

      {/* Menú EVENTOS ANTERIORES */}
      <NavDropdown
        title={t('nav.previousEvents')}
        className='links px-4 fw-bold custom-white-dropdown'
        style={{ marginTop: '10px', marginBottom: '10px', textDecoration: 'none' }}
      >
        {/* X-Ops 2025 */}
        <div className="submenu-title">{t('archive.xops2025')}</div>
        <NavDropdown.Item as={Link} to="/archive/2025/Speakers2025">{t('archive.speakers')}</NavDropdown.Item>
        <NavDropdown.Item as={Link} to="/archive/2025/Events2025">{t('archive.agenda')}</NavDropdown.Item>
        <NavDropdown.Item as={Link} to="/archive/2025/Sponsor2025">{t('archive.sponsorCollab')}</NavDropdown.Item>

        <NavDropdown.Divider />

        {/* Título X-OPS 2024 */}
        <div className="submenu-title">{t('archive.xops2024')}</div>
        <NavDropdown.Item as={Link} to="/archive/2024/Speakers2024">{t('archive.speakers')}</NavDropdown.Item>
        <NavDropdown.Item as={Link} to="/archive/2024/Events2024">{t('archive.agenda')}</NavDropdown.Item>
        <NavDropdown.Item as={Link} to="/archive/2024/Sponsor2024">{t('archive.sponsorCollab')}</NavDropdown.Item>

        <NavDropdown.Divider />

        {/* Título Aldea DevSecOps 2023 */}
        <div className="submenu-title">{t('archive.aldea2023')}</div>
        <NavDropdown.Item as={Link} to="/archive/2023/Speakers2023">{t('archive.speakers')}</NavDropdown.Item>
      </NavDropdown>
            </Nav>
            
        <div className="d-flex align-items-center">
          {/* Language Toggle */}
          <button 
            onClick={toggleLanguage} 
            className="language-toggle"
            aria-label={t('language.label')}
            title={t('language.label')}
          >
            {t('language.switch')}
          </button>
          
          {activeCity === 'madrid' ? (
            <a className="button menu-btn" href="https://dubai.xopsconference.com/"
              style={{ textDecoration: 'none', whiteSpace: 'nowrap', marginLeft: '10px' }}>
              {t('announcement.ctaDubai')}
            </a>
          ) : isDubaiContext ? (
          /* Contexto Dubái: sin venta de 2026. El CTA principal es la
             suscripción a la newsletter de 2027. */
          <Link
            className="button menu-btn"
            to="/dubai#newsletter"
            style={{ textDecoration: 'none', whiteSpace: 'nowrap', marginLeft: "10px" }}
          >
            {t('nav.newsletter')}
          </Link>
          ) : (
          /* No hay ninguna venta abierta: Dubái 2026 se celebró y Madrid está
             aplazado, así que el CTA de entradas de la home llevaría a un
             modal con la venta cerrada del evento de 2026 (Copilot, high en
             el PR #234). Se apunta al anuncio de 2027; el modal sigue
             accesible por /tickets y por ?openTickets=1. Cuando abra una
             venta nueva, aquí vuelve el botón de entradas. */
          <Link
            className="button menu-btn"
            to="/dubai"
            style={{ textDecoration: 'none', whiteSpace: 'nowrap', marginLeft: "10px" }}
          >
            {t('nav.dubai2027')}
          </Link>
          )}
        </div>

        </Navbar.Collapse>
    </Navbar>

    {!hostnameCity && location.pathname === '/' && <MadridPostponementNotice />}
    {!isCityPage && !isRegistrationPage && (
      <section
        id="main-content"
        className="site-hero"
        style={{ backgroundImage: `url(${bgMain})` }}
        aria-label={t('hero.title')}
      >
        <div className="site-hero__overlay" aria-hidden="true" />
        <div className="site-hero__content">
          <h1 className="site-hero__title">{t('hero.title')}</h1>
          <p className="site-hero__tagline">{t('hero.description')}</p>
          <p className="site-hero__date">
            <BsCalendar3 aria-hidden="true" />
            <span>{t('hero.date')}</span>
          </p>
          <div className="site-hero__ctas">
            {/* Sin CTA de compra en la portada: no hay venta abierta (Dubái
                2026 celebrado, Madrid aplazado) y "Reserva tu entrada" abría
                el modal con el evento de 2026 cerrado. El CTA principal pasa
                al anuncio de Dubái 2027; el modal de entradas sigue en
                /tickets y en ?openTickets=1. */}
            <Link to="/dubai" className="btn-hero-primary">
              {t('announcement.ctaDubai')}
            </Link>
            {/* The programme lives on each city's page. Choose a city first. */}
            <Link to="/#ediciones" className="btn-hero-secondary">
              {t('hero.viewAgenda')}
            </Link>
          </div>
          {canPrompt && (
            <button onClick={handleInstallClick} className="site-hero__install">
              {t('hero.installApp')}
            </button>
          )}
        </div>
        <div className="site-hero__scroll" aria-hidden="true">
          <BsChevronDown />
        </div>
      </section>
    )}

      </div>


      <Routes>
          <Route path="/" element={hostnameCity ? <CityEventPage city={hostnameCity} /> : <Home />} />
          <Route path="/Organizer" element={<Organizer />} />
          <Route path="/Organizadores" element={<Organizer />} />
          <Route path="/Team" element={<Organizer />} />
          <Route path="/Equipo" element={<Organizer />} />

          {/* Single-page site: Summit and Sponsor now live as anchored
              sections on Home. These routes redirect old bookmarks/links
              rather than 404ing them. */}
          <Route path="/Sponsor" element={<Navigate to="/#patrocinio" replace />} />
          <Route path="/Patrocina" element={<Navigate to="/#patrocinio" replace />} />
          <Route path="/summit" element={<Navigate to="/dubai/2026#agenda" replace />} />
          <Route path="/Summit" element={<Navigate to="/dubai/2026#agenda" replace />} />

          {/* Ticket purchasing now happens entirely through TicketModal
              (loads events/tickets directly from TriskelGate) rather than a
              dedicated page. Old /tickets links redirect to Home and
              auto-open the modal instead of 404ing. */}
          <Route path="/tickets" element={<Navigate to="/?openTickets=1" replace />} />
          <Route path="/tickets/success" element={<TicketSuccess />} />
          {/* Registro retirado con el cierre de Dubai 2026: el formulario ya
              no existe y la venta de 2026 está cerrada. Los enlaces viejos van
              al anuncio de 2027 en vez de caer en un 404 o en un formulario
              muerto (su backend /api/registro ya no está desplegado). */}
          <Route path="/registro" element={<Navigate to="/dubai" replace />} />
          <Route path="/registration" element={<Navigate to="/dubai" replace />} />

          <Route path="/#ponentes" element={<Home />} />

          {/* 2025 */}
          <Route path="/archive/2025/Speakers2025" element={<Speakers2025 />} />
          <Route path="/archive/2025/Events2025" element={<Events2025 />} />
          <Route path="/archive/2025/Sponsor2025" element={<Sponsor2025 />} />

          {/* 2024 */}
          <Route path="/archive/2024/Speakers2024" element={<Speakers2024 />} />
          <Route path="/archive/2024/Events2024" element={<Events2024 />} />
          <Route path="/archive/2024/Sponsor2024" element={<Sponsor2024 />} />

          {/* 2023 */}
          <Route path="/archive/2023/Speakers2023" element={<Speakers2023 />} />
          
          {/* Agenda, Speaker, MyAgenda */}
          <Route path="/agenda" element={<Navigate to="/dubai/2026#agenda" replace />} />
          <Route path="/speaker/:id" element={<SpeakerPage />} />
          <Route path="/mi-agenda" element={<MyAgenda />} />

          {/* Post-Event */}
          <Route path="/post-event" element={<PostEventPage />} />

          {/* Analytics Dashboard */}
          <Route path="/analytics" element={<AnalyticsPage />} />

          {/* Privacy Policy */}
          <Route path="/aviso-legal" element={<LegalNotice />} />
          <Route path="/politica-de-privacidad" element={<PrivacyPolicy />} />
          <Route path="/politica-de-privacidad/:edition" element={<PrivacyPolicy />} />
          <Route path="/politica-de-cookies" element={<CookiePolicy />} />
          <Route path="/terminos-de-servicio" element={<TermsOfService />} />
          <Route path="/terminos-de-servicio/:edition" element={<TermsOfService />} />
          <Route path="/fotografia-y-video" element={<PhotographyPolicy />} />
          <Route path="/privacidad-patrocinadores" element={<SponsorPrivacy />} />
          <Route path="/voluntariado" element={<ExternalApplicationNotice type="volunteer" />} />
          <Route path="/convocatoria-ponentes" element={<ExternalApplicationNotice type="speaker" />} />
          
          {/* Sophia Metapolis routes */}
          <Route path="/sophia" element={<SophiaHome />} />
          <Route path="/sophia/about" element={<SophiaAbout />} />
          <Route path="/sophia/postulate" element={<SophiaPostulate />} />
          <Route path="/sophia/postulate/status" element={<SophiaPostulateStatus />} />
          
          {/* Wallet routes */}
          <Route path="/wallet/login" element={<WalletLogin />} />
          <Route path="/wallet" element={<WalletDashboard />} />
          
          {/* Checkout cancel — el flujo "success" vive en /tickets/success */}
          <Route path="/checkout/cancel" element={<CheckoutCancel />} />
          
          {/* City event pages - host-aware routing */}
          <Route path="/madrid" element={<CityEventPage city="madrid" />} />
          <Route path="/dubai" element={<CityEventPage city="dubai" />} />
          <Route path="/dubai/2026" element={<Dubai2026Archive />} />

          {/* X-Ops public ticket pages (legacy - redirect to city pages) */}
          <Route path="/events/x-ops-conference-dubai-2026" element={<Navigate to="/dubai/2026" replace />} />
          {/* El link "buy" de 2026 ya no vende: la venta está cerrada y el
              evento se celebró, así que va al anuncio de 2027. */}
          <Route path="/events/x-ops-conference-dubai-2026/buy" element={<Navigate to="/dubai" replace />} />

          <Route path="/startup-pack" element={<StartupPack />} />
          <Route path="/startup-pack-application" element={<StartupPack />} />

          {/* Legacy routes - redirect to their current equivalents */}
          <Route path="/entradas" element={<Navigate to="/?openTickets=1" replace />} />
          <Route path="/ponentes" element={<Navigate to="/dubai/2026#ponentes" replace />} />
          <Route path="/eventos-anteriores" element={<Navigate to="/archive/2025/Events2025" replace />} />

          <Route path="*" element={<NotFound />} />

      </Routes>


    <footer className="bg-black text-white footer">
      <div className="container">
        <div className="row">
          <div className="col-md-4 mb-3">
            <h5 className='heading'>{t('footer.address')}</h5>
            <p>{isDubaiContext ? t('footer.dubaiAddressLine1') : t('footer.addressLine1')}</p>
            <p>{isDubaiContext ? t('footer.dubaiAddressLine2') : t('footer.addressLine2')}</p>
          </div>
          <div className="col-md-4 mb-3">
            <h5 className='heading'>{t('footer.contacts')}</h5>
            <p>Email: <a href="mailto:info@xopsconference.com" className="text-white">info@xopsconference.com</a></p>
          </div>
          <div className="col-md-4 mb-3">
            <h5 className='heading'>{t('footer.links')}</h5>
            <ul className="list-unstyled">

              <li><Link className="text-white" to="/#ediciones" style={{textDecoration: 'none'}}>{t('nav.event')}</Link></li>
              <li><NavLink className="text-white" to="/Organizer#organizr" style={{textDecoration: 'none'}}>{t('nav.organizers')}</NavLink></li>
              <li><Link to={isDubaiContext ? "/voluntariado?city=dubai" : "/voluntariado?city=madrid"} className="text-white" style={{textDecoration: 'none'}}>{t('nav.volunteer')}</Link></li>
              <li><Link to={isDubaiContext ? "/convocatoria-ponentes?city=dubai" : "/convocatoria-ponentes?city=madrid"} className="text-white" style={{textDecoration: 'none'}}>{t('hero.cfp')}</Link></li>
              <li><a href="https://xopsconference.com" target="_blank" rel="noopener noreferrer" className="text-white">www.xopsconference.com</a></li>
              <li><Link to="/aviso-legal" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'Legal notice' : 'Aviso legal'}</Link></li>
              <li><Link to={isDubaiContext ? "/politica-de-privacidad/dubai" : "/politica-de-privacidad/madrid"} className="text-white" style={{textDecoration: 'none'}}>{t('footer.privacyPolicy')}</Link></li>
              <li><Link to="/politica-de-privacidad/madrid" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'EU Privacy Policy' : 'Privacidad UE'}</Link></li>
              <li><Link to="/politica-de-privacidad/dubai" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'UAE Privacy Policy' : 'Privacidad EAU'}</Link></li>
              <li><Link to="/politica-de-cookies" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'Cookie Policy' : 'Política de Cookies'}</Link></li>
              <li><Link to={isDubaiContext ? "/terminos-de-servicio/dubai" : "/terminos-de-servicio/madrid"} className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'Purchase terms' : 'Condiciones de compra'}</Link></li>
              <li><Link to="/privacidad-patrocinadores" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'Sponsor and lead privacy' : 'Patrocinios y datos de contacto'}</Link></li>
              <li><Link to="/fotografia-y-video" className="text-white" style={{textDecoration: 'none'}}>{i18n.language.startsWith('en') ? 'Photography and video' : 'Fotografía y vídeo'}</Link></li>
              <li>
                <button 
                  onClick={handleShowCookiePreferences}
                  className="btn btn-link text-white p-0"
                  style={{ textDecoration: 'none', fontSize: 'inherit' }}
                >
                  {t('footer.cookieSettings')}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="text-center py-3">
        <p>{t('footer.copyright')}</p>
        <p style={{fontSize:'0.82rem'}}>{i18n.language.startsWith('en') ? 'Organised by' : 'Organiza'}: {ORGANIZER.name} · CIF {ORGANIZER.taxId}. {i18n.language.startsWith('en') ? 'Collections via' : 'Cobros mediante'} {PAYMENT_COLLECTOR.name}.</p>
        <p>Teléfono: <a href="tel:+34744644873" className="text-white">+34744644873</a> / <a href="tel:+34693814098" className="text-white">+34693814098</a></p>
      </div>
    </footer>
   
    {/* Add to Home Screen Banner */}
    <AddToHomeScreen />
    
    {/* Cookie Preferences Manager */}
    <CookiePreferencesManager
      show={showCookiePreferences}
      onHide={handleCloseCookiePreferences}
    />

    {/* Ticket Purchase Modal */}
    <TicketModal show={showTicketModal} onHide={() => setShowTicketModal(false)} />
    </>
   </ConsentProvider>
  </HelmetProvider>
  );
}

export default App;
