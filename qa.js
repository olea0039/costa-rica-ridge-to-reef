const fs = require('fs');
const http = require('http');
const path = require('path');

let playwright;
try {
  playwright = require('playwright-core');
} catch {
  playwright = require(path.join(process.env.HOME, '.local/share/pointsyeah-monitor/node_modules/playwright-core'));
}
const { chromium } = playwright;

const root = __dirname;
const executablePath = process.env.CHROMIUM_PATH || path.join(
  process.env.HOME,
  '.local/share/playwright-minimal/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell'
);
const libraryPath = process.env.CHROMIUM_LIBRARY_PATH || path.join(
  process.env.HOME,
  '.local/share/playwright-minimal/sysroot/usr/lib/x86_64-linux-gnu'
);
const qaDir = path.join(root, 'qa');
fs.mkdirSync(qaDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.md': 'text/markdown; charset=utf-8'
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const requestPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const relative = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
      const filePath = path.resolve(root, relative);
      if (!filePath.startsWith(root + path.sep) && filePath !== path.join(root, 'index.html')) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      fs.stat(filePath, (statError, stat) => {
        if (statError || !stat.isFile()) {
          res.writeHead(404).end('Not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(filePath).pipe(res);
      });
    });
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, url: `http://127.0.0.1:${address.port}/` });
    });
  });
}

function assert(condition, message, failures) {
  if (!condition) failures.push(message);
}

async function preparePage(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  });
  const geometry = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    step: Math.max(window.innerHeight * 0.75, 420)
  }));
  for (let y = 0; y < geometry.height; y += geometry.step) {
    await page.evaluate((position) => window.scrollTo(0, position), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(160);
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
    document.documentElement.style.scrollBehavior = 'auto';
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => window.scrollY === 0);
  await page.waitForTimeout(160);
}

async function inspectViewport(browser, baseUrl, viewport, name) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];
  const externalRequests = [];
  const origin = new URL(baseUrl).origin;

  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('response', (response) => {
    const url = response.url();
    if (url.startsWith(origin) && response.status() >= 400) badResponses.push(`${response.status()} ${url}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/.test(url) && new URL(url).origin !== origin) externalRequests.push(url);
  });

  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  const failures = [];
  assert(response && response.ok(), `Initial document failed: ${response ? response.status() : 'no response'}`, failures);
  await preparePage(page);

  const report = await page.evaluate(() => {
    const ids = new Set([...document.querySelectorAll('[id]')].map((node) => node.id));
    const missingAnchors = [...document.querySelectorAll('a[href^="#"]')]
      .map((anchor) => anchor.getAttribute('href'))
      .filter((href) => href && href !== '#' && !ids.has(decodeURIComponent(href.slice(1))));
    const brokenImages = [...document.images]
      .filter((image) => !image.complete || image.naturalWidth === 0)
      .map((image) => image.getAttribute('src'));
    const renderedTargets = [...document.querySelectorAll('.button, .picker, .mobile-dock a')]
      .filter((node) => {
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      })
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return { label: node.textContent.trim().replace(/\s+/g, ' '), width: rect.width, height: rect.height };
      });
    const tooSmallTargets = renderedTargets.filter((target) => target.height < 44 || target.width < 44);
    const revealNotVisible = [...document.querySelectorAll('.reveal')]
      .filter((node) => getComputedStyle(node).opacity !== '1')
      .length;
    return {
      h1Count: document.querySelectorAll('h1').length,
      forms: document.forms.length,
      emails: document.querySelectorAll('input[type="email"]').length,
      missingAnchors,
      brokenImages,
      tooSmallTargets,
      revealNotVisible,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      bodyClientWidth: document.body.clientWidth
    };
  });

  assert(report.h1Count === 1, `Expected one H1, found ${report.h1Count}`, failures);
  assert(report.forms === 0, `Expected zero forms, found ${report.forms}`, failures);
  assert(report.emails === 0, `Expected zero email inputs, found ${report.emails}`, failures);
  assert(report.missingAnchors.length === 0, `Missing anchor targets: ${report.missingAnchors.join(', ')}`, failures);
  assert(report.brokenImages.length === 0, `Broken images: ${report.brokenImages.join(', ')}`, failures);
  assert(report.tooSmallTargets.length === 0, `Touch targets below 44px: ${JSON.stringify(report.tooSmallTargets)}`, failures);
  assert(report.revealNotVisible === 0, `${report.revealNotVisible} reveal elements never became visible`, failures);
  assert(report.scrollWidth <= report.clientWidth + 1, `Document overflows horizontally: ${report.scrollWidth} > ${report.clientWidth}`, failures);
  assert(report.bodyScrollWidth <= report.bodyClientWidth + 1, `Body overflows horizontally: ${report.bodyScrollWidth} > ${report.bodyClientWidth}`, failures);

  if (name === 'desktop') {
    await page.locator('.picker[data-option="balance"]').click();
    const balanceState = await page.evaluate(() => ({
      pressed: document.querySelector('.picker[data-option="balance"]').getAttribute('aria-pressed'),
      selected: document.querySelector('.hotel-card.selected')?.dataset.hotel,
      label: document.querySelector('[data-budget-label]')?.textContent.trim(),
      high: document.querySelector('[data-budget-high]')?.textContent.trim(),
      hotel: document.querySelector('[data-hotel-cost]')?.textContent.trim()
    }));
    assert(balanceState.pressed === 'true', 'Balance picker did not become pressed', failures);
    assert(balanceState.selected === 'balance', `Wrong selected card: ${balanceState.selected}`, failures);
    assert(balanceState.label === 'El Mangroove ending', `Wrong budget label: ${balanceState.label}`, failures);
    assert(balanceState.high === '$5,400', `Wrong high budget: ${balanceState.high}`, failures);
    assert(balanceState.hotel === '≈ $2,347', `Wrong hotel subtotal: ${balanceState.hotel}`, failures);

    await page.locator('.picker[data-option="splurge"]').focus();
    await page.keyboard.press('Enter');
    const splurgeState = await page.evaluate(() => ({
      pressed: document.querySelector('.picker[data-option="splurge"]').getAttribute('aria-pressed'),
      selected: document.querySelector('.hotel-card.selected')?.dataset.hotel,
      label: document.querySelector('[data-budget-label]')?.textContent.trim()
    }));
    assert(splurgeState.pressed === 'true', 'Splurge picker is not keyboard-operable', failures);
    assert(splurgeState.selected === 'splurge', `Keyboard selection chose ${splurgeState.selected}`, failures);
    assert(splurgeState.label === 'W Costa Rica ending', `Wrong keyboard-updated label: ${splurgeState.label}`, failures);
  }

  assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(' | ')}`, failures);
  assert(pageErrors.length === 0, `Page errors: ${pageErrors.join(' | ')}`, failures);
  assert(badResponses.length === 0, `Bad local responses: ${badResponses.join(' | ')}`, failures);
  assert(externalRequests.length === 0, `Unexpected external requests: ${externalRequests.join(' | ')}`, failures);

  await preparePage(page);
  await page.screenshot({ path: path.join(qaDir, `${name}.png`), fullPage: true });
  await context.close();
  return { name, viewport, report, consoleErrors, pageErrors, badResponses, externalRequests, failures };
}

async function inspectReducedMotion(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  const result = await page.evaluate(() => ({
    hidden: [...document.querySelectorAll('.reveal')].filter((node) => getComputedStyle(node).opacity !== '1').length,
    behavior: getComputedStyle(document.documentElement).scrollBehavior
  }));
  await context.close();
  return result;
}

(async () => {
  let localServer;
  let baseUrl = process.env.BASE_URL;
  if (!baseUrl) {
    localServer = await startServer();
    baseUrl = localServer.url;
  }
  if (!baseUrl.endsWith('/')) baseUrl += '/';

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    env: { ...process.env, LD_LIBRARY_PATH: libraryPath }
  });

  const viewports = [
    ['desktop', { width: 1440, height: 1100 }],
    ['tablet', { width: 768, height: 1024 }],
    ['mobile-390', { width: 390, height: 844 }],
    ['mobile-320', { width: 320, height: 700 }]
  ];

  const results = [];
  for (const [name, viewport] of viewports) {
    results.push(await inspectViewport(browser, baseUrl, viewport, name));
  }
  const reducedMotion = await inspectReducedMotion(browser, baseUrl);
  if (reducedMotion.hidden !== 0) {
    results[0].failures.push(`${reducedMotion.hidden} reveal elements hidden with reduced motion`);
  }
  if (reducedMotion.behavior !== 'auto') {
    results[0].failures.push(`Reduced-motion scroll behavior is ${reducedMotion.behavior}, expected auto`);
  }

  await browser.close();
  if (localServer) await new Promise((resolve) => localServer.server.close(resolve));

  const failures = results.flatMap((result) => result.failures.map((failure) => `${result.name}: ${failure}`));
  console.log(JSON.stringify({ baseUrl, reducedMotion, results, passed: failures.length === 0, failures }, null, 2));
  process.exitCode = failures.length ? 1 : 0;
})().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
