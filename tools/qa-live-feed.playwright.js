/* Pass a fresh Playwright page and index.html URL. Fixtures exercise the
   public response schemas without spending a Launch Library request. */
async (page, url) => {
  const errors = [];
  const check = (value, message) => { if (!value) throw new Error(message); };
  page.on('pageerror', e => errors.push(String(e)));
  const time = Date.now() + 4 * 3600000;
  const iso = ms => new Date(ms).toISOString();
  const image = name => ({ image_url: 'https://thespacedevs-prod.nyc3.digitaloceanspaces.com/media/images/' + name + '.jpg' });
  const first = {
    id: 'first', name: 'Electron | First', net: iso(time), status: { abbrev: 'Go' },
    rocket: { configuration: { full_name: 'Electron', image: image('vehicle') } },
    image: image('flight'), net_precision: { abbrev: 'MIN' },
    launch_service_provider: { name: 'Rocket Lab', total_launch_count: 101 },
  };
  let mode = 'primary';
  await page.route('**/*', route => {
    const target = new URL(route.request().url());
    if (target.origin === new URL(url).origin) return route.continue();
    const json = body => route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
    if (target.pathname.endsWith('/vehicle.jpg')) {
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"/>' });
    }
    if (mode === 'primary' && target.pathname.includes('/launches/upcoming/')) {
      return json({ results: [first, { ...first, id: 'approx', net: iso(time + 86400000),
        net_precision: { abbrev: 'Y' }, status: { abbrev: 'TBC' } }] });
    }
    if (mode === 'backup' && target.pathname.endsWith('/next/5')) {
      return json({ result: [{ id: 9, name: 'Backup', vehicle: { name: 'Unknown rocket' }, t0: iso(time) }] });
    }
    return route.abort();
  });
  await page.goto(url);
  await page.waitForSelector('#hero img.loaded');
  check(await page.evaluate(() => S.feedProvider === 'll2' && S.upcoming.length === 2 && !S.past.length &&
    S.all.every(l => l.source === 'live') && $('#hero img').src.endsWith('/vehicle.jpg')), 'History or photo failure broke the schedule');
  check(await page.evaluate(() => {
    const l = S.byId.get('ll2-approx');
    return l.status === 'tbc' && !hasTime(l) && !CD.reg.has('cd-c-' + l.id) &&
      clockPhase(l) === 'tbd' && !hasFlown(l) && launchDate(l) === String(new Date(l.net).getUTCFullYear());
  }), 'An estimate became a confirmed time');
  first.net = iso(time + 3600000);
  await page.click('#refresh-feed');
  await page.waitForFunction(net => CD.reg.get('cd-hero')?.target === net, time + 3600000);
  mode = 'offline';
  await page.evaluate(() => { sessionStorage.clear(); });
  await page.reload();
  await page.waitForFunction(() => S.source === 'cached');
  check(await page.evaluate(() => S.heroLaunch.id === 'll2-first'), 'Saved schedule not restored');
  mode = 'backup';
  await page.evaluate(() => { localStorage.removeItem('mc2-launches-v1-ll2Up'); });
  await page.click('#refresh-feed');
  await page.waitForFunction(() => S.feedProvider === 'rll');
  check(await page.evaluate(() => S.all.length === 1 && !$('#hero img') &&
    S.heroLaunch.id === 'rl-9'), 'Unknown vehicle received a different rocket photo or mixed data');
  check(!errors.length, errors.join(', '));
  return 'Partial feeds, photo fallback, precision, refresh, offline recovery and backup schedule passed.';
}
