import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Dubai2027Page, { buildNewsletterMailto } from './Dubai2027Page';
import Dubai2026Archive from './Dubai2026Archive';
import { dubai2027 } from '../data/dubai2027';
import { dubaiSponsors2026 } from '../data/dubaiSponsors2026';
import { dubaiMediaPartners2026 } from '../data/dubaiMediaPartners2026';
import { dubaiProgramme2026 } from '../data/dubaiProgramme2026';
import en from '../i18n/locales/en.json';
import es from '../i18n/locales/es.json';

// i18n real (en) sin montar el provider entero: mismo patrón que
// DubaiMediaPartners.test.jsx. Si una clave no existe, `t` devuelve la clave
// cruda y el assertion de "sin claves crudas" lo detecta.
vi.mock('react-i18next', () => {
  const resolve = (key, opts) => {
    let value = key.split('.').reduce((acc, part) => acc?.[part], en);
    // i18next resuelve los plurales con count (talkCount_one / talkCount_other).
    if (value && typeof value === 'object' && opts && 'count' in opts) {
      value = opts.count === 1 ? (value._one ?? value.one) : (value._other ?? value.other);
    }
    if (typeof value === 'string' && opts) {
      return value.replace(/\{\{(\w+)\}\}/g, (_, name) => opts[name] ?? '');
    }
    return value;
  };
  return {
    useTranslation: () => ({
      t: resolve,
      i18n: { language: 'en', changeLanguage: vi.fn() },
    }),
  };
});

// El archivo 2026 monta agenda + ponentes + sponsors + media partners en un
// solo arbol: en jsdom cada render pasa de 5s, el timeout por defecto.
vi.setConfig({ testTimeout: 30000 });

const renderPage = (ui) => render(
  <HelmetProvider>
    <MemoryRouter>{ui}</MemoryRouter>
  </HelmetProvider>,
);

const rawKeys = (container) => (container.textContent.match(/\b(dubai2027|dubaiArchive|dubaiSponsors)\.[A-Za-z.]+/g) || []);

describe('X-Ops Dubai 2027 (/dubai)', () => {
  test('renders the announcement headline and the published date window', () => {
    const { container } = renderPage(<Dubai2027Page />);
    expect(screen.getByRole('heading', { level: 1, name: en.dubai2027.title })).toBeTruthy();
    expect(container.textContent).toContain(en.dubai2027.intro.title); // Late November 2027 · Dubai
    expect(container.textContent).toContain(dubai2027.dates.en);
    expect(rawKeys(container)).toHaveLength(0);
  });

  test('has a newsletter form, a sponsorship dossier download and a recap link', () => {
    renderPage(<Dubai2027Page />);
    expect(screen.getByLabelText(en.dubai2027.newsletter.label)).toBeTruthy();
    expect(screen.getByRole('button', { name: en.dubai2027.newsletter.cta })).toBeTruthy();
    const dossier = screen.getByRole('link', { name: en.dubai2027.sponsorship.cta });
    expect(dossier.getAttribute('href')).toBe(dubai2027.dossier.en);
    expect(screen.getByRole('link', { name: en.dubai2027.recap.cta })).toBeTruthy();
  });

  test('newsletter rejects an invalid email and flags the field', () => {
    renderPage(<Dubai2027Page />);
    const input = screen.getByLabelText(en.dubai2027.newsletter.label);
    fireEvent.change(input, { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: en.dubai2027.newsletter.cta }));
    expect(screen.getByText(en.dubai2027.newsletter.invalid)).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  test('does not render the CFP block while Sessionize 2027 is closed', () => {
    const { container } = renderPage(<Dubai2027Page />);
    expect(dubai2027.cfp.open).toBe(false);
    expect(container.querySelector('#cfp')).toBeNull();
    expect(container.textContent).not.toContain(en.dubai2027.cfp.title);
  });

  test('"Dubai 2026 in numbers" only shows figures derived from published data', () => {
    const { container } = renderPage(<Dubai2027Page />);
    expect(container.textContent).toContain(en.dubai2027.numbers.title);
    // Charlas, ponentes, aforo, sponsors y media partners salen de los datos.
    const talks = String(dubaiProgramme2026.items.filter((slot) => slot.sessionId).length);
    expect(container.textContent).toContain(talks);
    expect(container.textContent).toContain(en.dubai2027.numbers.formatValue);
    expect(container.textContent).toContain(en.dubai2027.numbers.items.format);
    // El literal de aforo ya no existe en ningún idioma (clave huérfana).
    expect(en.dubai2027.numbers.items.capacity).toBeUndefined();
    expect(es.dubai2027.numbers.items.capacity).toBeUndefined();
    expect(Object.keys(es.dubai2027.numbers.items)).toEqual(Object.keys(en.dubai2027.numbers.items));
    expect(container.textContent).not.toMatch(/maximum capacity|up to 90/i);
    expect(container.textContent).toContain(String(dubaiSponsors2026.length));
    expect(container.textContent).toContain(String(dubaiMediaPartners2026.length));
    // Ninguna cifra de asistencia o impacto (esas las confirma Antonio).
    expect(container.textContent).not.toMatch(/attendees? (came|present)|asistentes (asistieron|presentes)/i);
  });

  test('the newsletter mailto encodes the typed address (no parameter injection)', () => {
    // R3: un correo con metacaracteres no puede añadir parámetros ni romper la
    // URL; asunto y cuerpo tienen que volver intactos al decodificarse.
    const email = 'pepe+news&<script>?x=1@example.com';
    const body = `Hello, subscribe me: ${email}`;
    const href = buildNewsletterMailto({
      to: dubai2027.newsletter.to,
      subject: 'Subscribe me to the X-Ops newsletter',
      body,
    });
    expect(href.startsWith(`mailto:${dubai2027.newsletter.to}?`)).toBe(true);
    expect(href).not.toMatch(/[<>"]/);
    const params = new URLSearchParams(href.split('?')[1]);
    expect([...params.keys()].sort()).toEqual(['body', 'subject']);
    expect(params.get('body')).toBe(body);
    expect(params.get('subject')).toBe('Subscribe me to the X-Ops newsletter');
  });

  test('never links to the retired registration or to ticket purchase', () => {
    const { container } = renderPage(<Dubai2027Page />);
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs.some((h) => h && h.includes('/registro'))).toBe(false);
    expect(hrefs.some((h) => h && h.includes('openTickets'))).toBe(false);
  });
});

describe('X-Ops Dubai 2026 archive (/dubai/2026)', () => {
  test('renders agenda, speakers, sponsors and media partners sections', () => {
    const { container } = renderPage(<Dubai2026Archive />);
    for (const id of ['agenda', 'ponentes', 'patrocinadores', 'media-partners']) {
      expect(container.querySelector(`#${id}`), `falta #${id}`).toBeTruthy();
    }
    expect(rawKeys(container)).toHaveLength(0);
  });

  test('lists the confirmed sponsors and every media partner', () => {
    const { container } = renderPage(<Dubai2026Archive />);
    for (const sponsor of dubaiSponsors2026) {
      expect(screen.getByRole('heading', { level: 3, name: sponsor.name })).toBeTruthy();
    }
    expect(screen.getAllByRole('article').length).toBeGreaterThanOrEqual(
      dubaiSponsors2026.length + dubaiMediaPartners2026.length,
    );
    expect(container.textContent).toContain(en.dubaiSponsors.title);
  });

  test('shows the final agenda (10 talks) with the post-event note', () => {
    const { container } = renderPage(<Dubai2026Archive />);
    const talks = dubaiProgramme2026.items.filter((slot) => slot.sessionId);
    expect(talks).toHaveLength(10);
    // El disclaimer de la agenda explica por qué no están las sesiones no
    // celebradas (Harmeet y Tanvi) sin nombrar a nadie.
    expect(container.textContent).toMatch(/sessions that did not take place are not listed/i);
    expect(container.textContent).not.toMatch(/Harmeet|Tanvi/);
  });

  test('reads as a past event: no add-to-calendar button, no "may change" or "to be announced" copy', () => {
    const { container } = renderPage(<Dubai2026Archive />);
    expect(container.querySelector('.dubai-programme__calendar-button')).toBeNull();
    expect(container.textContent).not.toContain(en.cityEvent.dubaiProgramme.downloadCalendar);
    expect(container.textContent).not.toMatch(/timings may change|will be announced|to be announced/i);
  });

  test('the archive JSON-LD only exposes public fields', async () => {
    renderPage(<Dubai2026Archive />);
    await waitFor(() => {
      expect(document.querySelector('script[type="application/ld+json"]')).toBeTruthy();
    });
    const events = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => { try { return JSON.parse(node.textContent); } catch { return null; } })
      .filter(Boolean);
    const archive = events.find((node) => node.name === 'X-Ops Dubai 2026');
    expect(archive, 'falta el JSON-LD del archivo').toBeTruthy();
    const raw = JSON.stringify(archive);
    // Ningún correo (ni de ponentes ni de organizadores) y ningún dato de las
    // sesiones que no se celebraron.
    expect(raw).not.toMatch(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/);
    expect(raw).not.toMatch(/b29d5315|1318615|Harmeet|Tanvi/);
    expect(archive.startDate).toMatch(/^2026-11-30/);
    expect(archive.performer.every((person) => person['@type'] === 'Person' && person.name)).toBe(true);
  });

  test('has no registration, ticket or purchase CTA', () => {
    const { container } = renderPage(<Dubai2026Archive />);
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs.some((h) => h && h.includes('/registro'))).toBe(false);
    expect(hrefs.some((h) => h && h.includes('openTickets'))).toBe(false);
    expect(container.textContent).not.toMatch(/reserve your spot|reserva tu entrada|buy ticket/i);
    // El único CTA principal es volver al anuncio de 2027. Se busca en el
    // contenedor y no con getByRole: calcular el nombre accesible de los 66
    // enlaces del archivo sobre todo document.body tarda ~30s en jsdom.
    const cta = [...container.querySelectorAll('a')]
      .find((a) => a.textContent.trim() === en.dubaiArchive.finalCta);
    expect(cta, 'falta el CTA al anuncio de 2027').toBeTruthy();
    expect(cta.getAttribute('href')).toBe('/dubai');
  });
});
