/* Decide que se abre:
   - Ordenador:                     visor 3D girando y QR.
   - Movil, QR de delante (/pablo/):       camara directa, con la figura sobre la tarjeta.
   - Movil, QR de detras (/pablo/?ver):    visor 3D con el boton "Ver en tu espacio". */
(() => {
  const V = 'v=5', AR_ESCALA = 1.6; // tamano extra en "Ver en tu espacio": el visor coloca la figura a 1 m y sin esto se ve pequena
  const MODELO = 'modelo.glb?c=' + Math.floor(Date.now() / 3e5); // cambia cada 5 minutos: el navegador nunca ensena una figura antigua
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const carpeta = decodeURIComponent(location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop() || '');
  const nombre = (window.PERSONAS || {})[carpeta] || carpeta;
  const parametros = new URLSearchParams(location.search), ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const pagina = location.origin + location.pathname.replace(/index\.html$/, '');
  document.title = nombre + ' en 3D';

  const crear = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const cargar = (src, modulo) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; if (modulo) s.type = 'module'; s.onload = ok; s.onerror = mal; document.head.append(s); });

  function abrirVisor(mensaje) {
    document.body.replaceChildren(); document.body.className = 'visor';
    cargar('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js', true);
    const visor = crear(`<model-viewer src="${MODELO}" ar ar-modes="webxr scene-viewer" camera-controls auto-rotate auto-rotate-delay="0"
      interaction-prompt="none" shadow-intensity="1" scale="${AR_ESCALA} ${AR_ESCALA} ${AR_ESCALA}" camera-orbit="0deg 82deg 105%"><span slot="ar-button"></span></model-viewer>`);
    visor.setAttribute('alt', 'Figura 3D de ' + nombre);
    const pie = crear('<div class="pie"><div class="aviso"></div></div>'), aviso = pie.firstChild;
    const avisar = (t) => { aviso.textContent = t || ''; };
    avisar(mensaje); document.body.append(visor, pie);
    visor.addEventListener('error', () => avisar('No se ha podido cargar la figura. Recarga la página.'));

    if (android) {
      const boton = crear('<button class="boton" type="button">Ver en tu espacio</button>'); pie.append(boton);
      boton.onclick = async () => {
        if (!visor.loaded) return avisar('Cargando la figura, vuelve a tocar en un momento.');
        if (!visor.canActivateAR) return avisar('Este navegador no puede abrir la realidad aumentada. Abre el enlace en Chrome.');
        // De frente siempre, aunque la hayan girado con el dedo
        visor.autoRotate = false; visor.resetTurntableRotation(0); visor.cameraOrbit = '0deg 82deg 105%'; await visor.updateComplete; visor.jumpCameraToGoal();
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        avisar('Abriendo la cámara…'); visor.activateAR();
      };
      visor.addEventListener('ar-status', (e) => {
        const s = e.detail.status;
        if (s === 'not-presenting' || s === 'failed') visor.autoRotate = true;
        avisar(s === 'failed' ? 'No se ha podido abrir la cámara. Actualiza Chrome y "Servicios de Google Play para RA" y permite el acceso a la cámara.'
          : s === 'session-started' ? 'Mueve el móvil despacio apuntando a la mesa.' : '');
      });
    } else if (ios) {
      // Safari exige un enlace rel="ar" cuyo unico hijo sea una imagen
      const svg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='280' height='56'%3E%3Crect width='280' height='56' rx='12' fill='%230069FF'/%3E%3Ctext x='140' y='35' text-anchor='middle' font-family='-apple-system,sans-serif' font-size='18' font-weight='700' fill='white'%3EVer en tu espacio%3C/text%3E%3C/svg%3E";
      if (document.createElement('a').relList.supports('ar')) pie.append(crear(`<a class="ios" rel="ar" href="modelo.usdz"><img alt="Ver en tu espacio" src="${svg}"></a>`));
      else avisar('Abre este enlace en Safari para verlo en tu espacio.');
    } else {
      cargar('https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js').then(() => {
        const q = qrcode(0, 'M'); q.addData(pagina); q.make();
        document.body.append(crear(`<div class="qr">${q.createSvgTag({ scalable: true, margin: 0 })}Escanéalo con el móvil<a href="../imprimir.html">Imprimir tarjetas</a></div>`));
      });
    }
  }

  const directo = ((android || ios) && !parametros.has('ver')) || parametros.has('camara');
  if (!directo) return abrirVisor();
  import(base + 'camara.js?' + V)
    .then((m) => m.abrirCamara({ modelo: MODELO, nombre, pagina }))
    .catch((e) => {
      console.warn(e);
      abrirVisor(e && e.name === 'NotAllowedError' ? 'Para verlo sobre la mesa, permite el uso de la cámara y vuelve a escanear el código.' : 'No se ha podido usar la cámara. Aquí tienes la figura en 3D.');
    });
})();
