'use strict';
const byId = id => document.getElementById(id);
const number = value => value == null ? '—' : value.toLocaleString('en-US');
const day = date => new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
const sum = account => account.posts.reduce((total,post) => total + post[1],0);
const nativeTotal = accounts.reduce((total,account) => total + sum(account),0);
const dateSelect = byId('date');
for (const entry of [...campaignHistory].reverse()) dateSelect.add(new Option(day(entry.date),entry.date));
function platformIcon(name) {
  return '<img class="platform-icon" width="24" height="24" alt="" src="assets/'+name.toLowerCase()+'.png">';
}
function showSnapshot() {
  const entry = campaignHistory.find(row => row.date === dateSelect.value);
  const metrics = [
    ['Campaign views',number(entry.views),'Rounded · '+day(entry.date)],
    ['Native views observed',number(nativeTotal),'Latest post sample · '+day(accounts.map(a=>a.date).sort().at(-1))],
    ['Campaign earnings','$'+entry.earned.toFixed(2),'Verified by Content Rewards']
  ];
  byId('kpis').innerHTML=metrics.map(([label,value,note])=>'<div class="card"><span>'+label+'</span><strong>'+value+'</strong><p>'+note+'</p></div>').join('');
  const rows=breakdowns[entry.date];
  byId('bars').innerHTML=rows ? rows.map(([name,views,clips])=>'<div class="bar"><div><b>'+platformIcon(name)+name+'</b><span>'+clips+' clips · '+number(views)+'</span></div><progress aria-label="'+name+' campaign views" value="'+views+'" max="'+entry.views+'"></progress></div>').join('') : '<p>No platform breakdown saved for this date.</p>';
  byId('status').innerHTML=['submitted','pending','approved','rejected'].map(key=>'<div><dt>'+key+'</dt><dd>'+number(entry[key])+'</dd></div>').join('');
}
dateSelect.addEventListener('change',showSnapshot);
showSnapshot();
byId('history').innerHTML=[...campaignHistory].reverse().map(r=>'<tr><th scope="row">'+day(r.date)+'</th><td>'+number(r.views)+'</td><td>'+r.submitted+'</td><td>'+r.approved+'</td><td>$'+r.earned.toFixed(2)+'</td></tr>').join('');
for(const account of accounts){
  const detail=document.createElement('details');
  const posts=account.posts.map(([title,views])=>'<li>'+title+' <b>'+number(views)+'</b></li>').join('');
  detail.innerHTML='<summary>'+platformIcon(account.name)+'<b>'+account.name+'</b><span>'+account.handle+'</span><strong>'+(posts ? number(sum(account))+' views' : '—')+'</strong></summary><div class="detail"><small>'+day(account.date)+(account.audience?' · '+account.audience:'')+'</small><ul>'+posts+'</ul><p>'+account.metrics+'</p><a href="'+account.source+'">Open platform ↗</a></div>';
  byId('accounts').append(detail);
}
function route(){
  const selected=['overview','research','workflow'].includes(location.hash.slice(1))?location.hash.slice(1):'overview';
  for(const section of document.querySelectorAll('main > section')) section.hidden=section.id!==selected;
  for(const link of document.querySelectorAll('nav a')){
    if(link.hash==='#'+selected) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  document.title='SCH2WRECK · '+selected[0].toUpperCase()+selected.slice(1);
}
window.addEventListener('hashchange',route);
route();
