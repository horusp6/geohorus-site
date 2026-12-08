// Monitor de Regeneração · botões para o uso no campo: "onde estou" (GPS do aparelho) e, no celular, mostrar/esconder as ferramentas de desenho
(function iniciarCelular() {
  const mapa = window.regeneracao && window.regeneracao.mapa; if (!mapa) { setTimeout(iniciarCelular, 300); return; }
  const icGPS = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 3h-2.06A7 7 0 0 0 13 5.06V3h-2v2.06A7 7 0 0 0 5.06 11H3v2h2.06A7 7 0 0 0 11 18.94V21h2v-2.06A7 7 0 0 0 18.94 13H21v-2Zm-9 6a5 5 0 1 1 0-10 5 5 0 0 1 0 10Z"/></svg>';
  const icLapis = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25Zm17.7-10.2a1 1 0 0 0 0-1.42l-2.33-2.33a1 1 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>';
  let vigia = null, ponto = null, raio = null, centrou = false;
  const aviso = t => { let el = document.getElementById('cel-aviso'); if (!el) { el = document.createElement('div'); el.id = 'cel-aviso'; el.className = 'ft-aviso'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 5000); };
  function parar(b) { if (vigia !== null) navigator.geolocation.clearWatch(vigia); vigia = null; [ponto, raio].forEach(l => l && mapa.removeLayer(l)); ponto = raio = null; b.setAttribute('aria-pressed', 'false'); }
  function onde(b) {
    if (vigia !== null) { parar(b); return; }
    if (!navigator.geolocation) { aviso('Este aparelho não informa a localização.'); return; }
    b.setAttribute('aria-pressed', 'true'); centrou = false; aviso('Procurando o sinal do GPS…');
    vigia = navigator.geolocation.watchPosition(p => {
      const ll = [p.coords.latitude, p.coords.longitude], acc = p.coords.accuracy;
      if (!centrou) { const ir = () => mapa.setView(ll, Math.max(mapa.getZoom(), 16), { animate: false }); if (mapa._animatingZoom) mapa.once('zoomend', ir); else ir(); }
      if (!ponto) { ponto = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="voce"></div>', iconSize: [16, 16] }), interactive: false, keyboard: false, pmIgnore: true }).addTo(mapa); raio = L.circle(ll, { radius: acc, color: '#1a73e8', weight: 1, fillOpacity: .1, interactive: false, pmIgnore: true }).addTo(mapa); }
      else { ponto.setLatLng(ll); raio.setLatLng(ll).setRadius(acc); }
      if (!centrou) { centrou = true; aviso(`Você está aqui (precisão de ${Math.round(acc)} m).`); if (window.painelCelular && innerWidth < 900) painelCelular('min'); }
    }, e => { aviso(e.code === 1 ? 'Sem permissão para usar a localização. Libere nas configurações do navegador.' : 'Não consegui o sinal do GPS agora. Tente ao ar livre.'); parar(b); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  }
  const botao = (id, titulo, ic, fn, cls = '') => L.Control.extend({ options: { position: 'topright' }, onAdd() {
    const b = L.DomUtil.create('button', 'cel-bt ' + cls); b.id = id; b.type = 'button'; b.title = titulo; b.setAttribute('aria-label', titulo); b.setAttribute('aria-pressed', 'false'); b.innerHTML = ic;
    L.DomEvent.disableClickPropagation(b); b.onclick = () => fn(b); return b; } });
  mapa.addControl(new (botao('cel-gps', 'Onde estou (GPS do aparelho)', icGPS, onde))());
  mapa.addControl(new (botao('cel-des', 'Ferramentas de desenho', icLapis, b => { const on = document.body.classList.toggle('desenhando'); b.setAttribute('aria-pressed', String(on)); }, 'cel-so'))());
})();
