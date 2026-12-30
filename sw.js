// Guarda la app para que abra sin internet. Tus datos viven solo en este navegador.
const V='flujograma-v19';
const FILES=['./','./index.html','./manifest.webmanifest','./guardar.js','./mantenimiento.js','./actualizacion.js','./luilab-firma.js','./mant-config.js','./pdf.js','./importar.js','./conf.js','./app.js','./reg.js','./luilab-base.js','./luilab-base.css','./fonts/roboto-latin.woff2','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
// Solo borra cachés propios viejos (no toca los de otras apps del mismo sitio).
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('flujograma-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.open(V).then(c=>c.match(r,{ignoreSearch:true}).then(hit=>{const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);return hit||net})))});
// Aviso de actualización: permite activar de inmediato una versión nueva que esté esperando.
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
