/* Fictional demo data — Grace Harbor Community Church (Marlow Bay, CA is a made-up city). */
(function(){
const DAY=864e5;
function startOfDay(d){const x=new Date(d);x.setHours(0,0,0,0);return x}
const TODAY=startOfDay(new Date());
function inDays(n,h,m){const d=new Date(TODAY.getTime()+n*DAY);d.setHours(h||0,m||0,0,0);return d}
function nextDow(dow,min,h,m){let n=min||0;while(new Date(TODAY.getTime()+n*DAY).getDay()!==dow)n++;return inDays(n,h,m)}
function nextMD(mo,da,h,m){let y=TODAY.getFullYear();let d=new Date(y,mo-1,da,h||0,m||0);if(d<TODAY)d=new Date(y+1,mo-1,da,h||0,m||0);return d}
window.GH={TODAY,DAY,inDays,nextDow,startOfDay};

GH.events=[
 {id:'xmas',title:'Christmas Eve Candlelight Service',cat:'worship',date:nextMD(12,24,17,0),time:'5:00 PM & 7:00 PM',loc:'Main Sanctuary',cap:600,reg:412,desc:'Carols, a short story of the first Christmas, and candlelight to close. Come as you are — childcare for ages 0–4 is provided at both services.'},
 {id:'family',title:'Harbor Lights Family Night',cat:'family',date:nextDow(5,2,18,0),time:'6:00 PM',loc:'Fellowship Hall',cap:150,reg:96,desc:'Dinner, crafts, carols and a lantern parade around the courtyard. Great for families with kids of all ages.'},
 {id:'food',title:'Neighborhood Food Drive',cat:'service',date:nextDow(6,3,9,0),time:'9:00 AM – 1:00 PM',loc:'Parking Lot B',cap:80,reg:41,desc:'Collect, sort and hand out groceries to neighbors. Volunteers of every age welcome; no experience needed.'},
 {id:'newcomers',title:'Newcomers Lunch',cat:'connect',date:nextDow(0,1,12,15),time:'12:15 PM',loc:'Garden Room',cap:40,reg:23,desc:'New here? Join the pastors for a free lunch, easy conversation and a quick tour. Kids welcome.'},
 {id:'worship',title:'Worship Night: Come Home',cat:'worship',date:nextDow(4,5,19,0),time:'7:00 PM',loc:'Main Sanctuary',cap:400,reg:188,desc:'An evening of music, scripture and open space to pray. Stay for coffee in the lobby afterwards.'},
 {id:'ya',title:'Young Adults Beach Bonfire',cat:'connect',date:nextDow(6,8,17,30),time:'5:30 PM',loc:'Cove Beach (carpool from church)',cap:60,reg:34,desc:'S\'mores, music, and honest conversation for ages 18–30. Bring a hoodie.'},
 {id:'marriage',title:'Marriage Enrichment Workshop',cat:'family',date:nextDow(6,15,9,30),time:'9:30 AM – 3:00 PM',loc:'Fellowship Hall',cap:50,reg:38,desc:'A practical, encouraging day for couples at any stage. Lunch and childcare included.'},
 {id:'mens',title:'Men\'s Breakfast & Study',cat:'connect',date:nextDow(6,10,8,0),time:'8:00 AM',loc:'Garden Room',cap:45,reg:27,desc:'Hot breakfast, a short talk and small-group discussion. Bring a friend.'},
 {id:'baptism',title:'Baptism Sunday',cat:'worship',date:nextDow(0,16,10,30),time:'10:30 AM',loc:'Main Sanctuary',cap:500,reg:140,desc:'Celebrate with friends and family as they publicly follow Jesus. Interested in being baptized? Let us know on the Plan a Visit page.'},
 {id:'prayerweek',title:'New Year Week of Prayer',cat:'worship',date:nextMD(1,4,6,30),time:'6:30 AM & 7:00 PM',loc:'Harbor Chapel',cap:120,reg:52,desc:'Start the year together: morning and evening prayer gatherings all week, drop in whenever you can.'},
 {id:'youth',title:'Youth Winter Retreat',cat:'youth',date:nextDow(5,28,16,0),time:'Fri 4:00 PM – Sun 1:00 PM',loc:'Pine Ridge Camp (fictional)',cap:70,reg:58,desc:'A weekend of games, worship and small groups for grades 6–12. Permission slip required at registration.'},
 {id:'womens',title:'Women\'s Winter Brunch',cat:'connect',date:nextDow(6,22,10,0),time:'10:00 AM',loc:'Fellowship Hall',cap:110,reg:67,desc:'Brunch, a guest speaker and tables of new friends. Childcare available on request.'}
].sort((a,b)=>a.date-b.date);

GH.series=[
 {id:'anchored',name:'Anchored',blurb:'Hope that holds in rough water — a journey through Hebrews.',hue:195},
 {id:'openhands',name:'Open Hands',blurb:'Generosity as a way of life.',hue:20},
 {id:'comehome',name:'Come Home',blurb:'An Advent series on belonging.',hue:262},
 {id:'psalms',name:'Psalms for the Weary',blurb:'Honest prayers for hard seasons.',hue:150}
];
const sp=['Pastor Elena Marsh','Pastor Marcus Bell','Pastor Sofia Alvarado','Pastor Tomás Rivera'];
GH.sermons=[
 {id:1,title:'Come Home: A Seat at the Table',series:'comehome',speaker:sp[0],passage:'Luke 15:11–24',weeksAgo:0,dur:'38:12',desc:'The father runs. What if God\'s first move toward us is not a lecture but a welcome?',tags:['belonging','advent','grace']},
 {id:2,title:'Come Home: Room in the Inn',series:'comehome',speaker:sp[1],passage:'Luke 2:1–7',weeksAgo:1,dur:'34:40',desc:'Why the Christmas story begins with a family who was turned away — and what it means for how we welcome others.',tags:['hospitality','advent']},
 {id:3,title:'Open Hands: Enough to Share',series:'openhands',speaker:sp[0],passage:'John 6:1–13',weeksAgo:2,dur:'36:05',desc:'Five loaves and two fish: how a small offering becomes more than enough.',tags:['generosity','trust']},
 {id:4,title:'Open Hands: The Joy of Giving',series:'openhands',speaker:sp[2],passage:'2 Corinthians 9:6–8',weeksAgo:3,dur:'31:27',desc:'Generosity is not a budget line, it\'s a posture of the heart that frees us.',tags:['generosity','joy']},
 {id:5,title:'Open Hands: Time, Talent, Treasure',series:'openhands',speaker:sp[1],passage:'Matthew 25:14–30',weeksAgo:4,dur:'39:50',desc:'Practical ways to steward everything we\'ve been given — starting this week.',tags:['stewardship','service']},
 {id:6,title:'Anchored: A Better Hope',series:'anchored',speaker:sp[0],passage:'Hebrews 6:13–20',weeksAgo:6,dur:'41:02',desc:'Hope as an anchor for the soul — firm, secure and reaching beyond the storm.',tags:['hope','faith']},
 {id:7,title:'Anchored: Run With Endurance',series:'anchored',speaker:sp[3],passage:'Hebrews 12:1–3',weeksAgo:7,dur:'35:18',desc:'You are not running alone. Learning to keep going when it is hard.',tags:['endurance','community']},
 {id:8,title:'Anchored: Faith in Motion',series:'anchored',speaker:sp[1],passage:'Hebrews 11:1–6',weeksAgo:8,dur:'37:44',desc:'Faith isn\'t certainty; it is trust that takes the next step.',tags:['faith','trust']},
 {id:9,title:'Anchored: Hold Fast',series:'anchored',speaker:sp[2],passage:'Hebrews 10:19–25',weeksAgo:9,dur:'33:09',desc:'Why showing up for each other matters more than we think.',tags:['community','encouragement']},
 {id:10,title:'Psalms for the Weary: How Long?',series:'psalms',speaker:sp[3],passage:'Psalm 13',weeksAgo:11,dur:'29:56',desc:'Permission to bring your honest questions to God.',tags:['lament','prayer']},
 {id:11,title:'Psalms for the Weary: Still Waters',series:'psalms',speaker:sp[0],passage:'Psalm 23',weeksAgo:12,dur:'32:31',desc:'A familiar psalm, reheard in a restless season.',tags:['rest','peace']},
 {id:12,title:'Psalms for the Weary: Out of the Depths',series:'psalms',speaker:sp[2],passage:'Psalm 130',weeksAgo:13,dur:'30:14',desc:'When we cry from the bottom, God hears and responds with mercy.',tags:['mercy','prayer']}
].map(s=>Object.assign(s,{date:nextDow(0,0)-(0)}));
GH.sermons.forEach(s=>{const d=GH.nextDow(0,-6);d.setTime(d.getTime()-s.weeksAgo*7*DAY);s.date=d});
// fix: most recent past Sunday
GH.sermons.forEach(s=>{let d=new Date(TODAY);d.setDate(d.getDate()-d.getDay());if(d>TODAY)d.setDate(d.getDate()-7);d.setTime(d.getTime()-s.weeksAgo*7*DAY);s.date=d});

GH.staff=[
 {name:'Pastor Elena Marsh',role:'Lead Pastor',hue:195,bio:'Elena has pastored for 18 years and loves long walks on the beach, strong coffee and good questions.'},
 {name:'Pastor Marcus Bell',role:'Teaching & Community Pastor',hue:20,bio:'Marcus leads our small groups and neighborhood partnerships. He is a former high school teacher.'},
 {name:'Pastor Sofia Alvarado',role:'Family & Kids Pastor',hue:330,bio:'Sofia oversees Harbor Kids and family ministries and loves a good craft table.'},
 {name:'Pastor Tomás Rivera',role:'Worship & Español Pastor',hue:150,bio:'Tomás leads worship and our Spanish-language gathering. He plays guitar and cajón.'},
 {name:'Jordan Ellis',role:'Youth Director',hue:262,bio:'Jordan leads Tide Youth (grades 6–12) with energy, humor and an unreasonable love of board games.'},
 {name:'Priya Nair',role:'Operations & Care Coordinator',hue:35,bio:'Priya keeps the office running and is the first friendly face for pastoral care requests.'}
];

GH.groups=[
 {id:'g1',name:'Gospel of John Bible Study',type:'bible',day:'Wednesday',time:'7:00 PM',where:'Harbor Chapel',mode:'in-person',stage:'all',leader:'Pastor Marcus Bell',size:24,joined:17,desc:'Read through John together with discussion, no homework required.'},
 {id:'g2',name:'Early Risers Study',type:'bible',day:'Thursday',time:'6:30 AM',where:'Garden Room',mode:'in-person',stage:'all',leader:'Dan & Rosa Whitfield',size:14,joined:9,desc:'Coffee, a chapter, and out the door in 60 minutes.'},
 {id:'g3',name:'Psalms Online',type:'bible',day:'Tuesday',time:'8:00 PM',where:'Video call',mode:'online',stage:'all',leader:'Ava Chen',size:20,joined:12,desc:'A cozy online study working through the Psalms.'},
 {id:'g4',name:'Young Families Group',type:'community',day:'Friday',time:'6:00 PM',where:'Hosted in homes',mode:'in-person',stage:'families',leader:'Matt & Jules Okafor',size:18,joined:15,desc:'Dinner with other parents; kids play, adults talk. Childcare is built in.'},
 {id:'g5',name:'Young Adults Table',type:'community',day:'Thursday',time:'7:30 PM',where:'Marlow Bay Coffee Room (fictional)',mode:'in-person',stage:'young-adults',leader:'Jordan Ellis',size:25,joined:21,desc:'Ages 18–30. Real questions about faith, work and relationships.'},
 {id:'g6',name:'Grief & Hope Circle',type:'support',day:'Monday',time:'6:30 PM',where:'Garden Room',mode:'in-person',stage:'all',leader:'Priya Nair & Pastor Elena',size:12,joined:8,desc:'A gentle, confidential group for anyone walking through loss.'},
 {id:'g7',name:'Men of the Harbor',type:'community',day:'Saturday',time:'8:00 AM',where:'Garden Room',mode:'in-person',stage:'adults',leader:'Pastor Marcus Bell',size:20,joined:14,desc:'Breakfast, accountability, and practical faith for men.'},
 {id:'g8',name:'Grupo de Estudio Bíblico',type:'bible',day:'Wednesday',time:'7:00 PM',where:'Salón Comunitario',mode:'in-person',stage:'all',leader:'Pastor Tomás Rivera',size:22,joined:16,desc:'Estudio bíblico en español con café y comunidad.'},
 {id:'g9',name:'Seniors\' Coffee & Scripture',type:'community',day:'Tuesday',time:'10:00 AM',where:'Fellowship Hall',mode:'in-person',stage:'seniors',leader:'Ruth & Hal Dunmore',size:30,joined:19,desc:'Relaxed morning fellowship with a short reading and plenty of laughter.'}
];

GH.volunteer=[
 {id:'greet',name:'Welcome Team',icon:'users',desc:'Greet people, hand out bulletins, and help guests find their way.',time:'Sundays · 1–2 hrs'},
 {id:'kids',name:'Harbor Kids',icon:'child',desc:'Lead games, stories and crafts for ages 0–11. Background check and training provided.',time:'Sundays · 1 hr/month+'},
 {id:'worship',name:'Worship & Tech',icon:'music',desc:'Play, sing, run sound, slides or livestream cameras.',time:'Sundays & Thursdays'},
 {id:'care',name:'Care Team',icon:'heart',desc:'Send cards, bring meals and pray with people going through hard times.',time:'Flexible'},
 {id:'outreach',name:'Neighborhood Outreach',icon:'pin',desc:'Food drive, community meals, and local partnerships.',time:'Monthly Saturdays'},
 {id:'hospitality',name:'Café & Hospitality',icon:'gift',desc:'Brew coffee, set up the lobby and make our space feel like home.',time:'Sundays · 1–2 hrs'}
];

GH.funds=['General Fund','Missions & Outreach','Building & Facilities','Benevolence (Helping Neighbors)','Youth & Kids Ministry','Christmas Offering'];

// seeded demo records for the admin dashboard
GH.members=[
 {n:'Alicia Ramirez',e:'a.ramirez@example.com',since:'2019-04-14',status:'Member',grp:'Young Families'},
 {n:'Ben Whitaker',e:'ben.w@example.com',since:'2021-09-05',status:'Member',grp:'Men of the Harbor'},
 {n:'Carla & Dev Patel',e:'patel.family@example.com',since:'2022-01-23',status:'Member',grp:'Gospel of John'},
 {n:'Denise Okoro',e:'denise.o@example.com',since:'2026-10-11',status:'New visitor',grp:'—'},
 {n:'Eli Nakamura',e:'eli.n@example.com',since:'2024-06-02',status:'Member',grp:'Young Adults Table'},
 {n:'Fran & Hal Dunmore',e:'dunmore@example.com',since:'2012-03-18',status:'Member',grp:'Seniors\' Coffee'},
 {n:'Gabriela Soto',e:'gabi.soto@example.com',since:'2026-11-08',status:'Membership class',grp:'Grupo de Estudio'},
 {n:'Henry Liu',e:'henry.liu@example.com',since:'2025-02-16',status:'Member',grp:'Early Risers'},
 {n:'Imani Brooks',e:'imani.b@example.com',since:'2026-11-22',status:'New visitor',grp:'—'},
 {n:'Jacob Stein',e:'jstein@example.com',since:'2023-07-30',status:'Member',grp:'Psalms Online'}
];
GH.giving=[ // last 6 months, demo totals by fund
 {m:'Jul',v:21400},{m:'Aug',v:19800},{m:'Sep',v:23250},{m:'Oct',v:24100},{m:'Nov',v:26800},{m:'Dec',v:18900}
];
GH.fundTotals=[['General Fund',92400],['Missions & Outreach',18200],['Building & Facilities',14650],['Benevolence (Helping Neighbors)',7900],['Youth & Kids Ministry',6100],['Christmas Offering',4950]];
})();
