/* Imago — service worker minimal.
   But : pouvoir OUVRIR la page Imago sans réseau (redémarrage du smartphone en mode avion).
   Principe : « réseau d'abord » — en ligne, c'est toujours la dernière version de la page qui est servie (et gardée en copie) ;
   hors ligne, la copie est servie. Les appels vers Google / Drive / cartes (autres domaines) ne sont JAMAIS interceptés.
   À déposer dans le MÊME dossier que Imago.html (même site, en https). */
const CACHE = "imago-page-v1";
self.addEventListener("install", ()=> self.skipWaiting());
self.addEventListener("activate", e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k !== CACHE && k.startsWith("imago-page-")) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return; // Google, Drive, cartes… : jamais interceptés
  const isPage = req.mode === "navigate";
  if(!isPage && !/\.(html?|js|css|png|jpe?g|gif|svg|ico|webp|woff2?|json|webmanifest)$/i.test(url.pathname)) return;
  const key = new Request(url.origin + url.pathname); // sans paramètres ni #ancre
  e.respondWith((async()=>{
    const cache = await caches.open(CACHE);
    try{
      const r = await fetch(req);
      if(r && r.ok && r.type === "basic") cache.put(key, r.clone()).catch(()=>{});
      return r;
    }catch(err){
      let hit = await cache.match(key);
      if(!hit && isPage){ // adresse « / » ou autre : n'importe quelle page HTML déjà gardée
        const ks = await cache.keys();
        const k = ks.find(x=> /\.html?$/i.test(new URL(x.url).pathname));
        if(k) hit = await cache.match(k);
      }
      return hit || Response.error();
    }
  })());
});
