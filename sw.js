const CACHE='ripple-v2-pressure-chains';
const SCOPE=self.registration.scope;
const INDEX=new URL('index.html',SCOPE).href;
const ROOT=new URL('',SCOPE).href;
const ASSETS=['','index.html','app.js','style.css','manifest.webmanifest','icon-192.png','icon-512.png'].map(p=>new URL(p,SCOPE).href);

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(const url of ASSETS){
      try{
        const response=await fetch(url,{cache:'reload'});
        if(response&&response.ok)await cache.put(url,response.clone());
      }catch(_){}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url);
  if(u.origin!==self.location.origin)return;

  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(event.request);
        if(response&&response.ok){
          await cache.put(INDEX,response.clone());
          return response;
        }
      }catch(_){}
      return (await cache.match(INDEX)) || (await cache.match(ROOT)) ||
        new Response('<h1>Ripple offline install incomplete</h1>',{headers:{'Content-Type':'text/html'}});
    })());
    return;
  }

  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(event.request,{ignoreSearch:true});
    if(hit)return hit;
    try{
      const response=await fetch(event.request);
      if(response&&response.ok)await cache.put(event.request,response.clone());
      return response;
    }catch(_){
      return new Response('',{status:504});
    }
  })());
});

self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting()});
