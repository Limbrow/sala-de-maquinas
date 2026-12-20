// Sirve las tipografías de la página (Familjen Grotesk y JetBrains Mono, licencia OFL)
// desde fuentes/, para que la app se vea igual sin internet.
// Intercepta solo fonts.googleapis.com y fonts.gstatic.com; el resto de https sale a la red.
const { protocol, net } = require('electron');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'fuentes');

function responde(archivo, tipo) {
  try {
    return new Response(fs.readFileSync(archivo), { headers: { 'content-type': tipo, 'access-control-allow-origin': '*' } });
  } catch {
    return null;
  }
}

module.exports = function sirveFuentes() {
  protocol.handle('https', req => {
    const u = new URL(req.url);
    let r = null;
    if (u.hostname === 'fonts.googleapis.com' && u.pathname === '/css2') {
      r = responde(path.join(dir, 'fuentes.css'), 'text/css; charset=utf-8');
    } else if (u.hostname === 'fonts.gstatic.com') {
      const f = path.normalize(path.join(dir, u.pathname));
      if (f.startsWith(dir + path.sep)) r = responde(f, 'font/woff2');
    }
    return r || net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
};
