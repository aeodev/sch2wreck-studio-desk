'use strict';

// Only accept explicitly reconciled, cumulative native reports. A later
// correction can lower the count. Never sum different windows or snapshots.
function launchViews(readings) {
  const metrics = new Map([
    ['Instagram', 'Instagram-origin views'],
    ['Facebook', 'Facebook views'],
    ['TikTok', 'Video views'],
    ['YouTube main', 'Channel views'],
    ['YouTube Gaming', 'Channel views']
  ]);
  const totals = new Map();
  const videos = new Map();
  const start = Date.parse('2026-11-25T00:00:00+08:00');
  for (const row of readings) {
    const at = Date.parse(row.at);
    if (!(at >= start) || !Number.isSafeInteger(row.value) || row.value < 0) continue;
    if (row.source === 'X' && row.metric === 'Video views') {
      const id = (row.scope ?? "").match(/(?:^|\s|\/)(\d{19})$/)?.[1];
      if (id && (!videos.has(id) || at > videos.get(id).at)) videos.set(id, {at, value:row.value});
      continue;
    }
    const metric = metrics.get(row.source);
    if (!metric || ![metric, metric + ' (rounded)'].includes(row.metric)) continue;
    const match = /^Since launch through (\d{4}-\d{2}-\d{2})(?: · (.+))?$/.exec(row.scope);
    if (!match || match[1] < '2026-11-25') continue;
    const through = match[1];
    const date = Date.parse(through + 'T00:00:00+08:00');
    if (!(date <= at)) continue;
    const prev = totals.get(row.source);
    if (prev && (prev.through > through || (prev.through === through && prev.at >= at))) continue;
    totals.set(row.source, {value:row.value, through, at, rounded:row.metric !== metric, note:match[2]});
  }
  if (videos.size) {
    const samples = [...videos.values()];
    totals.set('X', {value:samples.reduce((sum, r) => sum + r.value, 0),
      at:Math.max(...samples.map(r => r.at)), note:videos.size + ' measured videos · partial'});
  }
  return totals;
}

if (typeof module !== 'undefined') module.exports = launchViews;
