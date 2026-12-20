# Sala de máquinas

Una cabina de DJ hecha en un solo archivo HTML. Mezcla tus canciones con dos platos, genera música propia por ordenador y se toca con una controladora MIDI. La hicimos Marc ([@limbrow](https://instagram.com/limbrow)) y Carlos Saez para tocar música generada entre dos casas, y acabó siendo con lo que Marc pincha en Nochevieja de 2026 con una AlphaTheta DDJ-GRV6, sin rekordbox y sin internet en la sala.

Funciona de dos maneras:

- **La página**, `dj/index.html`: Web Audio y JavaScript sin dependencias, sin build ni framework. Vive en [limbrow.zip/dj](https://limbrow.zip/dj/).
- **La app de Mac**, `escritorio/`: la misma página dentro de Electron. Añade lo que el navegador no deja hacer bien: leer tu carpeta de música, guardar listas junto a las de rekordbox, elegir la tarjeta de sonido y funcionar sin red.

## Qué hace

**Pinchar** es para tus canciones. Las dos ondas van apiladas para cuadrar a ojo, con los dos platos debajo y la biblioteca al lado. Al abrir la carpeta calcula el tempo, el tono y la rejilla de cada canción y los guarda en el equipo. En la biblioteca, las que casan con lo que suena llevan el BPM y el tono en verde, y las que ya han sonado quedan atenuadas.

- **Sync y Maestro.** Una canción con Sync sigue el tempo y el compás de la que suena. El tempo lo marca el plato que suena o, si suenan los dos, el que lleva Maestro.
- **Ecualizador por bandas, filtro y trim** en cada canal, y previa por auriculares.
- **Efectos.** Color FX (filtro, eco, espacio, crush) en cada canal y Beat FX (eco, reverb, flanger, filtro, corte) a tiempo con el compás.
- **Listas.** Lee las `.m3u8` de rekordbox para mirarlas y guarda las tuyas como `Sesión - nombre.m3u8` en la misma carpeta, con rutas completas, así que rekordbox también las abre.
- **Automático.** Mezcla solo la lista en uso, en orden. Si cargas tú otro tema en el plato que espera, el automático lo respeta y entra ese.

**Piloto** es para lo que genera el ordenador: estilos que vienen en versiones con el mismo tempo y tono, capas con su fader, cortes («Romper» quita bombo y bajo y lo devuelve de golpe) y mezclas automáticas de versión en versión. Lo que suena no se corta al pasar de Pinchar a Piloto.

## Cómo mezcla el automático

No cruza el fader de un lado a otro: mira la estructura de las dos canciones y las mezcla por bandas.

1. Elige por dónde entra la nueva: su intro, un corte de más adelante donde el bajo desaparece y vuelve, un cambio de frase o tu cue, si lo has movido. En la que sale busca un cambio de frase de su último tramo, mejor donde se queda sin bajo. La mezcla se ajusta para que quepa en las dos.
2. La que entra empieza sin graves: primero el brillo y después los medios a media altura. Si tiene una intro larga la aprovecha entera, hasta 32 compases.
3. Los graves se cambian en medio compás, justo donde entra el bajo de la nueva.
4. Las dos siguen sonando juntas entre 24 y 32 compases, más rato si casan de tono, mientras la que sale va cediendo medios y agudos.
5. Al final, un filtro paso alto se lleva lo que queda de la vieja.

Si la nueva se acaba a media mezcla, el automático deshace la mezcla y sigue la que sonaba: nunca deja silencio. Si las dos iban a tempos muy distintos, al acabar la mezcla la nueva vuelve a su tempo poco a poco, en 32 compases.

Puedes empezar pinchando a mano y pulsar «Automático» cuando quieras: mezcla lo que tengas cargado en el plato que espera y después sigue con la lista en uso.

El botón dice cuánto falta para la próxima mezcla («mezcla en 2:04») y, durante la mezcla, cuántos compases quedan.

## La controladora

Con la **DDJ-GRV6** no hay que asignar nada: platos, jogs, mezclador, filtros, pads, luces y medidores funcionan al conectarla, y los canales 3 y 4 sirven para la previa por auriculares. Cualquier otra controladora MIDI se configura en «Ajustes», «Asignar controles»: pulsas «Asignar» en una acción y mueves el control que quieras. Se guarda en el equipo.

## La app de Mac

Hace falta Node.js. Desde `escritorio/`:

```bash
npm install
```

```bash
npm start
```

`npm start` copia `dj/index.html` dentro de la app y la abre. Para generar la `.app` (Apple Silicon) en `escritorio/dist/`:

```bash
npm run empaquetar
```

Al abrirse busca la música en la carpeta Música del Mac; «Lista…», «Cambiar la carpeta de música» elige otra. La app solo lee los archivos de audio: no los mueve ni los cambia. Solo escribe las listas que empiezan por «Sesión - », y las que borra van a la papelera.

Sin internet: las tipografías (Familjen Grotesk y JetBrains Mono) van dentro de `escritorio/fuentes/` y `fuentes.js` las sirve en lugar de Google Fonts.

## Cómo está hecho

Todo el programa está en `dj/index.html`: interfaz, motor de audio, análisis de tempo y tono, el generador de estilos y el mapa MIDI. El reloj de la sala cuenta compases y todo lo que suena se sincroniza con él.

El original es un artifact de claude.ai con una sala compartida para tocar a la vez desde dos casas. Fuera de claude.ai esa parte se esconde y la cabina funciona sola.

## In English

Sala de máquinas is a DJ booth in a single HTML file: two decks for your own tracks, a generator for computer-made styles, band-by-band automatic mixing that follows the structure of both tracks, and MIDI control (the AlphaTheta DDJ-GRV6 works out of the box). `escritorio/` wraps it as an offline Electron app for macOS that reads your music folder and rekordbox `.m3u8` playlists. The interface is in Spanish.

## Licencia

El código es MIT (ver `LICENSE`). Las tipografías de `escritorio/fuentes/` son de sus autores y van con la SIL Open Font License; el texto está junto a cada una.
