const V='am-v8',SHELL=['./','index.html'],LIB='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',PEER=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
const pending=new Set(),isSong=u=>/\.mp3$/i.test(new URL(u).pathname);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{for(const u of SHELL){try{await c.add(u)}catch(x){}}for(const u of [LIB,...PEER]){try{await c.put(u,await fetch(u,{mode:'no-cors'}))}catch(x){}}}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
/* الأغاني: بتتحمّل مرة واحدة في الخلفية وبعدها بتشتغل أوفلاين (مع دعم Range للتقديم والتأخير) */
async function song(e){
 const q=e.request,c=await caches.open(V),u=new URL(q.url);u.search='';const key=u.href,hit=await c.match(key);
 if(!hit){
  if(!pending.has(key)){pending.add(key);e.waitUntil(fetch(key).then(r=>r.status===200?c.put(key,r):0).catch(()=>{}).then(()=>pending.delete(key)))}
  return fetch(q).catch(()=>new Response('',{status:504}));
 }
 const rg=q.headers.get('range');if(!rg)return hit;
 const b=await hit.blob(),size=b.size,m=/bytes=(\d*)-(\d*)/.exec(rg);if(!m)return hit;
 let s,en;if(m[1]===''){s=Math.max(0,size-(+m[2]));en=size-1}else{s=+m[1];en=m[2]===''?size-1:Math.min(+m[2],size-1)}
 if(s>en||s>=size)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+size}});
 return new Response(b.slice(s,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+s+'-'+en+'/'+size,'Content-Length':String(en-s+1),'Accept-Ranges':'bytes'}});
}
/* أي طلب لسيرفر خارجي (غير المكتبات) بيعدّي على طول من غير كاش، عشان الأونلاين */
self.addEventListener('fetch',e=>{
 const q=e.request;if(q.method!=='GET')return;
 const u=new URL(q.url),same=u.origin===location.origin,lib=q.url===LIB||PEER.includes(q.url);
 if(!same&&!lib)return;
 if(same&&isSong(q.url)){e.respondWith(song(e));return}
 if(same&&(q.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname))){e.respondWith(fetch(q).then(n=>{if(n&&n.ok)caches.open(V).then(c=>c.put('index.html',n.clone())).catch(()=>{});return n}).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(q,{ignoreSearch:same}).then(r=>r||fetch(q).then(n=>{if(n&&(n.ok||n.type==='opaque'))caches.open(V).then(c=>c.put(q,n.clone())).catch(()=>{});return n}).catch(()=>caches.match('index.html'))))});

/* رسائل عبدالله: إشعارات حتى لو التطبيق مقفول (بتشتغل على كروم أندرويد لما التطبيق يتثبّت، والنظام هو اللي بيحدد التوقيت) */
const LOVE=['عبدالله بيحبك أوي يا منه 💙','عبدالله ملوش غيرك في الدنيا دي 🤍','عبدالله كل يوم بيدعيلك ربنا يسعدك ويحفظك 🤲','عبدالله بيفكر فيكي دلوقتي وبيبتسم 😊','إنتي أحلى حاجة حصلت في حياة عبدالله 🌹','عبدالله بيدعي ربنا يجمعكم على الخير دايمًا 🤲','في حد في الدنيا بيحبك بجد، واسمه عبدالله 🤍','ربنا يخليكي لعبدالله ويخليه ليكي 🤲'];
const show=t=>self.registration.showNotification('عبدالله 💙',{body:t,tag:'am-love',renotify:true,dir:'rtl',lang:'ar'});
self.addEventListener('periodicsync',e=>{if(e.tag==='am-love')e.waitUntil(show(LOVE[Math.random()*LOVE.length|0]))});
self.addEventListener('push',e=>{let t='';try{t=e.data?e.data.text():''}catch(x){}e.waitUntil(show(t||LOVE[Math.random()*LOVE.length|0]))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
