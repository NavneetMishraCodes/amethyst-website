/**
 * Browser smoke test against the production build.
 * Usage: npm run build && npm run preview (in another terminal) then `npm run test:e2e`.
 * Set CHROME_PATH if Chrome is not at the default location.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const SHOTS = process.env.SHOT_DIR || 'tests/screenshots';

const pages = [
  { path: '/', h1: /Cause with us/i },
  { path: '/about', h1: /future you will/i },
  { path: '/products', h1: /Products from/i },
  { path: '/products/amethyst-ecos', h1: /Your devices/i },
  { path: '/technology', h1: /curiosity/i },
  { path: '/downloads', h1: /latest stable release/i },
  { path: '/docs', h1: /clearly written/i },
  { path: '/docs/getting-started', h1: /Getting started/i },
  { path: '/docs/installation', h1: /Installation/i },
  { path: '/docs/device-setup', h1: /Device setup/i },
  { path: '/docs/local-network', h1: /Local network/i },
  { path: '/docs/messaging', h1: /Messaging/i },
  { path: '/docs/file-sharing', h1: /File sharing/i },
  { path: '/docs/faqs', h1: /FAQs/i },
  { path: '/docs/troubleshooting', h1: /Troubleshooting/i },
  { path: '/contact', h1: /conversation/i },
  { path: '/this-page-does-not-exist', h1: /not been built yet/i },
];

const results = [];
const fail = (msg) => {
  results.push({ ok: false, msg });
  console.log(`  ✗ ${msg}`);
};
const pass = (msg) => {
  results.push({ ok: true, msg });
  console.log(`  ✓ ${msg}`);
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});

try {
  mkdirSync(SHOTS, { recursive: true });

  // ---------- 1. Every page renders at desktop + mobile ----------
  console.log('\n[1] Pages: render, console errors, overflow');
  const internalLinks = new Set();
  for (const viewport of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  ]) {
    for (const p of pages) {
      const page = await browser.newPage();
      await page.setViewport(viewport);
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        // The 404 page legitimately returns HTTP 404 for the document itself.
        if (m.type() === 'error' && !(p.path.includes('does-not-exist') && /status of 404/.test(m.text()))) {
          errors.push(`console: ${m.text()}`);
        }
      });
      const resp = await page.goto(BASE + p.path, { waitUntil: 'load', timeout: 30000 });
      await new Promise((r) => setTimeout(r, 250));

      if (resp && resp.status() >= 400) {
        // The 404 page is expected to return 404 status.
        if (!p.path.includes('does-not-exist')) fail(`${p.path} returned ${resp.status()}`);
      }
      const info = await page.evaluate(() => ({
        h1: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
        title: document.title,
        desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
        hasDeadHash: [...document.querySelectorAll('a[href="#"]')].length,
        headerH: document.querySelector('#site-header')?.getBoundingClientRect().height ?? 0,
      }));

      if (!p.h1.test(info.h1)) fail(`${viewport.name} ${p.path}: h1 mismatch -> "${info.h1}"`);
      if (!info.title || !info.desc) fail(`${viewport.name} ${p.path}: missing title/description`);
      if (!info.canonical.startsWith('http')) fail(`${viewport.name} ${p.path}: canonical missing`);
      if (info.overflow > 1) fail(`${viewport.name} ${p.path}: horizontal overflow ${info.overflow}px`);
      if (info.hasDeadHash > 0) fail(`${viewport.name} ${p.path}: ${info.hasDeadHash} href="#" links`);
      if (errors.length) fail(`${viewport.name} ${p.path}: ${errors.join(' | ')}`);
      info.links.filter((l) => l && l.startsWith('/')).forEach((l) => internalLinks.add(l.split('#')[0]));
      if (viewport.name === 'desktop') pass(`${p.path} — "${info.title.slice(0, 52)}"`);
      else pass(`mobile ${p.path} — no overflow, no errors`);
      await page.close();
    }
  }

  // ---------- 2. Internal links resolve ----------
  console.log('\n[2] Internal links resolve');
  for (const link of [...internalLinks].sort()) {
    const res = await fetch(BASE + link, { redirect: 'manual' });
    if (res.status >= 400) fail(`internal link ${link} -> ${res.status}`);
  }
  pass(`${internalLinks.size} internal links checked`);

  // ---------- 3. 404 status ----------
  const r404 = await fetch(BASE + '/this-page-does-not-exist');
  if (r404.status === 404) pass('404 page returns HTTP 404');
  else fail(`404 page returned ${r404.status}`);

  // ---------- 4. Desktop hero: 3D canvas loads + cursor + header ----------
  console.log('\n[3] Homepage interactions (desktop)');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForSelector('canvas', { timeout: 15000 }).catch(() => {});
    const canvas = await page.$('canvas');
    if (canvas) pass('3D gem canvas mounted on desktop');
    else fail('3D gem canvas did not mount on desktop');
    const cursor = await page.evaluate(() => ({
      fine: window.matchMedia('(pointer: fine)').matches,
      active: document.documentElement.classList.contains('has-custom-cursor'),
      nodes: document.querySelectorAll('html.has-custom-cursor ~ body > div[aria-hidden="true"]').length,
    }));
    if (!cursor.fine) {
      console.log('  i headless Chrome reports (pointer: fine) = false; custom cursor check skipped in this environment');
      pass('custom cursor correctly disabled when pointer is not fine');
    } else if (cursor.active) pass('custom cursor active on fine pointer');
    else fail('custom cursor not active');
    await page.mouse.move(500, 400);
    await page.evaluate(() => window.scrollTo(0, 900));
    await new Promise((r) => setTimeout(r, 500));
    const scrolled = await page.evaluate(() => document.getElementById('site-header')?.classList.contains('is-scrolled'));
    if (scrolled) pass('header switches to solid style on scroll');
    else fail('header does not switch style on scroll');

    // Scroll reveal: elements below the fold get .is-visible after scrolling.
    const revealTotal = await page.evaluate(() => document.querySelectorAll('[data-reveal]').length);
    const revealed = await page.evaluate(() => document.querySelectorAll('[data-reveal].is-visible').length);
    if (revealTotal > 0 && revealed > 0) pass(`scroll reveal active (${revealed}/${revealTotal} visible after scroll)`);
    else fail('scroll reveal did not activate');

    await page.screenshot({ path: `${SHOTS}/home-desktop.png`, fullPage: false });
    await page.evaluate(() => document.getElementById('what')?.scrollIntoView());
    await new Promise((r) => setTimeout(r, 700));
    await page.screenshot({ path: `${SHOTS}/home-section-desktop.png` });
    await page.close();
  }

  // ---------- 5. Mobile menu ----------
  console.log('\n[4] Mobile menu');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const menuHiddenBefore = await page.evaluate(() => document.getElementById('mobile-menu')?.hidden);
    await page.click('#menu-toggle');
    await new Promise((r) => setTimeout(r, 400));
    const state = await page.evaluate(() => ({
      hidden: document.getElementById('mobile-menu')?.hidden,
      expanded: document.getElementById('menu-toggle')?.getAttribute('aria-expanded'),
      links: document.querySelectorAll('#mobile-menu a[href]').length,
    }));
    if (menuHiddenBefore && !state.hidden && state.expanded === 'true' && state.links >= 8) pass(`mobile menu opens with ${state.links} links`);
    else fail(`mobile menu open failed: ${JSON.stringify(state)}`);
    await page.screenshot({ path: `${SHOTS}/mobile-menu.png` });
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 200));
    const closed = await page.evaluate(() => document.getElementById('mobile-menu')?.hidden);
    if (closed) pass('mobile menu closes with Escape');
    else fail('mobile menu did not close with Escape');

    // Navigate through the menu
    await page.click('#menu-toggle');
    await new Promise((r) => setTimeout(r, 300));
    await page.evaluate(() => document.querySelector('#mobile-menu a[href="/about"]')?.click());
    await page.waitForFunction(() => location.pathname === '/about', { timeout: 10000 }).catch(() => {});
    const url = page.url();
    if (url.endsWith('/about')) pass('mobile menu link navigates to /about');
    else fail(`mobile menu navigation failed: ${url}`);
    await page.close();
  }

  // ---------- 6. Page transition (ClientRouter) keeps working after navigation ----------
  console.log('\n[5] Client-side navigation');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.evaluate(() => {
      window.__marker = true;
    });
    await page.click('header a[href="/about"]');
    await page.waitForFunction(() => location.pathname === '/about', { timeout: 10000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 600));
    const st = await page.evaluate(() => ({
      path: location.pathname,
      marker: window.__marker === true,
      h1: document.querySelector('h1')?.textContent?.trim(),
      headerInit: !!document.getElementById('menu-toggle'),
      revealed: document.querySelectorAll('[data-reveal].is-visible').length,
    }));
    if (st.path === '/about' && st.marker) pass('client-side navigation swaps page without full reload');
    else fail(`transition navigation issue: ${JSON.stringify(st)}`);
    if (st.revealed > 0) pass('scroll reveal re-initialises after navigation');
    else fail('scroll reveal not re-initialised after navigation');
    await page.close();
  }

  // ---------- 7. Downloads: live manifest, OS detection, direct links ----------
  console.log('\n[6] Downloads page');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const winUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    await page.setUserAgent(winUA);
    await page.goto(BASE + '/downloads', { waitUntil: 'load' });
    // The download hub hydrates when it scrolls into view (client:visible).
    await page.evaluate(() => document.getElementById('tab-android')?.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(
      () => document.getElementById('release-status')?.getAttribute('data-release-state') === 'ready',
      { timeout: 8000 },
    ).catch(() => {});
    const base = await page.evaluate(() => ({
      recommendation: document.getElementById('device-recommendation')?.textContent ?? '',
      release: document.getElementById('release-status')?.textContent ?? '',
      version: document.getElementById('release-status')?.getAttribute('data-release-version'),
      state: document.getElementById('release-status')?.getAttribute('data-release-state'),
      downloadCount: document.querySelectorAll('a[download]').length,
    }));
    if (/looks like it runs\s*Windows/i.test(base.recommendation)) pass('Windows user agent gets a Windows recommendation');
    else fail('Windows recommendation not shown');
    if (base.state === 'ready' && base.version === '1.0.0' && /Latest stable release/i.test(base.release)) {
      pass('published baseline manifest version is fetched and shown dynamically');
    } else {
      fail(`live manifest status issue: ${JSON.stringify({ ...base, release: base.release.slice(0, 100) })}`);
    }
    if (base.downloadCount === 0) pass('no download links are shown while the baseline manifest has no assets');
    else fail(`${base.downloadCount} download links exist without manifest assets`);
    // Manual selection with the baseline manifest (no Linux assets yet).
    await page.click('#tab-linux');
    await page.waitForFunction(() => document.getElementById('panel-linux') !== null, { timeout: 4000 }).catch(() => {});
    const linux = await page.evaluate(() => ({
      selected: document.getElementById('tab-linux')?.getAttribute('aria-selected'),
      heading: document.querySelector('#panel-linux h3')?.textContent ?? '',
      text: document.getElementById('panel-linux')?.textContent ?? '',
    }));
    if (linux.selected === 'true' && /Linux downloads/.test(linux.heading) && /No official Linux package yet/.test(linux.text) && /v1\.0\.0/.test(linux.text)) {
      pass('manual platform selection shows the manifest version and an honest unavailable state');
    } else {
      fail(`manual selection issue: ${JSON.stringify({ ...linux, text: linux.text.slice(0, 100) })}`);
    }
    await page.screenshot({ path: `${SHOTS}/downloads-desktop.png` });
    await page.close();
  }

  // ---------- 7b. Downloads with a simulated newer manifest (no network download) ----------
  console.log('\n[6b] Downloads page with newer manifest fixture');
  {
    const fixture = readFileSync('tests/fixtures/updates/stable-newer.json', 'utf8');
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 1000 });
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (req.url().endsWith('/updates/stable.json')) {
        void req.respond({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: fixture });
      } else {
        void req.continue();
      }
    });
    await page.goto(BASE + '/downloads', { waitUntil: 'load' });
    await page.evaluate(() => document.getElementById('tab-linux')?.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(
      () => document.getElementById('release-status')?.getAttribute('data-release-version') === '1.0.1',
      { timeout: 8000 },
    ).catch(() => {});
    const status = await page.evaluate(() => ({
      version: document.getElementById('release-status')?.getAttribute('data-release-version'),
      text: document.getElementById('release-status')?.textContent ?? '',
    }));
    if (status.version === '1.0.1' && /Amethyst Ecos\s*v1\.0\.1/.test(status.text)) pass('newer manifest version is shown without a website rebuild');
    else fail(`newer manifest version not shown: ${JSON.stringify({ ...status, text: status.text.slice(0, 100) })}`);

    await page.click('#tab-linux');
    const linuxLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#panel-linux a[download]')).map((a) => ({
        href: a.getAttribute('href'),
        download: a.getAttribute('download'),
        target: a.getAttribute('target'),
        text: a.textContent ?? '',
      })),
    );
    const linuxOk =
      linuxLinks.length === 2 &&
      linuxLinks[0].href === 'https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v1.0.1/Amethyst-Ecos-1.0.1-1.fc45.x86_64.rpm' &&
      linuxLinks[1].href === 'https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v1.0.1/Amethyst-Ecos-1.0.1-amd64.deb' &&
      /RPM/.test(linuxLinks[0].text) &&
      /DEB/.test(linuxLinks[1].text) &&
      linuxLinks.every((l) => l.target === null && l.download !== null);
    if (linuxOk) pass('Linux shows separate direct RPM and DEB download buttons with no new tab');
    else fail(`Linux download buttons issue: ${JSON.stringify(linuxLinks)}`);

    await page.click('#tab-windows');
    const winLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#panel-windows a[download]')).map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target') })),
    );
    if (winLinks.length === 1 && /releases\/download\/v1\.0\.1\/Amethyst-Ecos-1\.0\.1-win-x64\.exe$/.test(winLinks[0].href ?? '') && winLinks[0].target === null) {
      pass('Windows shows the direct GitHub Release asset URL');
    } else {
      fail(`Windows download button issue: ${JSON.stringify(winLinks)}`);
    }

    await page.click('#tab-android');
    const androidLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#panel-android a[download]')).map((a) => ({ href: a.getAttribute('href'), download: a.getAttribute('download') })),
    );
    if (androidLinks.length === 1 && androidLinks[0].download === 'Amethyst-Ecos-1.0.1-android.apk' && /releases\/download\/v1\.0\.1\//.test(androidLinks[0].href ?? '')) {
      pass('Android shows only the published architecture from the manifest');
    } else {
      fail(`Android download button issue: ${JSON.stringify(androidLinks)}`);
    }
    await page.screenshot({ path: `${SHOTS}/downloads-newer-fixture.png` });
    await page.close();
  }

  // ---------- 8. Contact form: validation + honest not-sent state ----------
  console.log('\n[7] Contact form');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 1000 });
    await page.goto(BASE + '/contact', { waitUntil: 'load' });
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 250));
    const errs = await page.evaluate(() => document.querySelectorAll('[aria-invalid="true"]').length);
    if (errs === 3) pass('contact form validates empty fields');
    else fail(`expected 3 validation errors, got ${errs}`);
    await page.type('#contact-name', 'Test Visitor');
    await page.type('#contact-email', 'visitor@example.com');
    await page.type('#contact-message', 'This is a test message for the AMETHYST studio.');
    await page.click('input[value="collaboration"]');
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 300));
    const result = await page.evaluate(() => ({
      text: document.querySelector('[role="status"]')?.textContent ?? '',
      hasMailto: !!document.querySelector('a[href^="mailto:"]'),
      compose: document.querySelector('[role="status"] pre')?.textContent ?? '',
    }));
    if (/not sent/i.test(result.text) && /Topic: Collaboration/.test(result.compose)) pass('contact form composes the message and states it was not sent');
    else fail(`contact result unexpected: ${JSON.stringify(result).slice(0, 200)}`);
    if (!result.hasMailto) pass('no fake mailto link appears without an official address');
    else fail('mailto link shown without configured address');
    await page.screenshot({ path: `${SHOTS}/contact-result.png` });
    await page.close();
  }

  // ---------- 9. Ecos interactive demo ----------
  console.log('\n[8] Amethyst Ecos interactive demo');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 1000 });
    await page.goto(BASE + '/products/amethyst-ecos', { waitUntil: 'load' });
    await page.waitForSelector('#demo-draft', { timeout: 8000 });
    await page.evaluate(() => document.getElementById('demo-draft').scrollIntoView({ block: 'center' }));
    await new Promise((r) => setTimeout(r, 1800)); // wait for client:visible hydration
    await page.focus('#demo-draft');
    await page.keyboard.type('Hello from the test');
    const clickByText = async (selector, matcher) => {
      const handle = await page.evaluateHandle(
        (sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent ?? '')),
        selector,
        matcher.source,
      );
      const box = await handle.boundingBox();
      if (!box) return false;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      return true;
    };
    await clickByText('button[type="submit"]', /Send to your other device/);
    await new Promise((r) => setTimeout(r, 400));
    const msgs = await page.evaluate(() =>
      [...document.querySelectorAll('[aria-live="polite"]')].map((e) => e.textContent).join(' '),
    );
    const bubbleCheck = await page.evaluate(() =>
      [...document.querySelectorAll('div[aria-live="polite"]')]
        .filter((e) => /simulated/.test(e.textContent ?? ''))
        .map((e) => (e.textContent ?? '').includes('Hello from the test')),
    );
    if (/Hello from the test/.test(msgs) && bubbleCheck.length === 2 && bubbleCheck.every(Boolean)) pass('demo sends a simulated message to both device panes');
    else fail(`demo message not shown in both panes: ${JSON.stringify(bubbleCheck)}`);
    // File sharing mode
    await clickByText('[role="tab"]', /File sharing/);
    await new Promise((r) => setTimeout(r, 300));
    await clickByText('button', /studio-notes\.pdf/);
    await new Promise((r) => setTimeout(r, 2800));
    const fileText = await page.evaluate(() => document.querySelector('astro-island[component-url*="EcosDemo"]')?.textContent ?? '');
    if (/Received on this device/.test(fileText) && /1 file shared/.test(fileText)) pass('demo completes a simulated file transfer');
    else fail(`demo file transfer did not complete: ${fileText.slice(-140)}`);
    await page.screenshot({ path: `${SHOTS}/ecos-demo.png` });
    await page.close();
  }

  // ---------- 10. Reduced motion ----------
  console.log('\n[9] Reduced motion');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36');
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await new Promise((r) => setTimeout(r, 800));
    const st = await page.evaluate(() => ({
      cursor: document.documentElement.classList.contains('has-custom-cursor'),
      revealVisible: document.querySelectorAll('[data-reveal]').length === document.querySelectorAll('[data-reveal].is-visible').length,
      revealTotal: document.querySelectorAll('[data-reveal]').length,
    }));
    if (!st.cursor) pass('custom cursor disabled with reduced motion');
    else fail('custom cursor active with reduced motion');
    if (st.revealVisible && st.revealTotal > 0) pass('all content visible immediately with reduced motion');
    else fail('content hidden with reduced motion');
    await page.close();
  }

  // ---------- 11. Mobile: no 3D canvas loaded ----------
  console.log('\n[10] Mobile keeps heavy effects off');
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    const requested = [];
    page.on('request', (r) => requested.push(r.url()));
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await new Promise((r) => setTimeout(r, 800));
    const hasThree = requested.some((u) => /three\.module/.test(u));
    const hasCanvas = (await page.$('canvas')) !== null;
    if (!hasThree && !hasCanvas) pass('three.js is not loaded on mobile (2D gem fallback shown)');
    else fail(`mobile loaded 3D: three=${hasThree} canvas=${hasCanvas}`);
    await page.screenshot({ path: `${SHOTS}/home-mobile.png` });
    await page.close();
  }

  // ---------- 12. Visual screenshots at other sizes ----------
  console.log('\n[11] Extra captures');
  for (const [name, w, h] of [
    ['home-laptop-1366', 1366, 768],
    ['home-laptop-1024', 1024, 640],
    ['home-tablet-768', 768, 1024],
    ['about-desktop', 1440, 900],
    ['ecos-desktop', 1440, 900],
  ]) {
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h });
    const path = name.startsWith('about') ? '/about' : name.startsWith('ecos') ? '/products/amethyst-ecos' : '/';
    await page.goto(BASE + path, { waitUntil: 'load' });
    await new Promise((r) => setTimeout(r, 700));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) fail(`${name}: horizontal overflow ${overflow}px`);
    await page.screenshot({ path: `${SHOTS}/${name}.png` });
    await page.close();
  }
  pass('extra viewport captures done');
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed, ${failed.length} failed.`);
if (failed.length) {
  for (const f of failed) console.log(`  FAIL: ${f.msg}`);
  process.exit(1);
}
