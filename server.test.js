import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, isBlockedRequestPath } from './server.js';

test('isBlockedRequestPath blocks server/config/dotfiles under both root and base path', () => {
  assert.equal(isBlockedRequestPath('/server.js'), true);
  assert.equal(isBlockedRequestPath('/shujing-legend/server.js'), true);
  assert.equal(isBlockedRequestPath('/package.json'), true);
  assert.equal(isBlockedRequestPath('/shujing-legend/package.json'), true);
  assert.equal(isBlockedRequestPath('/node_modules/express/package.json'), true);
  assert.equal(isBlockedRequestPath('/.nojekyll'), true);
  assert.equal(isBlockedRequestPath('/shujing-legend/assets/index-C1DUWMmX.js'), false);
  assert.equal(isBlockedRequestPath('/shujing-legend/star/pilot.webp'), false);
  assert.equal(isBlockedRequestPath('/'), false);
});

test('Express server serves app HTML, base-path assets, and SPA routes while blocking internal files', async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootHtml = await rootRes.text();
    assert.match(rootHtml, /數獸戰紀/);

    const baseRes = await fetch(`${baseUrl}/shujing-legend/`);
    assert.equal(baseRes.status, 200);
    assert.match(await baseRes.text(), /數獸戰紀/);

    const jsRes = await fetch(`${baseUrl}/shujing-legend/assets/index-C1DUWMmX.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') || '', /javascript/);

    const spriteRes = await fetch(`${baseUrl}/shujing-legend/star/pilot.webp`);
    assert.equal(spriteRes.status, 200);

    const manifestRes = await fetch(`${baseUrl}/shujing-legend/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200);

    const spaRes = await fetch(`${baseUrl}/shujing-legend/adventure`);
    assert.equal(spaRes.status, 200);
    assert.match(await spaRes.text(), /<div id="root"><\/div>/);

    const missingAssetRes = await fetch(`${baseUrl}/shujing-legend/assets/does-not-exist.js`);
    assert.equal(missingAssetRes.status, 404);

    const blockedRes = await fetch(`${baseUrl}/package.json`);
    assert.equal(blockedRes.status, 404);

    const blockedBaseRes = await fetch(`${baseUrl}/shujing-legend/server.js`);
    assert.equal(blockedBaseRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
