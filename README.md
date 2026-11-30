# Cantera · Santo Domingo AR

Realidad aumentada web para turistas en el centro histórico de Oaxaca. Se escanea el QR de un pilar o placa frente al Templo de Santo Domingo de Guzmán, se enfoca la iglesia y la app reconstruye, en cámara rápida, cómo se levantó el templo de 1486 a hoy, con narración en 6 idiomas (ES, EN, FR, DE, IT, PT).

## Cómo usarla

- **En el sitio:** abre la página en el celular, toca **Comenzar con cámara**, haz coincidir la silueta dorada con la fachada real y toca **Fijar y comenzar**. El giroscopio mantiene el modelo anclado a la iglesia.
- **Sin estar en Oaxaca:** toca **Ver demo sin cámara**. Una foto de la fachada sustituye a la cámara.
- **Truco para la exposición:** proyecta `assets/fachada.jpg` en la pantalla del salón y apunta el celular con **Comenzar con cámara**. La AR funciona igual sobre la foto proyectada.

## Estructura

| Archivo | Qué hace |
|---|---|
| `index.html` | Pantallas: portada, alineación, experiencia y final |
| `styles.css` | Interfaz (vidrio oscuro + oro barroco) |
| `content.js` | Narración de las 8 escenas, en 6 idiomas, y los puntos de interés |
| `model.js` | Modelo 3D procedural del conjunto: texturas de cantera, portada, torres, cúpulas y Capilla del Rosario |
| `app.js` | Motor de AR: cámara, giroscopio, alineación, construcción por etapas, voz y línea de tiempo |
| `vendor/three.min.js` | Three.js r149 (MIT) |

Para capturas de pantalla reproducibles: `?shot&state=exp&scene=4&p=0.8&lang=es`.

## Créditos

- Foto de la fachada: [Alonzonoriegamx](https://commons.wikimedia.org/wiki/File:Fachada_frontal_Santo_Domingo.jpg), CC BY-SA 4.0, vía Wikimedia Commons.
- Fechas históricas: Wikipedia (Templo de Santo Domingo de Guzmán, ES/EN) y UNESCO (1987).
- Three.js © 2010-2023 Three.js Authors, licencia MIT.
