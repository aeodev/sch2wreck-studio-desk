'use strict';
(() => {
  const root = document.querySelector('#current');
  const status = document.querySelector('#sync-state');
  const clock = new Intl.DateTimeFormat('en-PH', {dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Manila'});
  const time = stamp => clock.format(new Date(stamp))+' PH';
  const tag = (type,text) => {
    const node=document.createElement(type);
    if(text!==undefined) node.textContent=text;
    return node;
  };
  let last='', busy=false;
  function render(data){
    const opened=new Set([...root.querySelectorAll('details[open]')].map(d=>d.dataset.source));
    const panel=document.createDocumentFragment();
    const lookup=(s,m)=>data.readings.find(r=>r.source===s && r.metric===m);
    const accountRows = accounts.map(account => {
      const name = account.name === 'YouTube'
        ? (account.handle === 'SCH2WRECK Gaming' ? 'YouTube Gaming' : 'YouTube main')
        : account.name;
      const posts = new Map(account.posts);
      let checked = day(account.date);
      for (const r of data.readings.filter(row => row.source === name && row.metric === 'Views')) {
        const title = r.scope.replace(/ Short$/, '');
        const release = data.releases.some(post => post.source === name && post.title.toLowerCase() === title.toLowerCase());
        if (!(posts.has(title) || release || title === 'Kazu finish line' || r.scope.endsWith(' Short'))) continue;
        if (r.at.slice(0, 10) < account.date) continue;
        posts.set(title, r.value);
        checked = day(r.at.slice(0, 10));
      }
      return {account, name, posts, checked, views: [...posts.values()].reduce((a,b) => a+b, 0)};
    }).sort((a,b) => b.views-a.views);
    const campaign = lookup('Content Rewards','Tracked views');
    const totals = tag('div'); totals.className = 'view-totals';
    function tile(label, value, note) {
      const item = tag('div');
      item.append(tag('h2',label),tag('strong',value),tag('p',note));
      totals.append(item);
    }
    const count = accountRows.reduce((total,row) => total+row.posts.size, 0);
    tile('Views on tracked posts',number(accountRows.reduce((total,row) => total+row.views,0)),
      'Across '+count+' sampled posts on 6 accounts. Lifetime views on these posts.');
    tile('Campaign views',number(campaign?.value),
      'Views counted by Content Rewards. Some also appear in the tracked posts total.');
    panel.append(totals,tag('h2','Views by account'));
    for (const row of accountRows) {
      const d = tag('details'); d.dataset.source = 'views-'+row.name; d.open = opened.has(d.dataset.source);
      const summary = tag('summary'); summary.className = 'views-row';
      const icon = tag('img'); icon.src = 'assets/'+row.account.name.toLowerCase()+'.png'; icon.alt = ''; icon.width=22; icon.height=22;
      summary.append(icon,tag('b',row.name),tag('span',row.posts.size+' tracked '+(row.posts.size===1?'post':'posts')),tag('strong',number(row.views)));
      const list = tag('ul'); list.className='detail';
      for (const [title,value] of row.posts) {
        const li=tag('li'); li.append(tag('span',title),tag('b',number(value))); list.append(li);
      }
      d.append(summary,tag('small','Latest sample · '+row.checked),list); panel.append(d);
    }
    const cr=tag('article'); cr.append(tag('h2','Content Rewards'));
    const parts=data.readings.filter(r=>r.source==='Content Rewards' && /^(TikTok|Instagram|YouTube|Facebook|X) views$/.test(r.metric));
    cr.append(tag('p',parts.map(r=>r.metric.replace(' views','')+' '+number(r.value)).join(' · ')));
    cr.append(tag('p', ['Pending','Approved','Rejected'].map(m=>number(lookup('Content Rewards',m)?.value)+' '+m.toLowerCase()).join(' · ')));
    if(campaign) cr.append(tag('small','Campaign views checked '+time(campaign.at)));
    panel.append(cr);
    const extra=tag('details'); extra.dataset.source='all'; extra.open=opened.has('all');
    extra.append(tag('summary','More account metrics and check times'));
    for(const a of data.attempts){
      const d=tag('details');d.dataset.source=a.source;d.open=opened.has(a.source);
      const summary=tag('summary');summary.className='source-summary';
      const lag=Date.now()-Date.parse(a.at)>7*3600000?' · overdue':'';
      summary.append(tag('b',a.source),tag('span',time(a.at)),tag('strong',a.state+lag));d.append(summary);
      const ul=tag('ul');ul.className='detail';
      for(const r of data.readings.filter(r=>r.source===a.source)){
        const li=tag('li');
        const delta=r.previous==null?'': ' · Δ '+(r.value-r.previous).toLocaleString('en',{signDisplay:'always'});
        li.append(tag('span',r.metric+' · '+r.scope),tag('b',r.value.toLocaleString()+delta),tag('small',time(r.at)));ul.append(li);
      }
      d.append(ul);extra.append(d);
    }
    panel.append(extra);
    const releases=tag('article');releases.append(tag('h2','Tracked releases'));
    for(const r of data.releases){
      const p=tag('p'),link=tag('a',r.title);
      if(/^https:\/\//.test(r.url)) link.href=r.url;
      p.append(link,document.createTextNode(' · '+r.source+' · '+r.visibility+' · '+time(r.live)+' · '+(r.campaign?(r.receipt?'Receipt matched':'Receipt missing'):'Organic')));
      releases.append(p);
      for(const ch of data.checkpoints.filter(v=>v.url===r.url)){
        const line=tag('p');line.textContent=ch.age+'h checkpoint · observed '+time(ch.at)+' · '+Object.entries(JSON.parse(ch.metrics)).map(([k,v])=>k+' '+v).join(' · ');releases.append(line);
      }
    }
    panel.append(releases);root.replaceChildren(panel);
  }
  async function refresh(){
    if(document.hidden||busy||location.protocol==='file:')return;
    busy=true;
    try{
      const res=await fetch('tracking.json',{cache:'no-cache',priority:last?'low':'auto'});
      if(!res.ok)throw Error();
      const body=await res.text();
      const data=JSON.parse(body);
      if(body!==last || data.attempts.some(a=>Date.now()-Date.parse(a.at)>7*3600000)){render(data);last=body;}
      status.textContent='Accounts checked every six hours';
    }catch{status.textContent='Refresh unavailable · showing the last loaded readings or saved snapshots below.';}
    finally{busy=false;}
  }
  if(location.protocol==='file:'){status.textContent='Offline copy · open saved performance snapshots below.';document.querySelector('#archive').open=true;}
  refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);
})();
