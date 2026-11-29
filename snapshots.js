// Add a dated observation here, then reload the local dashboard.
// Native rows describe distinct posts. Each account's latest sample replaces the previous sample.
const campaignHistory = [
  {date:'2026-11-27',views:3700,submitted:19,approved:0,earned:0},
  {date:'2026-11-28',views:4100,submitted:23,approved:0,pending:23,rejected:0,earned:0},
  {date:'2026-11-29',views:4204,reconciled:true,submitted:24,approved:0,pending:24,rejected:0,earned:0}
];
const breakdowns = {
  '2026-11-27':[['TikTok',2300,8],['Instagram',1400,3],['YouTube',8,8]],
  '2026-11-29':[['TikTok',2561,9],['Instagram',1600,3],['YouTube',43,12]]
};
const accounts = [
  {name:'TikTok',handle:'@sch2wreck',date:'2026-11-29',color:'#398178',audience:'395 followers',posts:[['Boeshi checks chat',238],['Where’s Frankie?',183],['Editing feedback',85],['Foltyn meets Wilson',382],['Boeshi shortcut',440],['Boeshi at the fence',439],['Camera switch',447]],metrics:'Boeshi checks chat · 1 like, 0 comments',source:'https://www.tiktok.com/tiktokstudio/content'},
  {name:'Instagram',handle:'@sch2wreck',date:'2026-11-29',color:'#b55777',posts:[['Boeshi at the fence',1444]],metrics:'Fence Reel · 988 reached, 0 shares, saves or follows',source:'https://business.facebook.com/latest/insights'},
  {name:'YouTube',handle:'SCH2WRECK Gaming',date:'2026-11-29',color:'#b64b39',posts:[['Foltyn jet',1425],['CaseOh grass',593],['Foltyn chase',16],['Foltyn fence',7]],metrics:'Jet · 2 comments. Grass, chase and fence · 0 comments',source:'https://www.youtube.com/@sch2wreckgaming/shorts'},
  {name:'YouTube',handle:'SCH2WRECK',date:'2026-11-29',color:'#b64b39',headline:'11 channel views · 28 days',posts:[['Three-step editing guide',0],['Boeshi shortcut',1],['Boeshi fence',2],['Camera switch',0],['Cartier asks chat',1]],audience:'102 subscribers',metrics:'Studio · Oct 31 to Nov 27 · 11 channel views across all content, 0 net subscribers. Realtime · 1 view in 48 hours. The five recent uploads above have 4 observed views.',source:'https://www.youtube.com/@sch2wreck/shorts'},
  {name:'Facebook',handle:'Sch2wreck',date:'2026-11-29',color:'#486ca5',posts:[['Kazu run',139],['CaseOh link',0]],metrics:'Kazu · 113 viewers, 4s average watch, 0 shares',source:'https://www.facebook.com/reel/1133739506177251/'},
  {name:'X',handle:'@sch2wreck',date:'2026-11-29',color:'#555b64',headline:'36 impressions · 2 posts',posts:[['Kazu run (video views)',13]],metrics:'Kazu · 32 impressions, 3 engagements, 13 video views and 9 unique video viewers. CaseOh link · 4 impressions and 0 engagements.',source:'https://x.com/sch2wreck/status/2126544832311300551'}
];

const accountDirectory = [
  {id:'TikTok', name:'TikTok', handle:'@sch2wreck', url:'https://www.tiktok.com/@sch2wreck', snapshot:accounts[0]},
  {id:'Instagram', name:'Instagram', handle:'@sch2wreck', url:'https://www.instagram.com/sch2wreck/', snapshot:accounts[1]},
  {id:'Facebook', name:'Facebook', handle:'Sch2wreck', url:'https://www.facebook.com/1522108234312690', snapshot:accounts[4]},
  {id:'YouTube main', name:'YouTube Main', handle:'@sch2wreck', url:'https://www.youtube.com/@sch2wreck', snapshot:accounts[3]},
  {id:'YouTube Gaming', name:'YouTube Gaming', handle:'@sch2wreckgaming', url:'https://www.youtube.com/@sch2wreckgaming', snapshot:accounts[2]},
  {id:'X', name:'X', handle:'@sch2wreck', url:'https://x.com/sch2wreck', unit:'impressions'},
  {id:'Pewterschmith', name:'Pewterschmith'}
];
