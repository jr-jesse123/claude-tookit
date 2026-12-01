// Checks the course navigation: index page, search, the links of every chapter, and takes three shots (written to tmp-nav/).
async (page) => {
  const OUT = '__COURSE_DIR__/tmp-nav/';
  const B = 'http://127.0.0.1:__PORT__/';
  const out = {};
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(B, { waitUntil: 'load' });
  out.indexLinks = await page.locator('li a').count();
  await page.screenshot({ path: OUT + 'index.png' });
  await page.fill('#q', '__SEARCH_TICKET__');
  out.searchTicket = await page.locator('li:not(.hidden)').evaluateAll((l) => l.map((e) => e.querySelector('a').textContent.trim()));
  await page.fill('#q', '__SEARCH_TERM__');
  out.searchTraffic = await page.locator('li:not(.hidden)').evaluateAll((l) => l.map((e) => e.querySelector('a').textContent.trim()));
  await page.fill('#q', 'zzzz');
  out.searchNone = await page.locator('#none').isVisible();
  // walk the whole course by the "próximo" link
  await page.goto(B + 'm1/c1.html', { waitUntil: 'load' });
  const seq = [];
  const problems = [];
  for (let i = 0; i < 40; i++) {
    const t = await page.locator('.cnav').first().locator('.pos').innerText();
    seq.push(t.split(' · ')[0]);
    const idx = await page.locator('.cnav a', { hasText: 'Índice' }).first().getAttribute('href');
    const r = await page.request.get(new URL(idx, page.url()).href);
    if (r.status() !== 200) problems.push(['index link', page.url(), r.status()]);
    const next = page.locator('.cnav').first().locator('a', { hasText: 'próximo' });
    if ((await next.count()) === 0) break;
    await next.click();
    await page.waitForLoadState('load');
  }
  out.walked = seq.length;
  out.first = seq[0];
  out.last = seq[seq.length - 1];
  out.problems = problems;
  // top bar stays visible while scrolling (inside the sticky header) and the bottom bar exists
  await page.goto(B + 'm4/c3.html', { waitUntil: 'load' });
  await page.screenshot({ path: OUT + 'chapter-top.png' });
  await page.evaluate(() => window.scrollTo(0, 2000));
  out.topBarVisibleAfterScroll = await page.locator('header.top .cnav').isVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.screenshot({ path: OUT + 'chapter-bottom.png' });
  out.bottomBar = await page.locator('.cnav.bottom').innerText();
  // first and last chapters: disabled links
  await page.goto(B + 'm1/c1.html', { waitUntil: 'load' });
  out.firstTop = await page.locator('.cnav').first().innerText();
  await page.goto(B + 'm7/c3.html', { waitUntil: 'load' });
  out.lastTop = await page.locator('.cnav').first().innerText();
  return out;
}
