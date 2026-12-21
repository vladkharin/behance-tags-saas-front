import { StrictMode } from 'react';
import { setI18n } from 'react-i18next';
import { act, fireEvent, screen } from '@testing-library/react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { ThemeProvider } from '../context/ThemeContext';
import { renderPage } from '../entry-server';
import { getPageMetadata, renderMetadata } from '../seo/metadata';
import { GUIDES_ARTICLES } from '../data/guidesData';
import { initialLanguage } from '../utils/language';
import { MOCK_DEMO_PROJECT, MOCK_DEMO_DETAILS } from '../utils/mockDemoData';
import api from '../api/axios';

vi.mock('../services/acquisition', async (importOriginal) => ({
  ...await importOriginal<typeof import('../services/acquisition')>(),
  recordVisit: vi.fn().mockResolvedValue(undefined),
  recordCtaClick: vi.fn().mockResolvedValue(undefined),
  recordTagHelperAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../api/axios', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

// Import the real browser bootstrap configuration with a fresh English browser.
// The production prerender declares Russian; navigator must not replace it.
localStorage.clear();
document.documentElement.lang = 'ru';
Object.defineProperty(navigator, 'language', { configurable: true, value: 'en-US' });
Object.defineProperty(navigator, 'languages', { configurable: true, value: ['en-US', 'en'] });
const { default: i18n } = await import('../i18n');
const bootLanguage = i18n.language;
const article = GUIDES_ARTICLES.find(item => item.slug === 'statistika-behance-i-pozicii-po-tegam')!;
const pathname = `/guides/${article.slug}`;
let root: Root | undefined;
const realStorage = localStorage;
function denyStorage(method: 'read' | 'write') {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => { if (method === 'read') throw new DOMException('Unavailable', 'SecurityError'); return realStorage.getItem(key); },
    setItem: (key: string, value: string) => { if (method === 'write') throw new DOMException('Full', 'QuotaExceededError'); realStorage.setItem(key, value); },
    removeItem: (key: string) => realStorage.removeItem(key),
  });
}

async function prepareDocument() {
  const markup = await renderPage(pathname);
  // Prerender runs in a separate process in production; restore the client singleton.
  setI18n(i18n);
  document.head.innerHTML = renderMetadata(getPageMetadata(pathname));
  document.documentElement.lang = 'ru';
  document.body.innerHTML = `<div id="root">${markup}</div>`;
  window.history.replaceState({}, '', pathname);
}
async function mountClient() {
  await i18n.changeLanguage(initialLanguage());
  root = createRoot(document.getElementById('root')!);
  await act(async () => { root!.render(<StrictMode><ThemeProvider><App /></ThemeProvider></StrictMode>); });
}
function expectGuidePreview(language: 'en' | 'ru') {
  const page = getPageMetadata(pathname, language);
  expect(schema().image).toBe(page.image);
  for (const field of ['og:image', 'twitter:image']) {
    const attr = field === 'og:image' ? 'property' : 'name';
    expect(document.querySelectorAll(`meta[${attr}="${field}"]`)).toHaveLength(1);
    expect(document.querySelector(`meta[${attr}="${field}"]`)).toHaveAttribute('content', page.image);
    expect(document.querySelector(`meta[${attr}="${field}:alt"]`)).toHaveAttribute('content', page.imageAlt);
  }
}
function schema() {
  return JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
}

beforeEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  await prepareDocument();
});
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Public prerender after the real client tree mounts', () => {
  it('keeps one position-loss panel when the demo refreshes and filters change', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    window.history.replaceState({}, '', '/demo');
    const errors = vi.spyOn(console, 'error');
    await mountClient();
    const filter = await screen.findByText('Места 31–100');
    fireEvent.click(filter);
    fireEvent.click(filter);
    expect(screen.getAllByText('Потеряли позиции')).toHaveLength(1);
    expect(errors.mock.calls.flat().join(' ')).not.toContain('same key');
  });

  it('renders the complete educational demo without auth/project API calls when storage reads are denied', async () => {
    document.head.innerHTML = renderMetadata(getPageMetadata('/demo'));
    document.body.innerHTML = '<div id="root"></div>';
    window.history.replaceState({}, '', '/demo');
    denyStorage('read');
    vi.mocked(api.get).mockClear();
    vi.mocked(api.post).mockClear();
    await mountClient();
    expect(await screen.findByRole('heading', { level: 1, name: MOCK_DEMO_PROJECT.title })).toBeInTheDocument();
    expect(screen.getByText(i18n.t('dashboard.demo.sampleNotice'))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('common.rankMethod.title'))).toBeInTheDocument();
    for (const tag of MOCK_DEMO_DETAILS.tagsMatrix) {
      expect(screen.getAllByText(`#${tag.tag}`, { exact: true })).toHaveLength(
        1 + Number(["ui ux","dashboard","animation"].includes(tag.tag)) + Number(tag.tag === "animation"),
      );
    }
    expect(screen.getAllByText('>100').length).toBeGreaterThan(0);
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('keeps RU text, metadata and Article language for a fresh en-US browser', async () => {
    expect(bootLanguage).toBe('ru');
    const before = document.querySelector('.guide-content')!.textContent;
    await mountClient();
    expect(document.querySelector('.guide-content')!.textContent).toBe(before);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title);
    expect(document.title).toBe(`${article.title} — BeRanked`);
    expect(document.documentElement.lang).toBe('ru');
    expect(schema()).toMatchObject({ headline: article.title, inLanguage: 'ru' });
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'index, follow');
  });

  it('honours a saved regional English preference and an explicit RU/EN switch', async () => {
    localStorage.setItem('i18nextLng', 'en-US');
    await mountClient();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.titleEn);
    expect(document.title).toBe(`${article.titleEn} — BeRanked`);
    expect(document.documentElement.lang).toBe('en');
    expect(schema()).toMatchObject({ headline: article.titleEn, inLanguage: 'en' });
    expectGuidePreview('en');
    expect(localStorage.getItem('i18nextLng')).toBe('en');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'EN' })));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title);
    expect(document.title).toBe(`${article.title} — BeRanked`);
    expect(schema().inLanguage).toBe('ru');
    expectGuidePreview('ru');
    expect(localStorage.getItem('i18nextLng')).toBe('ru');
  });

  it('normalizes saved ru-RU and ignores browser/query language without a saved choice', async () => {
    localStorage.setItem('i18nextLng', 'ru-RU');
    await mountClient();
    expect(i18n.language).toBe('ru');
    expect(localStorage.getItem('i18nextLng')).toBe('ru');
    expect(schema().inLanguage).toBe('ru');
    localStorage.removeItem('i18nextLng');
    window.history.replaceState({}, '', `${pathname}?lng=en`);
    expect(initialLanguage()).toBe('ru');
  });

  it.each(['read', 'write', 'invalid-theme'] as const)('keeps the complete article visible when storage fails: %s', async mode => {
    const before = document.querySelector('.guide-content')!.textContent;
    if (mode === 'read') denyStorage('read');
    if (mode === 'write') denyStorage('write');
    if (mode === 'invalid-theme') localStorage.setItem('theme', 'bad theme');
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await mountClient();
    expect(document.querySelector('.guide-content')!.textContent).toBe(before);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title);
    expect(document.title).toBe(`${article.title} — BeRanked`);
    expect(errors).not.toHaveBeenCalled();
  });

  it('restores index metadata when navigating back from the noindex auth page', async () => {
    await mountClient();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Войти' })));
    expect(window.location.pathname).toBe('/auth');
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
    await act(async () => {
      window.history.pushState({}, '', pathname);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'index, follow');
    expect(document.querySelectorAll('meta[name=robots]')).toHaveLength(1);
    expect(document.querySelectorAll('link[rel=canonical]')).toHaveLength(1);
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', `https://beranked.domcraft.digital${pathname}`);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(article.title);
  });
});
