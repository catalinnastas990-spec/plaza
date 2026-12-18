const CACHE='autoplaza-shell-v32';
const SHELL=['/','/manifest.webmanifest'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).catch(()=>{}));
  self.skipWaiting();
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('autoplaza-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin || url.pathname.startsWith('/api/') || request.method!=='GET')return;

  // În aplicația instalată, paginile și fișierele de cod se iau mereu din rețea.
  // Cache-ul este doar rezervă dacă telefonul nu are conexiune.
  const isAppFile=request.mode==='navigate' || /\.(?:js|css|webmanifest)$/.test(url.pathname);
  if(isAppFile){
    event.respondWith(fetch(new Request(request,{cache:'no-store'})).then(response=>{
      if(response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
      return response;
    }).catch(()=>caches.match(request).then(hit=>hit||caches.match('/'))));
    return;
  }

  event.respondWith(fetch(request).then(response=>{
    if(response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
    return response;
  }).catch(()=>caches.match(request)));
});
