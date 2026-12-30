// npm run render:cards regenerates the Field Notes social images only.
// Edit field-notes-card-studio.html to change the four shared designs.
const puppeteer = require('puppeteer-core');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const localURL = file => pathToFileURL(path.join(root, file)).href;
const output = path.join(root, 'assets/images/field-notes');
const styles = {
  tech: 'Signal',
  industry: 'Pressing',
  standards: 'Fold',
  multiagent: 'Fold',
  provenance: 'Scope'
};

// Use short cover lines on small social previews. New notes default to their archive title.
const headlines = {
  "whocontrolsthemeans": "Who Controls\nthe Means?",
  "source-medoid": "The Source\nMedoid",
  "pillar-medoid": "The Pillar\nMedoid",
  "independentecon2027": "Independent\nArtist\nEconomics",
  "forensicshybrid": "AI Forensics\nin the DAW",
  "whyhpsdoc": "Why HPS?",
  "hps5axes": "The Five HPS\nScoring Axes",
  "centroidgeo": "Semantic\nCentroids\n& GEO",
  "oct2026aireport": "AI Music\nReport\nOctober 2026",
  "markov-chains": "Markov\nChains",
  "suno6": "How to Use\nSuno v6",
  "sunov6": "The Move\nto Suno v6",
  "neuralvocals": "Neural\nVocals",
  "staccatoreview": "Staccato AI\nReviewed",
  "humanbridge": "Human\nContribution",
  "sunonewtos": "Suno’s Terms\n& the BMG Deal",
  "hp2026": "The Trust\nSignal Chain",
  "saturation": "Music\nSaturation",
  "songstructure": "The Three-\nMinute Song",
  "promptingthemachine": "Prompting\nthe Machine",
  "lastnewgenre": "The Last\nNew Genre",
  "liquidears": "The Liquid\nEar",
  "agentichybridproduction": "The Virtual\nStudio",
  "musicindustryforecast": "AI Music\nForecast\n2026–2031",
  "may2026tools": "AI Music\nTools 2026",
  "trainingday": "Uploading\nMusic to AI",
  "machinehumanhybrid": "Machine\nvs. Human",
  "futureofhybrid": "The Future\nof Hybrid\nProduction",
  "Suno101": "Suno 101",
  "fingerprint": "Audio\nFingerprints",
  "c2pa-music-provenance": "C2PA & Music\nProvenance",
  "hybridproductionstandard": "Hybrid\nProduction\nStandard"
};

async function renderAll() {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.protocol === 'file:' || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
        return request.continue();
      }
      return request.abort();
    });
    await page.goto(localURL('field-notes.html'));
    const notes = await page.evaluate(() => ARTICLES.map(({url, categoryGroup, title}) => ({url, categoryGroup, title})));
    if (!notes.length) throw new Error('No Field Notes found');

    await page.goto(localURL('field-notes-card-studio.html'));
    await page.waitForFunction(() => cards.every(card => card.blank));
    const fonts = await page.evaluate(() => Array.from(document.fonts)
      .filter(face => face.status === 'loaded').map(face => face.family));
    for (const family of ['Space Grotesk', 'JetBrains Mono']) {
      if (!fonts.includes(family)) throw new Error('Missing card font: ' + family);
    }

    const files = new Map();
    for (const { url, categoryGroup, title } of notes) {
      if (!/^[a-z0-9_-]+\.html$/i.test(url)) throw new Error('Unexpected article URL: ' + url);
      const slug = path.basename(url, '.html');
      const filename = slug.toLowerCase() + '.jpg';
      const design = styles[categoryGroup];
      const text = headlines[slug] || title;
      if (!design || files.has(filename) || !text.trim()) throw new Error('Check archive entry: ' + url);
      const data = await page.evaluate(({ design, text }) => {
        const card = cards.find(item => item.variant[0] === design);
        if (!render(card.canvas.getContext('2d'), card, text)) throw new Error('Title does not fit: ' + text);
        return card.canvas.toDataURL('image/jpeg', .93);
      }, { design, text });
      files.set(filename, Buffer.from(data.split(',')[1], 'base64'));
      console.log(design, filename);
    }
    fs.mkdirSync(output, { recursive: true });
    for (const [name, data] of files) fs.writeFileSync(path.join(output, name), data);
    console.log('Rendered ' + files.size + ' Field Notes cards.');
  } finally {
    await browser.close();
  }
}

renderAll().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
