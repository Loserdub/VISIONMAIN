const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'images', 'projects');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
      const filePath = path.join(ROOT, rel);
      if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function getTargets(baseUrl) {
  return [
    {
      id: 'hps-engine',
      url: 'https://trustnodelogic.web.app',
      fallbackUrl: `${baseUrl}/hps-engine.html`,
      width: 900,
      height: 900,
      prepare: async (page) => {
        // Dismiss walkthrough modal (try Escape, close button, or skip/finish)
        await page.keyboard.press('Escape');
        await new Promise((r) => setTimeout(r, 400));
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"], a'));
          const dismiss = btns.find((b) => /skip|close|dismiss|got it|enter workbench|start/i.test(b.textContent || b.getAttribute('aria-label') || ''));
          if (dismiss) dismiss.click();
        });
        await new Promise((r) => setTimeout(r, 500));
        // If walkthrough still visible, click overlay/next until done or hide dialog
        await page.evaluate(() => {
          const modal = Array.from(document.querySelectorAll('div, section, [role="dialog"]')).find(
            (el) => (el.textContent || '').includes('Welcome to HPS') && (el.getBoundingClientRect().width > 400 && getComputedStyle(el).position === 'fixed')
          );
          if (modal) modal.remove();
          document.querySelectorAll('[class*="backdrop"], [class*="overlay"]').forEach((el) => {
            if (getComputedStyle(el).position === 'fixed') el.remove();
          });
        });
        await new Promise((r) => setTimeout(r, 500));
      }
    },
    {
      id: 'mixr',
      url: `${baseUrl}/mixrstudio.html`,
      width: 1000,
      height: 800,
      prepare: async (page) => {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"]'));
          const close = btns.find((b) => /close|skip|×|✕/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')));
          if (close) close.click();
        });
        await page.keyboard.press('Escape');
        await new Promise((r) => setTimeout(r, 500));
      }
    },
    {
      id: 'void',
      url: `${baseUrl}/void.html`,
      width: 880,
      height: 880,
      prepare: async (page) => {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"]'));
          const skip = btns.find((b) => /skip|close|dismiss/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')));
          if (skip) skip.click();
        });
        await page.keyboard.press('Escape');
        await new Promise((r) => setTimeout(r, 500));
      }
    },
    {
      id: 'vision-synth',
      url: 'https://loserdub.github.io/Subtractive/',
      width: 1080,
      height: 648,
      prepare: async (page) => {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"], a'));
          const init = btns.find((b) => /initialize/i.test(b.textContent || ''));
          if (init) init.click();
        });
        await new Promise((r) => setTimeout(r, 1200));
      }
    },
    {
      id: 'artist-finder',
      url: `${baseUrl}/artistfinder.html`,
      width: 960,
      height: 720
    },
    {
      id: 'chordcompose',
      url: 'https://loserdub.github.io/chordcreate/',
      width: 960,
      height: 720
    },
    {
      id: 'blackmirror',
      url: `${baseUrl}/black-mirror.html`,
      width: 720,
      height: 960,
      prepare: async (page) => {
        // Click RANDOMISE + INVOKE so both blue & red phrase matrices glow, hide top nav chrome cleanly
        await page.evaluate(() => {
          const header = document.querySelector('header, nav');
          if (header) header.style.display = 'none';
          const btns = Array.from(document.querySelectorAll('button'));
          const rand = btns.find((b) => /random/i.test(b.textContent || ''));
          if (rand) rand.click();
          setTimeout(() => {
            const inv = btns.find((b) => /invoke/i.test(b.textContent || ''));
            if (inv) inv.click();
          }, 200);
          window.scrollTo(0, 0);
        });
        await new Promise((r) => setTimeout(r, 1200));
      }
    },
    {
      id: 'fractalaudio',
      url: 'https://loserdub.github.io/FractalAudio/',
      width: 760,
      height: 760,
      prepare: async (page) => {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"]'));
          const demo = btns.find((b) => /demo/i.test(b.textContent || ''));
          if (demo) demo.click();
        });
        await new Promise((r) => setTimeout(r, 1200));
        // Collapse visualizer controls drawer so the 3D ink shader fills the entire tile
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const toggle = btns.find((b) => {
            const r = b.getBoundingClientRect();
            return r.top < 100 && r.left > 650 && r.width < 56;
          });
          if (toggle) toggle.click();
        });
        await new Promise((r) => setTimeout(r, 1600));
      }
    },
    {
      id: 'imagesizer',
      url: 'https://loserdub.github.io/IMAGESIZER',
      width: 760,
      height: 760,
      prepare: async (page) => {
        // Check dropdown options and pick a sleek geometric/abstract demo + toggle grid if available
        const opts = await page.evaluate(() => {
          const sel = document.querySelector('select');
          if (!sel) return [];
          return Array.from(sel.options).map((o) => ({ value: o.value, text: o.text }));
        });
        console.log('  [imagesizer demo options]:', JSON.stringify(opts));
        await page.evaluate(() => {
          const sel = document.querySelector('select');
          if (sel) {
            const preferred = Array.from(sel.options).find((o) => /neon|grid|abstract|synth|geo|wave|sphere|cyber|gradient|city|landscape/i.test(o.text));
            const fallback = sel.options.length > 2 ? sel.options[2] : (sel.options[1] || null);
            const pick = preferred || fallback;
            if (pick) {
              sel.value = pick.value;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
          // Toggle grid icon button if present
          const gridBtn = Array.from(document.querySelectorAll('button')).find((b) => /grid/i.test((b.title || '') + ' ' + (b.getAttribute('aria-label') || '')));
          if (gridBtn) gridBtn.click();
        });
        await new Promise((r) => setTimeout(r, 900));
      }
    },
    {
      id: 'jdaw',
      url: 'https://loserdub.github.io/jdaw/',
      width: 1040,
      height: 520
    },
    {
      id: 'deathclock',
      url: 'https://loserdub.github.io/deathclock/',
      width: 780,
      height: 520
    }
  ];
}

async function waitSettle(page) {
  await page.evaluate(async () => {
    try {
      await document.fonts.ready;
    } catch (_) {}
  });
  await new Promise((r) => setTimeout(r, 900));
}

async function captureOne(browser, target, onlyIds) {
  if (onlyIds.length > 0 && !onlyIds.includes(target.id)) {
    return null;
  }
  const outPath = path.join(OUT_DIR, `${target.id}.webp`);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.setViewport({
    width: target.width,
    height: target.height,
    deviceScaleFactor: 1
  });

  // Auto-dismiss any alert/confirm dialogs
  page.on('dialog', async (d) => {
    await d.dismiss().catch(() => {});
  });

  let usedUrl = target.url;
  let ok = false;
  try {
    const resp = await page.goto(target.url, { waitUntil: 'networkidle2', timeout: 25000 });
    if (resp && resp.status() >= 400 && target.fallbackUrl) {
      throw new Error(`HTTP ${resp.status()}`);
    }
    await waitSettle(page);
    if (typeof target.prepare === 'function') {
      await target.prepare(page);
    }
    ok = true;
  } catch (err) {
    console.warn(`[WARN] ${target.id} failed on ${target.url}: ${err.message}`);
    if (target.fallbackUrl) {
      try {
        usedUrl = target.fallbackUrl;
        await page.goto(target.fallbackUrl, { waitUntil: 'networkidle2', timeout: 20000 });
        await waitSettle(page);
        ok = true;
      } catch (err2) {
        console.error(`[FAIL] ${target.id} fallback failed: ${err2.message}`);
      }
    }
  }

  let statusInfo = { id: target.id, ok, url: usedUrl };
  if (ok) {
    await page.screenshot({ path: outPath, type: 'webp', quality: 86 });
    const stats = fs.statSync(outPath);
    statusInfo.bytes = stats.size;
    statusInfo.title = await page.title().catch(() => '');
    console.log(`[OK] ${target.id}.webp (${target.width}x${target.height}) ${Math.round(stats.size / 1024)}KB <- ${usedUrl} | "${statusInfo.title}"`);
  }
  await page.close();
  return statusInfo;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const onlyIds = process.argv.slice(2);
  const { server, baseUrl } = await startStaticServer();
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--font-render-hinting=none'
    ]
  });

  const results = [];
  try {
    const targets = getTargets(baseUrl);
    for (const t of targets) {
      const res = await captureOne(browser, t, onlyIds);
      if (res) results.push(res);
    }
  } finally {
    await browser.close();
    server.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nCaptured ${results.length - failed.length}/${results.length} screenshots.`);
  if (failed.length > 0) {
    console.error('Failed IDs:', failed.map((f) => f.id).join(', '));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
