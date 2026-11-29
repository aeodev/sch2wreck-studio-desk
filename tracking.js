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
    const cards=tag('div');cards.className='scoreboard';
    const numbers=tag('div');numbers.className='cards';
    for(const [label,metric] of [['Campaign views','Tracked views'],['Pending submissions','Pending'],['Approved submissions','Approved']]){
      const row=lookup('Content Rewards',metric);
      const tile=tag('div');tile.className='card';
      tile.append(tag('span',label),tag('strong',row?.value.toLocaleString()??'Unavailable'),tag('p',row?time(row.at):'Awaiting reading'));
      numbers.append(tile);
    }
    const banner=tag('img');banner.className='billboard';banner.src='assets/roadside.jpg';banner.alt='The internet, off-script.';
    cards.append(numbers,banner);panel.append(cards);
    panel.append(tag('h2','Account readings'),tag('p','Each metric shows its source window and last check. Changes compare the same metric and scope.'));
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
      d.append(ul);panel.append(d);
    }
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
      status.textContent='Browser-assisted checks every six hours · dashboard checked '+time(Date.now());
    }catch{status.textContent='Refresh unavailable · showing the last loaded readings or saved snapshots below.';}
    finally{busy=false;}
  }
  if(location.protocol==='file:'){status.textContent='Offline copy · open saved performance snapshots below.';document.querySelector('#archive').open=true;}
  refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);
})();
