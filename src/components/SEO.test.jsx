import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import SEO from './SEO';

const renderSeo = (structuredData) =>
  render(
    <HelmetProvider>
      <SEO title="t" path="/x" structuredData={structuredData} />
    </HelmetProvider>,
  );

describe('SEO JSON-LD', () => {
  it('escapa "<" para que un valor no pueda cerrar el <script>, y sigue siendo JSON equivalente', async () => {
    const payload = { '@type': 'Event', name: 'A </script><img src=x onerror=alert(1)> B' };
    renderSeo(payload);
    await waitFor(() => expect(document.head.querySelector('script[type="application/ld+json"]')).not.toBeNull());
    const raw = document.head.querySelector('script[type="application/ld+json"]').textContent;
    expect(raw).not.toContain('<');
    expect(raw).toContain('\\u003c/script>');
    expect(JSON.parse(raw)).toEqual(payload);
  });

  it('no emite script JSON-LD sin structuredData', async () => {
    renderSeo(null);
    await waitFor(() => expect(document.title).toBeTruthy());
    expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
