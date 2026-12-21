'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const launchViews = require('./views.js');
const row = (value, scope, metric = 'Instagram-origin views', source = 'Instagram', hour = 1) =>
  ({value, scope, metric, source, at:'2026-12-21T0' + hour + ':00:00Z'});
const scope = 'Since launch through 2026-12-20';

test('ignore overlapping windows, combined totals, posts and rewards', () => {
  const rows = [row(61000, 'Nov 22–Dec 19, 2026', 'Views'), row(300, 'Reel', 'Views'),
    row(60000, 'Rolling 28 days'), row(64900, scope, 'Views'),
    row(9000, scope, 'Tracked views', 'Content Rewards')];
  assert.equal(launchViews(rows).size, 0);
  assert.equal(launchViews([...rows, row(59166, scope)]).get('Instagram').value, 59166);
});
test('accept downward corrections and ignore older cutoffs in any order', () => {
  const rows = [row(50, scope), row(40, scope, undefined, undefined, 2),
    row(100, 'Since launch through 2026-12-19', undefined, undefined, 3),
    row(-1, scope), row(123, 'Since launch through 2026-12-22')];
  for (const order of [rows, [...rows].reverse()]) assert.equal(launchViews(order).get('Instagram').value,40);
});
test('separate zero, missing, rounded and distinct X videos', () => {
  const id = '2134849579829039130';
  const rows = [row(0, scope), row(29100, scope, 'Video views (rounded)', 'TikTok'),
    row(200, id, 'Impressions', 'X'), row(50, '4 posts', 'Video views', 'X'),
    row(27,'Clip '+id,'Video views','X'),row(37,'https://x.com/sch2wreck/status/'+id,'Video views','X',2),
    row(5,'2134833820235174233','Video views','X')];
  const totals = launchViews(rows.concat(rows));
  assert.equal(totals.size,3);
  assert.equal(totals.get('Instagram').value,0);
  assert.equal(totals.get('TikTok').rounded,true);
  assert.equal(totals.get('X').value,42);
});
