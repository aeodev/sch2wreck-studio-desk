'use strict';
(() => {
  const root = byId('current');
  const status = byId('sync-state');
  const postFilter = byId('post-source');
  const empty = {readings:[], attempts:[], releases:[], checkpoints:[]};
  const nonPostScopes = /^(channel|profile|page|studio|account|rolling\b|last \d+\b|all\b)/i;
  const titles = new Map([
    ['Instagram:Boeshi fence', 'Boeshi at the fence'],
    ['YouTube Gaming:Foltyn engine', 'Foltyn’s engine']
  ]);
  const checkpointLabel = {1:'1 hour', 24:'24 hours', 168:'7 days'};
  let currentData = empty;
  let lastBody = '';
  let busy = false;

  for (const account of accountDirectory) postFilter.add(new Option(account.name, account.id));
  postFilter.addEventListener('change', () => renderPosts(currentData));

  function summarize(account, data) {
    const readings = data.readings.filter(row => row.source === account.id);
    const attempt = data.attempts.find(row => row.source === account.id);
    const points = new Map((account.snapshot?.posts ?? []).map(([label, value]) => [label, {label, value}]));
    const unit = account.unit ?? 'views';
    for (const row of readings) {
      const matches = unit === 'impressions'
        ? ['Impressions', 'Post views'].includes(row.metric)
        : row.metric === 'Views';
      if (!matches || nonPostScopes.test(row.scope) || /\b(crosspost|combined)\b/i.test(row.scope)) continue;
      const scope = row.scope.replace(/ Short$/, '');
      const label = titles.get(account.id + ':' + scope) ?? scope;
      const previous = points.get(label);
      if (previous?.at && (previous.at > row.at || (previous.at === row.at && previous.metric === 'Impressions'))) continue;
      const baseline = account.snapshot?.date;
      if (previous && !previous.at && baseline &&
          Date.parse(row.at) < Date.parse(baseline + 'T00:00:00+08:00')) continue;
      points.set(label, {...row, label});
    }
    const posts = [...points.values()].sort((a,b) => b.value - a.value);
    return {
      ...account, readings, attempt, unit, posts,
      value: posts.length ? posts.reduce((sum, post) => sum + post.value, 0) : null
    };
  }

  function accountPanel(rows, opened) {
    const panel = tag('section', undefined, 'panel accounts-panel');
    panel.append(tag('h2', 'Accounts'), tag('p', 'Open an account for post and profile metrics', 'meta'));
    for (const row of rows) {
      const detail = tag('details', undefined, 'account disclosure');
      detail.dataset.account = row.id;
      detail.open = opened.has(row.id);
      const summary = tag('summary');
      const name = tag('span', undefined, 'account-name');
      name.append(tag('b', row.name));
      if (row.handle) name.append(tag('small', row.handle));
      summary.append(name, tag('strong', row.value == null ? 'No data' : number(row.value) + ' ' + row.unit));
      detail.append(summary);
      const content = tag('div', undefined, 'account-content');
      if (row.attempt) {
        const state = {checked:'Checked', partial:'Partial check', failed:'Check failed'}[row.attempt.state];
        content.append(tag('p', state + ' · ' + time(row.attempt.at), 'meta'));
      } else if (row.snapshot) {
        content.append(tag('p', 'Saved sample · ' + day(row.snapshot.date), 'meta'));
      }
      if (row.posts.length) {
        const list = tag('ul', undefined, 'metric-list');
        for (const post of row.posts) {
          const line = tag('li');
          line.append(tag('span', post.label), tag('strong', number(post.value)));
          list.append(line);
        }
        content.append(list);
      }
      if (row.readings.length) {
        const extra = tag('details', undefined, 'more-metrics disclosure');
        extra.open = opened.has(row.id + '-metrics');
        extra.dataset.account = row.id + '-metrics';
        extra.append(tag('summary', 'Native readings'));
        const list = tag('ul', undefined, 'metric-list');
        for (const reading of row.readings) {
          const item = tag('li');
          const readingLabel = tag('span', reading.scope + ' · ' + reading.metric);
          readingLabel.append(tag('small', time(reading.at)));
          item.append(readingLabel, tag('strong', number(reading.value)));
          list.append(item);
        }
        extra.append(list);
        content.append(extra);
      } else if (row.snapshot?.metrics) {
        content.append(tag('p', [row.snapshot.audience, row.snapshot.metrics].filter(Boolean).join(' · '), 'meta'));
      }
      if (row.url) content.append(externalLink('Open profile ↗', row.url));
      else content.append(tag('p', 'Profile and metrics pending verification', 'meta'));
      detail.append(content);
      panel.append(detail);
    }
    return panel;
  }

  function renderOverview(data) {
    const opened = new Set([...root.querySelectorAll('details[open]')].map(item => item.dataset.account));
    const rows = accountDirectory.map(account => summarize(account, data));
    const views = rows.filter(row => row.unit === 'views' && row.value != null).sort((a,b) => b.value - a.value);
    const impressions = rows.find(row => row.id === 'X');
    const postCount = views.reduce((sum,row) => sum + row.posts.length, 0);
    const totals = tag('div', undefined, 'overview-stats');
    totals.append(
      stat('Sampled post views', views.length ? number(views.reduce((sum,row) => sum + row.value, 0)) : '—', postCount + ' measured posts'),
      stat('X impressions', number(impressions.value), impressions.posts.length ? impressions.posts.length + ' measured posts' : 'No reading saved'),
      stat('Accounts', number(rows.length), rows.filter(row => row.value != null).length + ' with post data')
    );

    const grid = tag('div', undefined, 'panel-grid overview-grid');
    const chart = tag('section', undefined, 'panel views-panel');
    chart.append(tag('h2', 'Views by account'), tag('p', 'Lifetime views on sampled posts', 'meta'));
    if (views.length) chart.append(barChart(views.map(row => ({
      label: row.name, value: row.value, display: number(row.value)
    }))));
    else chart.append(tag('p', 'No post views recorded', 'meta'));
    chart.append(tag('p', 'Counts cover different numbers of posts on each account.', 'chart-note'));
    grid.append(chart, accountPanel(rows, opened));
    root.replaceChildren(totals, grid);
  }

  function renderCampaign(data) {
    const readings = data.readings.filter(row => row.source === 'Content Rewards');
    const latest = metric => readings.find(row => row.metric === metric);
    const overview = latest('Overview views (rounded)');
    const tracked = latest('Tracked views');
    const campaign = overview ?? tracked;
    const totals = tag('div', undefined, 'overview-stats');
    totals.append(
      stat(overview ? 'Last 30 days views' : 'Campaign views', campaign ? (overview ? '≈' : '') + number(campaign.value) : '—'),
      stat('Pending', number(latest('Pending')?.value)),
      stat('Approved', number(latest('Approved')?.value)),
      stat('Earned · last 30 days', dollars(latest('Earned USD')?.value))
    );
    const panel = byId('campaign-current');
    if (!campaign) {
      panel.replaceChildren(tag('p', 'Live campaign counts unavailable. Saved snapshots below.', 'meta'));
      return;
    }
    panel.replaceChildren(totals, tag('p', 'Views checked ' + time(campaign.at) + ' · ' + number(latest('Rejected')?.value) + ' rejected overall', 'meta'));
  }

  function renderPosts(data) {
    const target = byId('release-list');
    const selection = postFilter.value;
    const opened = new Set([...target.querySelectorAll('details[open]')].map(item => item.dataset.url));
    const rows = data.releases.filter(row => !selection || row.source === selection);
    if (!rows.length) {
      target.replaceChildren(tag('p', 'No tracked releases for this selection', 'meta'));
      return;
    }
    const result = document.createDocumentFragment();
    for (const row of rows) {
      const item = tag('article', undefined, 'post-item');
      const line = tag('div', undefined, 'post-line');
      const title = tag('h2');
      title.append(externalLink(row.title, row.url));
      const description = row.campaign ? (row.receipt ? 'Receipt matched' : 'Receipt missing') : 'Organic';
      line.append(title, tag('span', row.visibility + ' · ' + description, 'post-status'));
      item.append(line, tag('p', row.source + ' · ' + time(row.live), 'meta'));
      const measurements = data.checkpoints.filter(point => point.url === row.url);
      if (measurements.length) {
        const detail = tag('details', undefined, 'checkpoints disclosure');
        detail.dataset.url = row.url;
        detail.open = opened.has(row.url);
        detail.append(tag('summary', 'Post checkpoints'));
        for (const point of measurements.sort((a,b) => a.age - b.age)) {
          const list = tag('dl', undefined, 'checkpoint-grid');
          const metrics = typeof point.metrics === 'string' ? JSON.parse(point.metrics) : point.metrics;
          for (const [metric, value] of Object.entries(metrics)) {
            const entry = tag('div');
            entry.append(tag('dt', metric.replaceAll('_',' ')), tag('dd', number(value)));
            list.append(entry);
          }
          detail.append(tag('p', (checkpointLabel[point.age] ?? point.age + ' hours') + ' · ' + time(point.at), 'meta'), list);
        }
        item.append(detail);
      }
      result.append(item);
    }
    target.replaceChildren(result);
  }

  function render(data) {
    currentData = data;
    renderOverview(data);
    renderCampaign(data);
    renderPosts(data);
  }

  async function refresh() {
    if (document.hidden || busy || location.protocol === 'file:') return;
    busy = true;
    try {
      const response = await fetch('tracking.json', {cache:'no-cache'});
      if (!response.ok) throw new Error('Tracking data unavailable');
      const body = await response.text();
      if (body !== lastBody) {
        render(JSON.parse(body));
        lastBody = body;
      }
      const checked = currentData.attempts.map(row => row.at).sort().at(-1);
      status.textContent = checked ? 'Latest source check · ' + time(checked) : 'Saved readings';
    } catch {
      status.textContent = lastBody ? 'Refresh unavailable · showing last loaded readings' : 'Showing saved readings';
    } finally {
      busy = false;
    }
  }

  render(empty);
  if (location.protocol === 'file:') status.textContent = 'Offline · showing saved readings';
  refresh();
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', refresh);
})();
