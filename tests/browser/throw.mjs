// Exercise the built bundle, including the no-WebGL fallback. Run after bun run build.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

async function play(webgl) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: webgl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-webgl'],
  });
  try {
    const page = await browser.newPage({
      viewport: webgl ? { width: 1100, height: 720 } : { width: 390, height: 844 },
      hasTouch: !webgl,
    });
    const errors = [];
    page.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 400));
    });
    // No network access or running server needed. Only serve our static build.
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://demo.invalid') return route.abort();
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      return route.fulfill({ path: resolve('dist', file) });
    });
    await page.goto('https://demo.invalid/');
    const button = (name) => page.getByRole('button', { name, exact: true });
    const aim = page.getByRole('slider', { name: 'Aim angle' });
    const carry = page.getByText(/m carry/);
    await aim.waitFor();
    assert.equal(await carry.count(), 0);
    if (webgl) {
      // The aiming reticle mounts only after the scene has loaded.
      await page.getByTestId('aim-reticle').waitFor();
      await page.locator('canvas').click({ position: { x: 595, y: 370 } });
      assert.ok(Number(await aim.inputValue()) > 0);
      console.log('Selected WebGL heading', await aim.inputValue());
      await button('Putter').click();
    } else {
      const target = page.locator('rect[cursor="crosshair"]');
      const box = await target.boundingBox();
      assert.ok(box);
      await target.tap({ position: { x: box.width * 0.6, y: box.height * 0.25 } });
      assert.ok(Number(await aim.inputValue()) < 0);
    }
    await button('Center on basket').click();
    await aim.press('ArrowRight');
    assert.equal(await aim.inputValue(), '0.1');
    await button('Simulate flight').click();
    await button('Skip to landing').waitFor();
    assert.equal(await carry.count(), 0);
    // Allow slower software rendering on a hosted runner.
    try {
      await carry.waitFor({ timeout: 60000 });
    } catch (e) {
      console.error('Playback stalled', await page.locator('body').innerText());
      throw e;
    }
    console.log(webgl ? 'WebGL' : 'Mobile plot', await page.getByRole('status').innerText());
    if (webgl) {
      await button('Go to disc').click();
      await page.getByTestId('landing-marker').waitFor();
    } else {
      assert.equal(
        await page.locator('polyline[stroke-linejoin], g[stroke-linejoin] polyline').count(),
        2,
      );
    }
    const original = await carry.innerText();
    await button('Simulate flight').click();
    await button('Skip to landing').click();
    await carry.waitFor();
    assert.equal(await carry.innerText(), original);
    await button('Aim left').click();
    assert.equal(await carry.count(), 0);
    if (webgl) {
      await button('Preview off').click();
      await page.getByText('Preview · carry').waitFor();
      await button('Preview on').click();
      await page.getByTestId('landing-marker').waitFor({ state: 'detached' });
    }
    if (!webgl) await button('Controls').click();
    const molds = page.getByRole('combobox', { name: 'Select a disc mold' });
    await molds.selectOption('innova-wraith');
    await button('Simulation data and sources').click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.match(await dialog.innerText(), /Innova Wraith/);
    assert.match(await dialog.innerText(), /211 mm/);
    assert.match(await dialog.innerText(), /Jonas Pettersson/);
    assert.ok((await dialog.getByRole('link').count()) >= 10);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await button('Experimental · Star Wraith fit').click();
    assert.equal(
      await button('Experimental · Star Wraith fit').getAttribute('aria-pressed'),
      'true',
    );
    await molds.selectOption('innova-firebird');
    assert.equal(await button('CFD fit').getAttribute('aria-pressed'), 'true');
    await button('Preview off').click();
    await button('Flat').click();
    if (!webgl) {
      await button('Hide').click();
      await button('Results').click();
    }
    await button('Keep flight for comparison').click();
    if (!webgl) await button('Controls').click();
    await button('10° hyzer').click();
    await button('Roller').click();
    assert.equal(await button('Ground physics').getAttribute('aria-pressed'), 'true');
    if (!webgl) {
      await button('Hide').click();
      await button('Results').click();
    }
    await page.getByText(/m from tee at rest/).waitFor();
    await page.getByText(/Blue · Firebird · 0°/).waitFor();
    await button('Clear comparison').click();
    console.log('Verified mold sources, comparison and ground results', webgl ? 'WebGL' : 'mobile');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

await play(false);
await play(true);
