// Node-tester (node:test) för nav.js – den rena Bakåt-logiken. Kör: node --test tools/tests/nav.node.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topLayer, layerDepth, closeTop } from '../../nav.js';

test('bakåt: stapeln överst, sedan program, dagsvy och redigera program', () => {
  assert.equal(topLayer({ bar: { k: '2026-11-20', i: 3 }, day: '2026-11-20' }), 'bar');
  assert.equal(topLayer({ prog: 'disk' }), 'prog');
  assert.equal(topLayer({ day: '2026-11-20', pedit: 'disk' }), 'day');
  assert.equal(topLayer({ pedit: 'disk' }), 'pedit');
  assert.equal(topLayer({}), null);
});
test('bakåt: ett lager i taget, sedan inget mer', () => {
  const S = { bar: { k: '2026-11-20', i: 1 }, day: '2026-11-20', prog: null, pedit: null };
  assert.equal(layerDepth(S), 2);
  assert.equal(closeTop(S), true); assert.equal(S.bar, null); assert.equal(S.day, '2026-11-20');
  assert.equal(closeTop(S), true); assert.equal(S.day, null);
  assert.equal(closeTop(S), false, 'dubbeltryck på Bakåt stänger inget mer');
  assert.equal(layerDepth(S), 0);
});
test('bakåt: program i planen och redigera program', () => {
  const S = { prog: 'disk' }; assert.equal(closeTop(S), true); assert.equal(S.prog, null);
  const P = { pedit: 'bil' }; assert.equal(layerDepth(P), 1); closeTop(P); assert.equal(P.pedit, null);
});
test('bakåt: en zons dygn (från Idag) ligger under stapel och program', () => {
  assert.equal(topLayer({ zone: 'SE1', bar: { k: '2026-11-20', i: 0 } }), 'bar');
  const S = { zone: 'SE4' }; assert.equal(layerDepth(S), 1); assert.equal(topLayer(S), 'zone');
  assert.equal(closeTop(S), true); assert.equal(S.zone, null);
});
