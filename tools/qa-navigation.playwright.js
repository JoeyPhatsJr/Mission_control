/* Run with a fresh Playwright page and the file:// or localhost URL of index.html.
   Block remote feeds for deterministic navigation and offline recovery checks. */
async (page, url) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.route('**/*', route => {
    const req = new URL(route.request().url());
    if (req.origin === new URL(url).origin && req.protocol === new URL(url).protocol) return route.continue();
    return route.abort();
  });
  const check = (value, message) => { if (!value) throw new Error(message); };
  const center = async selector => {
    const { x, y, width, height } = await page.locator(selector).boundingBox();
    return [x + width / 2, y + height / 2];
  };
  async function drag(from, to, cancel = false) {
    await page.mouse.move(...await center(from));
    await page.mouse.down();
    const [x, y] = await center(to);
    await page.mouse.move(x, y, { steps: 9 });
    if (cancel) await page.mouse.move(x, y + 100);
    await page.mouse.up();
  }
  async function aligned(selector) {
    await page.waitForFunction(sel => {
      const button = document.querySelector(sel);
      if (!button.matches('[aria-selected="true"], [aria-pressed="true"]')) return false;
      const lens = button.parentElement.querySelector('.glass-lens');
      const a = button.getBoundingClientRect(), b = lens.getBoundingClientRect();
      return a.width > 0 && !button.parentElement.classList.contains('moving') &&
        !lens.getAnimations().length &&
        Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1;
    }, selector, { timeout: 3000 });
  }
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto(url);
  await aligned('#tab-missions');
  // Pressing lifts the lens. It should follow a partial drag without
  // selecting a tab, and carry its position through a rapid reversal.
  const [start, y] = await center('#tab-missions');
  const [end] = await center('#tab-timeline');
  await page.mouse.move(start, y);
  await page.mouse.down();
  await page.waitForFunction(() => {
    const lens = document.querySelector('.tabbar .glass-lens').getBoundingClientRect();
    return lens.height > document.querySelector('#tab-missions').offsetHeight + 1;
  });
  await page.mouse.move((start + end) / 2, y);
  await page.waitForFunction(mid => {
    const lens = document.querySelector('.tabbar .glass-lens').getBoundingClientRect();
    return Math.abs(lens.left + lens.width / 2 - mid) < 1;
  }, (start + end) / 2);
  check(await page.getAttribute('#tab-missions', 'aria-selected') === 'true', 'Partial drag changed the selection');
  await page.mouse.move(start, y);
  await page.mouse.up();
  await aligned('#tab-missions');
  check(await page.evaluate(async () => {
    const lens = document.querySelector('.tabbar .glass-lens');
    const left = () => lens.getBoundingClientRect().left;
    const initial = left();
    document.querySelector('#tab-analytics').click();
    for (let i = 0; i < 5 && left() < initial + 5; i++) await new Promise(requestAnimationFrame);
    const position = left();
    document.querySelector('#tab-missions').click();
    return position > initial + 3 && Math.abs(left() - position) < 1;
  }), 'Reversing direction reset the lens');
  await aligned('#tab-missions');
  await drag('#tab-missions', '#tab-timeline');
  await aligned('#tab-timeline');
  await drag('[data-range=all]', '[data-range=upcoming]');
  await aligned('[data-range=upcoming]');
  check(await page.locator('.tl-item').count() > 0 && !await page.locator('.tl-item.past').count(), 'Incorrect upcoming rows');
  await drag('[data-range=upcoming]', '[data-range=past]', true);
  await aligned('[data-range=upcoming]');
  await page.reload();
  await aligned('#tab-timeline');
  await aligned('[data-range=upcoming]');
  await page.click('#tz-btn');
  check(await page.evaluate(() => {
    const launch = S.upcoming[0];
    const prior = launch.net;
    launch.net = Date.UTC(2032, 0, 1, 0, 15);
    reindexData(); renderTimeline();
    const row = document.getElementById('tli-' + launch.id);
    const ok = row.querySelector('.tl-date').textContent === '01' &&
      row.querySelector('.tl-day').textContent.startsWith('THU') &&
      row.previousElementSibling.textContent.includes('January 2032');
    launch.net = prior;
    reindexData(); renderTimeline();
    return ok;
  }), 'UTC day and month grouping');
  await page.click('#density-btn');
  check(await page.locator('#tl-body.compact').count(), 'Density toggle failed');
  await page.focus('#tab-timeline');
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await aligned('#tab-timeline');
  await page.setViewportSize({ width: 390, height: 844 });
  await aligned('#tab-timeline');
  await aligned('[data-range=upcoming]');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await drag('#tab-timeline', '#tab-companies');
  await aligned('#tab-companies');
  await page.click('#tab-missions');
  await aligned('#tab-missions');
  check(await page.evaluate(() => {
    const lens = document.querySelector('.tabbar .glass-lens');
    document.querySelector('#tab-analytics').click();
    const settled = !lens.parentElement.classList.contains('moving') && !lens.getAnimations().length &&
      Math.abs(lens.getBoundingClientRect().left - document.querySelector('#tab-analytics').getBoundingClientRect().left) < 1;
    document.querySelector('#tab-missions').click();
    return settled;
  }), 'Reduced motion ignored');
  await page.evaluate(() => {
    const l = S.heroLaunch;
    l.webcast = 'test-stream';
    l.net = Date.now() + 21 * MIN;
    renderHero();
    updateHeroWindow();
  });
  check(!await page.isVisible('[data-live-watch]'), 'Webcast shown early');
  await page.evaluate(() => { S.heroLaunch.net = Date.now() + 19 * MIN; cdTickAll(); });
  check(await page.isVisible('[data-live-watch]'), 'Webcast unavailable after crossing threshold');
  await page.click('#alerts-btn');
  const enabled = page.locator('#al-enabled');
  const reminder = page.locator('[data-al-min="60"]');
  await enabled.check();
  const before = await reminder.isChecked();
  await reminder.locator('..').click();
  check(await reminder.isChecked() !== before, 'Reminder row did not toggle');
  await enabled.uncheck();
  check(await reminder.isDisabled(), 'Reminders still enabled with alerts off');
  await enabled.check();
  await reminder.locator('..').click();
  await page.click('#al-close');
  await page.click('#search-btn');
  await page.fill('#pal-input', 'falcon');
  await page.click('#pal-clear');
  check(await page.evaluate(() => document.activeElement === $('#pal-input') && !$('#pal-input').value), 'Search did not clear and refocus');
  await page.click('#pal-close');
  await page.click('#hero [data-open-modal]');
  await page.locator('#modal-frame').evaluate(el => { el.scrollTop = el.scrollHeight; });
  check((await page.locator('#m-close').boundingBox()).y > 0, 'Close button scrolled offscreen');
  await page.click('#m-close');
  await page.click('#hero [data-clock]');
  check(await page.evaluate(() => {
    const next = { ...S.heroLaunch, net: Date.now() + 3 * HOUR };
    setData([next], S.past, 'seed');
    return CD.reg.get('cd-clock')?.target === next.net;
  }), 'Clock kept obsolete launch time');
  await page.click('#clock-close');
  await page.click('#tab-globe');
  await page.waitForSelector('#site-list.on .site-row');
  await page.click('#tab-fleet');
  await page.waitForSelector('[data-retry-fleet]');
  check(!errors.length, errors.join(', '));
  return 'Spring motion, reversals, drag cancellation, range, resize, keyboard, reduced motion, alerts, search, mission details, clock refresh, webcast and offline fallback passed.';
}
