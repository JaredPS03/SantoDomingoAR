# Guion de exposición · Cantera (5 a 7 minutos)

**Material:** el PDF proyectado, tu celular con la app abierta y una pestaña con `assets/fachada.jpg` en pantalla completa.

## 1. Gancho (30 s) · portada del PDF
> "Todos hemos pasado frente a Santo Domingo. ¿Alguien sabe que tardó más de cien años en construirse, que sobrevivió dos terremotos y que fue cuartel y caballeriza? Nada de eso se ve desde el atrio. Ese es el problema."

## 2. Problema (1 min) · páginas 2 y 3
- El turista ve el edificio terminado, pero no su historia.
- Tres barreras: **costo** (un guía no está al alcance de todos), **idioma y horario**, y **formato** (los textos no muestran el cambio en el tiempo).
- A quién afecta: turistas con poco presupuesto, extranjeros, estudiantes, personas con discapacidad auditiva o visual y los propios oaxaqueños.
- Señala el árbol: *lo que no se conoce, se valora y se cuida menos.*

## 3. Por qué realidad aumentada (30 s) · página 3
> "Es un problema visual y en el tiempo: hay que ver el mismo edificio en otras épocas, parado en el mismo lugar. Eso es justo lo que hace la realidad aumentada."

## 4. La solución (1 min) · páginas 4 a 6
- Pilares bajos de cantera, o placas de latón en el muro, con un QR discreto.
- Escaneas, enfocas la iglesia, empatas la silueta dorada con la fachada real y **la iglesia real sirve de referencia de tamaño**.
- 8 escenas, 3 minutos, voz y subtítulos en 6 idiomas, gratis y sin instalar nada.

## 5. DEMO EN VIVO (2 min) · el momento fuerte
1. Proyecta la foto de la fachada en pantalla completa.
2. En el celular, abre **jaredps03.github.io/SantoDomingoAR**, elige **ES** y toca **Comenzar con cámara**.
3. Apunta a la foto proyectada, empata la silueta (arrastra y pellizca) y toca **Fijar y comenzar**.
4. Narra encima: la traza, los muros con canteros, **el sismo (el teléfono vibra)** y las torres.
5. Cambia el idioma a **EN** en vivo para mostrar que la narración cambia sin reiniciar.
6. Salta a **1938 · Hoy** en la línea de tiempo: el modelo desaparece y quedan las fichas.

**Plan B** si la cámara o la red fallan: toca **Ver demo sin cámara**, que funciona igual con la foto incluida. Si tampoco hay internet, muestra las capturas de la página 8.

> Si conectas el celular al proyector, la clase ve la AR directamente.

## 6. Tecnología y Unity (45 s) · página 7
> "El profe usa Unity, así que lo evalué. Para un turista que escanea un QR en la calle, instalar una app es una barrera, así que el prototipo es WebAR: Three.js en el navegador, con cámara, giroscopio y voz del teléfono. La versión 2 sí iría en Unity con AR Foundation y la API Geospatial de ARCore, para anclar el modelo al edificio por GPS. Las escenas y los textos se reutilizan tal cual."

## 7. Cierre (30 s) · página 9
- Límites honestos: alineación manual, reconstrucción aproximada y textos por validar con el INAH.
- Siguiente paso con más impacto: **narración en zapoteco y mixteco grabada por hablantes de Oaxaca.**
> "Cantera convierte cada pilar del centro en un guía gratuito, en tu idioma, frente al monumento real."

---

## Preguntas probables
- **¿Por qué no Unity?** Por no instalar nada, por funcionar en iPhone y Android con un enlace y por el tiempo. Unity queda para la versión 2 con anclaje geoespacial.
- **¿Cómo sabe dónde está la iglesia?** El usuario alinea la silueta con la fachada real; luego el giroscopio la mantiene en su lugar al mover el teléfono (3 grados de libertad).
- **¿Las fechas son reales?** Sí: Wikipedia (ES y EN) y UNESCO. La forma exacta del edificio en cada época es una reconstrucción aproximada con fines educativos.
- **¿Cuánto cuesta?** El software es gratis de hospedar (GitHub Pages). El costo real es el pilar o la placa, y se necesita permiso del INAH y del municipio.
- **¿Y si no tengo datos?** La app pesa menos de 1 MB, más la librería 3D. Una versión futura puede guardarse sin conexión.
