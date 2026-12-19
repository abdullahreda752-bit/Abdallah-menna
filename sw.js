const V='am-v7',SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'],LIB='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const pending=new Set(),isSong=u=>/\.mp3$/i.test(new URL(u).pathname);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(SHELL);try{await c.put(LIB,await fetch(LIB,{mode:'no-cors'}))}catch(x){}}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
/* الأغاني: بتتحمّل مرة واحدة في الخلفية وبعدها بتشتغل أوفلاين (مع دعم Range عشان التقديم والتأخير) */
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
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(isSong(e.request.url)){e.respondWith(song(e));return}e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n&&(n.ok||n.type==='opaque'))caches.open(V).then(c=>c.put(e.request,n.clone())).catch(()=>{});return n}).catch(()=>caches.match('index.html'))))});
