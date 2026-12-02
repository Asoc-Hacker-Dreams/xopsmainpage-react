import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import es from '../i18n/locales/es.json';
import en from '../i18n/locales/en.json';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const read = (rel) => fs.readFileSync(path.join(HERE, rel), 'utf8');
const ARCHIVE = read('./Dubai2026Archive.jsx');
const ANNOUNCE = read('./Dubai2027Page.jsx');
const CITY = read('./CityEventPage.jsx');
const APP = read('../App.jsx');

/**
 * Coherencia de Dubái después del cierre de la edición 2026
 * (pedido de Antonio, 1-dic-2026).
 *
 * Tres reglas que antes no tenían test y que este fichero sujeta:
 *
 *  1. Jornada única: ni en el archivo 2026 ni en el anuncio 2027 puede volver
 *     a aparecer el "Executive Summit" ni dos formatos (decisión del 26-nov).
 *  2. Sin venta ni registro de 2026: ninguna de las dos pantallas enlaza
 *     /registro ni abre el modal de entradas, y /registro redirige.
 *  3. El navbar de Dubái apunta a destinos que EXISTEN: los anclas de 2026
 *     (#agenda, #ponentes) están en /dubai/2026, no en /dubai, que desde el
 *     cierre es el anuncio de 2027.
 */
describe('Dubái: archivo 2026 + anuncio 2027 (1-dic-2026)', () => {
  it('el bloque grande del hero se llama "Programa", no "Executive Summit"', () => {
    expect(es.cityEvent.experience.summitTitle).toBe('Programa');
    expect(en.cityEvent.experience.summitTitle).toBe('Programme');
    for (const loc of [es, en]) {
      expect(loc.cityEvent.experience.summitTitle).not.toMatch(/executive\s+summit/i);
    }
  });

  it('la sección de la agenda se titula "Programa", no "Programa ejecutivo"', () => {
    expect(es.cityEvent.summit.agendaTitle).toBe('Programa');
    expect(en.cityEvent.summit.agendaTitle).toBe('Programme');
    for (const loc of [es, en]) {
      expect(loc.cityEvent.summit.agendaTitle).not.toMatch(/executive/i);
    }
  });

  it('ningún CTA dice "Explorar Summit" ni "Explore Summit"', () => {
    expect(es.cityEvent.experience.viewSummit).not.toMatch(/summit/i);
    expect(en.cityEvent.experience.viewSummit).not.toMatch(/summit/i);
    expect(es.cityEvent.program.summit.cta).not.toMatch(/summit/i);
    expect(en.cityEvent.program.summit.cta).not.toMatch(/summit/i);
  });

  it('el copy de una jornada no promete dos formatos', () => {
    for (const loc of [es, en]) {
      expect(loc.cityEvent.program.dubaiTitle).toMatch(/one day|una jornada/i);
      const textoDubai = JSON.stringify(loc.cityEvent.program.dubaiTitle) +
        JSON.stringify(loc.cityEvent.program.dubaiSubtitle) +
        JSON.stringify(loc.cityEvent.program.dubaiTrack);
      expect(textoDubai).not.toMatch(/two formats|dos formatos/i);
    }
  });

  it('CityEventPage deja de pintar el contenido de 2026 (ahora es un dispatch)', () => {
    // Madrid aplazado sigue con su comunicado; Dubái se resuelve en Dubai2027Page.
    expect(CITY).toContain('<MadridPostponementNotice expanded />');
    expect(CITY).toContain('return <Dubai2027Page />;');
    // Y ya no queda la agenda/hero de 2026 en este fichero.
    expect(CITY).not.toContain('DubaiProgrammeTimeline');
    expect(CITY).not.toContain('city-hero__ticket-link');
  });

  it('ni el anuncio 2027 ni el archivo 2026 llevan registro ni venta de 2026', () => {
    for (const [name, src] of [['anuncio', ANNOUNCE], ['archivo', ARCHIVE]]) {
      expect(src, `${name}: enlace a /registro`).not.toContain('/registro');
      expect(src, `${name}: CTA de compra`).not.toMatch(/openTickets|showTicketModal|ticketModal/);
    }
    // El registro viejo redirige al anuncio de 2027 en vez de servir un
    // formulario cuyo backend ya no existe.
    expect(APP).toContain('<Route path="/registro" element={<Navigate to="/dubai" replace />} />');
    expect(APP).toContain('<Route path="/registration" element={<Navigate to="/dubai" replace />} />');
    expect(APP).not.toContain("import RegistrationForm from './pages/RegistrationForm';");
  });

  it('los enlaces viejos de 2026 van al archivo, no a un 404 ni al anuncio equivocado', () => {
    expect(APP).toContain('<Route path="/agenda" element={<Navigate to="/dubai/2026#agenda" replace />} />');
    expect(APP).toContain('<Route path="/ponentes" element={<Navigate to="/dubai/2026#ponentes" replace />} />');
    expect(APP).toContain('<Route path="/summit" element={<Navigate to="/dubai/2026#agenda" replace />} />');
    // La ruta del archivo existe y el sitemap la incluye.
    expect(APP).toContain('<Route path="/dubai/2026" element={<Dubai2026Archive />} />');
    const routes = read('../../scripts/prerender-routes.mjs');
    expect(routes).toContain("'/dubai/2026'");
  });

  it('el navbar de Dubái apunta a destinos que existen y no ofrece entradas', () => {
    const inicio = APP.indexOf('isDubaiContext ? (');
    expect(inicio).toBeGreaterThan(-1);
    // Solo el fragmento de Dubái: el de Madrid va justo despues.
    const ramaDubai = APP.slice(inicio, APP.indexOf(') : (', inicio));
    expect(ramaDubai).toContain('to="/dubai"');
    expect(ramaDubai).toContain('to="/dubai/2026"');
    expect(ramaDubai).toContain("t('nav.newsletter')");
    // Ni enlaces rotos a las secciones de 2026 (#agenda/#ponentes no existen
    // en el anuncio de 2027) ni al bloque de Summit.
    expect(ramaDubai).not.toContain('href="#agenda"');
    expect(ramaDubai).not.toContain('nav.summit');
    // El CTA principal del navbar en contexto Dubái es la newsletter, no
    // "Entradas".
    const bloqueBoton = APP.slice(APP.indexOf(') : isDubaiContext ? ('));
    const finBloque = bloqueBoton.indexOf('</Link>');
    expect(finBloque).toBeGreaterThan(-1);
    expect(bloqueBoton.slice(0, finBloque)).toContain("t('nav.newsletter')");
    expect(bloqueBoton.slice(0, finBloque)).not.toContain('setShowTicketModal');
  });

  it('la portada no ofrece compra de entradas mientras no haya venta abierta', () => {
    // Copilot (PR #234, high): el CTA raíz abría el modal con el evento de
    // Dubái 2026, ya celebrado. El único disparador del modal que queda es
    // ?openTickets=1 (la ruta /tickets), no un botón público.
    expect(APP).not.toContain('onClick={() => setShowTicketModal(true)}');
    expect(APP).toContain('<Link to="/dubai" className="btn-hero-primary">');
    expect(APP).toContain("{t('announcement.ctaDubai')}");
    // Y el CTA del navbar genérico tampoco vende: lleva al anuncio de 2027.
    const bloque = APP.slice(APP.indexOf(') : (', APP.indexOf('nav.dubai2027')));
    expect(bloque).toContain('to="/dubai"');
  });

  it('la fecha de Dubái 2027 se publica como ventana, sin día inventado', () => {
    for (const loc of [es, en]) {
      expect(loc.dubai2027.intro.title).toMatch(/November 2027|noviembre de 2027/i);
    }
    // La ventana y el estado los fija el fichero de datos: la fecha exacta
    // sigue pendiente de Antonio y el CFP no se pinta mientras Sessionize
    // 2027 no esté abierto (t_cace0f3e).
    const data = read('../data/dubai2027.js');
    expect(data).toContain("en: 'Late November 2027'");
    expect(data).toContain("es: 'Finales de noviembre de 2027'");
    expect(data).toMatch(/exactDate:\s*null/);
    expect(data).toMatch(/open:\s*false/);
  });
});
