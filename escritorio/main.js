const { app, BrowserWindow, session, protocol, net, ipcMain, dialog, shell, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { pathToFileURL } = require('url');

// El audio arranca sin esperar a un clic y no se ralentiza si la ventana queda detrás.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=4096');
// Una sola instancia: abrir la app otra vez trae al frente la ventana que ya hay.
const unica = app.requestSingleInstanceLock();
if (!unica) app.quit();
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });

const PERMISOS = ['midi', 'midiSysex', 'speaker-selection', 'media'];
const AUDIO = /\.(mp3|flac|wav|aiff?|m4a|aac|ogg|opus)$/i;

// Las canciones se sirven por musica://c/<ruta relativa>, solo desde la carpeta elegida.
protocol.registerSchemesAsPrivileged([
  { scheme: 'musica', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const ajustesRuta = () => path.join(app.getPath('userData'), 'carpeta.json');
let carpeta = null;

async function carpetaInicial() {
  try { const j = JSON.parse(await fs.readFile(ajustesRuta(), 'utf8')); if (j.carpeta) return j.carpeta; } catch {}
  for (const c of [path.join(app.getPath('home'), 'Desktop', 'Limbrow', 'Axe is'), app.getPath('music')]) {
    try { if ((await fs.stat(c)).isDirectory()) return c; } catch {}
  }
  return null;
}

async function recorrer(base, rel = '', out = []) {
  let entradas = [];
  try { entradas = await fs.readdir(path.join(base, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of entradas) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) await recorrer(base, r, out);
    else if (AUDIO.test(e.name)) out.push(r);
    if (out.length >= 5000) break;
  }
  return out;
}

function crear() {
  const s = session.defaultSession;
  s.setPermissionRequestHandler((_wc, permiso, cb) => cb(PERMISOS.includes(permiso)));
  s.setPermissionCheckHandler((_wc, permiso) => PERMISOS.includes(permiso));

  protocol.handle('musica', (req) => {
    if (!carpeta) return new Response('Sin carpeta', { status: 404 });
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const full = path.resolve(carpeta, rel);
    if (!full.startsWith(path.resolve(carpeta) + path.sep) || !AUDIO.test(full)) return new Response('No', { status: 403 });
    // La página se abre desde file://, así que fetch() necesita permiso de CORS para leer la respuesta.
    return net.fetch(pathToFileURL(full).toString()).then((r) => {
      const h = new Headers(r.headers);
      h.set('access-control-allow-origin', '*');
      return new Response(r.body, { status: r.status, headers: h });
    }).catch(() => new Response('No encontrado', { status: 404 }));
  });

  ipcMain.handle('canciones', async () => carpeta ? { carpeta, nombre: path.basename(carpeta), archivos: await recorrer(carpeta) } : { carpeta: null, archivos: [] });
  ipcMain.handle('elegirCarpeta', async (e) => {
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { title: 'Carpeta de canciones', properties: ['openDirectory'], defaultPath: carpeta || undefined });
    if (r.canceled || !r.filePaths[0]) return null;
    carpeta = r.filePaths[0];
    await fs.writeFile(ajustesRuta(), JSON.stringify({ carpeta }));
    return { carpeta, nombre: path.basename(carpeta), archivos: await recorrer(carpeta) };
  });

  // Listas: .m3u8 dentro de la carpeta de playlists de la carpeta de música, y de ahí no se sale.
  // Se leen todas; solo se escriben y se borran (a la papelera) las que empiezan por «Sesión - ».
  const SESION = /^Sesión - [^/\\]+\.m3u8$/;
  async function dirListas(crear) {
    if (!carpeta) return null;
    try {
      for (const e of await fs.readdir(carpeta, { withFileTypes: true })) if (e.isDirectory() && /playlists/i.test(e.name)) return path.join(carpeta, e.name);
    } catch {}
    const d = path.join(carpeta, '2 - PLAYLISTS REKORDBOX');
    if (crear) await fs.mkdir(d, { recursive: true });
    return d;
  }
  async function rutaSesion(archivo, crear) {
    archivo = String(archivo).normalize('NFC');
    if (!SESION.test(archivo)) return null;
    const d = await dirListas(crear);
    if (!d) return null;
    const full = path.resolve(d, archivo);
    return path.dirname(full) === path.resolve(d) ? full : null;
  }
  ipcMain.handle('listas', async () => {
    const d = await dirListas(false), listas = [];
    let nombres = [];
    try { nombres = (await fs.readdir(d)).sort(); } catch {}
    for (const f of nombres) {
      if (f.startsWith('.') || !/\.m3u8?$/i.test(f)) continue;
      try { listas.push({ archivo: f, texto: await fs.readFile(path.join(d, f), 'utf8') }); } catch {}
    }
    return { dir: d, carpeta, listas };
  });
  ipcMain.handle('guardaLista', async (_e, archivo, texto) => {
    if (typeof texto !== 'string' || texto.length > 2e6) return false;
    const full = await rutaSesion(archivo, true);
    if (!full) return false;
    await fs.writeFile(full, texto, 'utf8');
    return true;
  });
  ipcMain.handle('borraLista', async (_e, archivo) => {
    const full = await rutaSesion(archivo, false);
    if (!full) return false;
    try { await shell.trashItem(full); return true; } catch { return false; }
  });

  const ventana = new BrowserWindow({
    width: 1400,
    height: 920,
    backgroundColor: '#0b0b0a',
    title: 'Sala de máquinas',
    webPreferences: { contextIsolation: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  ventana.loadFile(path.join(__dirname, 'app', 'index.html'));
  // Si la página se cae, se vuelve a cargar sola.
  // La página pide confirmación al cerrar si algo suena; Electron no muestra nada y la ventana no se cerraba.
  ventana.webContents.on('will-prevent-unload', (e) => {
    const r = dialog.showMessageBoxSync(ventana, { type: 'question', buttons: ['Cerrar', 'Seguir pinchando'], defaultId: 1, cancelId: 1, message: 'Hay algo sonando.', detail: '¿Cerrar la Sala de máquinas igualmente?' });
    if (r === 0) e.preventDefault();
  });
  ventana.webContents.on('render-process-gone', (_e, d) => { if (d.reason !== 'clean-exit') setTimeout(() => { if (!ventana.isDestroyed()) ventana.reload(); }, 500); });
}

app.whenReady().then(async () => {
  // que el Mac no adormezca la app (App Nap) mientras pincha con la ventana tapada
  powerSaveBlocker.start('prevent-app-suspension'); if (!unica) return; require('./fuentes')(); carpeta = await carpetaInicial(); crear(); });
app.on('window-all-closed', () => app.quit());
