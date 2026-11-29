'use strict';

const byId = id => document.getElementById(id);
const number = value => value == null ? '—' : value.toLocaleString('en-US');
const dollars = value => value == null ? '—' : new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(value);
const dateFormat = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const shortDate = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', timeZone:'UTC'});
const clock = new Intl.DateTimeFormat('en-PH', {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Manila'});
const asDate = date => new Date(date + 'T00:00:00Z');
const day = date => dateFormat.format(asDate(date));
const time = stamp => clock.format(new Date(stamp));
const campaignLabel = row => row.reconciled ? number(row.views) : '≈' + (row.views / 1000).toFixed(1) + 'K';
const routes = {overview:'Performance', posts:'Posts', campaigns:'Campaigns', research:'Research', workflow:'Workflow'};

function tag(type, text, className) {
  const node = document.createElement(type);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function externalLink(text, url) {
  const link = tag('a', text);
  if (url && new URL(url).protocol === 'https:') link.href = url;
  return link;
}

function stat(label, value, note) {
  const item = tag('div', undefined, 'stat');
  item.append(tag('span', label), tag('strong', value));
  if (note) item.append(tag('small', note));
  return item;
}

// The labels and values remain readable without the decorative bars.
function barChart(rows) {
  const chart = tag('ul', undefined, 'chart');
  chart.setAttribute('role', 'list');
  const max = Math.max(1, ...rows.map(row => row.value));
  for (const row of rows) {
    const item = tag('li');
    const track = tag('span', undefined, 'chart-track');
    const bar = tag('span', undefined, 'chart-bar');
    track.setAttribute('aria-hidden', 'true');
    bar.style.width = row.value / max * 100 + '%';
    track.append(bar);
    item.append(tag('span', row.label, 'chart-label'), track, tag('strong', row.display ?? number(row.value)));
    chart.append(item);
  }
  return chart;
}

const dateSelect = byId('date');
for (const row of [...campaignHistory].reverse()) dateSelect.add(new Option(day(row.date), row.date));

function showSnapshot() {
  const entry = campaignHistory.find(row => row.date === dateSelect.value);
  if (!entry) return;
  byId('kpis').replaceChildren(
    stat('Views', campaignLabel(entry)), stat('Submissions', number(entry.submitted)),
    stat('Approved', number(entry.approved)), stat('Earned', dollars(entry.earned))
  );
  const rows = breakdowns[entry.date];
  byId('bars').replaceChildren(rows
    ? barChart(rows.map(([label, value, clips]) => ({
        label, value, display: number(value) + ' · ' + clips + ' clips'
      })))
    : tag('p', 'No platform breakdown saved', 'meta'));
  byId('campaign-source').textContent = entry.reconciled
    ? 'Sum of displayed submission counts. Five YouTube rows had no count.'
    : 'Content Rewards Analytics, last 30 days. Larger totals may be rounded.';
}

dateSelect.addEventListener('change', showSnapshot);
showSnapshot();
byId('campaign-chart').replaceChildren(barChart(campaignHistory.map(row => ({
  label: shortDate.format(asDate(row.date)), value: row.views, display: campaignLabel(row)
}))));
for (const row of [...campaignHistory].reverse()) {
  const line = tag('tr');
  const title = tag('th', day(row.date));
  title.scope = 'row';
  line.append(title, ...[campaignLabel(row), number(row.submitted), number(row.approved), dollars(row.earned)].map(value => tag('td', value)));
  byId('history').append(line);
}

function route() {
  const hash = location.hash.slice(1);
  const selected = Object.hasOwn(routes, hash) ? hash : 'overview';
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== selected;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = 'SCH2WRECK · ' + routes[selected];
}
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  byId('main').focus();
});
window.addEventListener('hashchange', route);
route();
