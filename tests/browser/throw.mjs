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
      viewport: webgl ? { width: 1280, height: 800 } : { width: 390, height: 844 },
      hasTouch: !webgl,
    });
    const errors = [];
    page.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 400));
        if (/WebGLProgram|shader error|THREE\.WebGLRenderer/i.test(m.text())) errors.push(m.text());
      }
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
    await page.getByRole('heading', { name: 'DGDSIM-Demo', exact: true }).waitFor();
    const notice = page.locator('.demo-note');
    await notice.waitFor();
    assert.match(await notice.innerText(), /Free to use.*Full simulator in development/);
    assert.equal(await notice.getByText('Move the camera', { exact: false }).isVisible(), webgl);
    if (webgl)
      assert.deepEqual(await notice.locator('kbd').allTextContents(), ['W', 'A', 'S', 'D']);
    const aim = page.getByRole('slider', { name: 'Aim angle' });
    const result = page.getByRole('status');
    // On software WebGL an entire throw can finish between two Playwright
    // calls. Inspect the active control and result in the same browser frame.
    async function launch(skip = false) {
      const [playback] = await Promise.all([
        page.waitForFunction((skip) => {
          const button = document.querySelector('.throw-button');
          if (button?.textContent.trim() !== 'Skip to landing') return false;
          if (document.querySelector('[role="status"]')) return 'premature result';
          if (skip) button.click();
          return 'playing';
        }, skip),
        button('Simulate flight').click(),
      ]);
      assert.equal(await playback.jsonValue(), 'playing');
    }
    const capture = async (label) => {
      if (process.env.COURSE_PREVIEWS)
        await page.screenshot({
          path: resolve(process.env.COURSE_PREVIEWS, label + '.jpg'),
          quality: 90,
        });
    };
    const open = async () => {
      if (!webgl) await button('Controls').click();
    };
    const view = async (label) => {
      await button('More views').click();
      await button(label).click();
    };
    assert.equal(await result.count(), 0);
    if (webgl) {
      const reticle = page.getByTestId('aim-reticle');
      await reticle.waitFor();
      await capture('tee');
      const markerX = async () => (await reticle.boundingBox())?.x;
      const before = await markerX();
      await page.mouse.move(465, 340);
      await page.mouse.down();
      await page.mouse.move(525, 350, { steps: 4 });
      await page.mouse.up();
      await page.getByText('Free', { exact: true }).waitFor();
      assert.equal(await aim.inputValue(), '0', 'a drag must not change the throw');
      await page.waitForFunction(
        (x) =>
          Math.abs(
            document.querySelector('[data-testid="aim-reticle"]').getBoundingClientRect().x - x,
          ) > 6,
        before,
      );
      await button('Tee').click();
      await page.locator('canvas').click({ position: { x: 745, y: 430 } });
      assert.ok(Number(await aim.inputValue()) > 0);
      await button('Putter').click();
      await page.getByRole('button', { name: 'Help' }).click();
      await page.keyboard.press('w');
      await button('Close').click();
      assert.equal(await button('Tee').getAttribute('aria-pressed'), 'true');
      await view('Cottage');
      await capture('cottage');
      await page.keyboard.press('w');
      await page.getByText('Free', { exact: true }).waitFor();
      await view('Overhead');
      await page.mouse.wheel(0, -110);
      await page.getByText('Free', { exact: true }).waitFor();
      await button('Tee').click();
      await page.keyboard.down('Space');
      await page.getByText('Free', { exact: true }).waitFor();
      await page.keyboard.up('Space');
      await button('Tee').click();
    } else {
      const target = page.locator('rect[cursor="crosshair"]');
      const box = await target.boundingBox();
      assert.ok(box);
      await target.tap({ position: { x: box.width * 0.6, y: box.height * 0.25 } });
      await open();
      assert.ok(Number(await aim.inputValue()) < 0);
      await capture('mobile-controls');
    }
    assert.equal(await page.locator('.profile-grid button').count(), 4);
    await button('Center on basket').click();
    await aim.press('ArrowRight');
    assert.equal(await aim.inputValue(), '0.1');
    if (webgl) await button('Follow').click();
    await launch();
    await result.waitFor({ timeout: 60000 });
    console.log(webgl ? 'WebGL' : 'Mobile plot', await result.innerText());
    if (webgl) {
      await button('Go to disc').click();
      await page.getByTestId('landing-marker').waitFor();
      await capture('landing');
      const marker = page.getByTestId('landing-marker');
      const landingX = (await marker.boundingBox()).x;
      await page.keyboard.down('KeyD');
      await page.getByText('Free', { exact: true }).waitFor();
      await page.waitForFunction(
        (x) =>
          Math.abs(
            document.querySelector('[data-testid="landing-marker"]').getBoundingClientRect().x - x,
          ) > 5,
        landingX,
      );
      await page.keyboard.up('KeyD');
      await button('Tee').click();
    } else {
      assert.equal(
        await page.locator('polyline[stroke-linejoin], g[stroke-linejoin] polyline').count(),
        2,
      );
      await capture('mobile-plot');
    }
    const original = await result.innerText();
    await launch(true);
    await result.waitFor();
    assert.equal(await result.innerText(), original);
    await open();
    await button('Aim left').click();
    assert.equal(await result.count(), 0);
    if (webgl) {
      await button('Preview flight').click();
      await page.getByText('Preview · carry').waitFor();
      await button('Preview flight').click();
      await page.getByTestId('landing-marker').waitFor({ state: 'detached' });
      await button('Reset').click();
      await page.setViewportSize({ width: 390, height: 844 });
      await button('Controls').waitFor();
      await notice.waitFor();
      const bounds = await notice.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
      await capture('mobile-tee');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

await play(false);
await play(true);
