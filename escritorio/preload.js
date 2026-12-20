const { contextBridge, ipcRenderer } = require('electron');

// Lo único que la página puede pedir al Mac: la lista de canciones, cambiar de carpeta y las listas .m3u8 de esa carpeta.
contextBridge.exposeInMainWorld('salaEscritorio', {
  canciones: () => ipcRenderer.invoke('canciones'),
  elegirCarpeta: () => ipcRenderer.invoke('elegirCarpeta'),
  listas: () => ipcRenderer.invoke('listas'),
  guardaLista: (archivo, texto) => ipcRenderer.invoke('guardaLista', archivo, texto),
  borraLista: (archivo) => ipcRenderer.invoke('borraLista', archivo),
  url: (rel) => 'musica://c/' + rel.split('/').map(encodeURIComponent).join('/'),
});
