# Artículo 37

Guía las marchas de la Distrital, la Nacional y la Pedagógica hasta la
Plaza de Bolívar. Sobrevive a la lluvia y a los ataques del ESMAD (hoy
UNDMO) sin que la marcha se disperse.

Las rutas son versiones simplificadas de Bogotá y los personajes son
ficticios.

**Estado:** juego jugable con tres niveles, puntaje, HUD, cámara suave,
lluvia con viento y relámpagos, colisiones y efectos de agua.
Las figuras son procedurales y representan personajes ficticios.

El nombre alude al Artículo 37 de la Constitución de Colombia, que
protege el derecho de reunión y de manifestación pública pacífica.

### Cómo abrirlo

Abre `index.html` en el navegador. Si después se cargan modelos,
imágenes o sonidos, hará falta un servidor local (por ejemplo, Live
Server en VS Code).

### Cómo se juega

* WASD o flechas: caminar y girar. La marcha te sigue.
* SHIFT: correr (gasta energía).
* ESPACIO o J: saltar barricadas (gasta un poco de energía).
* P: pausa. En pausa, R vuelve al menú.
* Las barricadas se pueden saltar o rodear; la marcha las rodea.
* El ESMAD bloquea casi toda la calle: pasa por el lado libre.
* Los círculos rojos avisan dónde va a caer el gas. El gas te quita
  energía y dispersa a la marcha; el tapabocas reduce su efecto.
* La lluvia te cansa, pero el gas se disipa hasta 3 veces más rápido.
* En las carpas azules recuperas energía, aunque esté lloviendo.
* La tanqueta puede empujar a la marcha con su chorro de agua; chocar
  con ella también quita energía y paciencia.
* Para ganar, llega al centro de la plaza con al menos 8 personas.
* Pierdes si te quedas sin energía o con menos de 8 personas.
* Las marchas que llegan se quedan en la plaza en los niveles
  siguientes.

### Archivos

| Archivo | Contenido |
| --- | --- |
| `tropel.js` | Clase `Game`, estados, rutas y niveles |
| `world.js` | Calle, edificios, carpas, obstáculos y plaza |
| `spline.js` | Ruta de la marcha (Catmull-Rom) |
| `weather.js` | Lluvia y cambios en el ambiente |
| `player.js` | Jugador y cámara |
| `crowd.js` | Marcha, enfrentamientos y gente en la plaza |
| `vehicles.js` | Tanqueta |
| `effects.js` | Proyectiles y gas |
| `physics.js` | Gravedad, tiro parabólico y choques |
| `shaders.js` | Luz, niebla y texturas procedurales |
| `manager.js` | Energía, choques, victoria y derrota |
| `ui.js` | Textos en pantalla |

### Temas de la materia

| Tema | Ya está | Ideas para agregar |
| --- | --- | --- |
| Partículas | Gas y lluvia | Viento, chorro de agua de la tanqueta |
| Transformaciones | Cuerpos por partes | Más movimientos, pancartas |
| Física | Tiro parabólico, choques entre círculos | Rebotes, empujones en la marcha |
| Representación | Malla de la calle generada por código | Modelos 3D |
| Animación y splines | Caminata, saltos, rutas Catmull-Rom | Cámara suave |
| Renderizado | Perspectiva, transparencias, descarte de lo que no se ve | Sombras |
| Shaders | Niebla que cambia con la lluvia | Visión borrosa en el gas |
| Iluminación | Ambiental y difusa | Calle mojada (especular), luces de la tanqueta |
| Texturas | Baldosas procedurales | Ladrillo, ventanas, grafitis |

### Reparto propuesto (por confirmar)

* Dev 1: `tropel.js`, `manager.js`, `ui.js`
* Dev 2: `player.js`, `crowd.js`, `vehicles.js`
* Dev 3: `effects.js`, `weather.js`, `physics.js`
* Dev 4: `world.js`, `spline.js`, `shaders.js`

### Borrador de la presentación

**Problema o alcance.** Simular en 3D, en el navegador, una marcha que
cruza una versión simplificada de Bogotá y llega a la Plaza de Bolívar.
Son tres rutas, con lluvia, gas, ESMAD y tanqueta.

**Dificultad o complejidad**

* Guiar a 20 personas por calles con curvas sin que se atasquen.
* Hacer que calles, edificios y personajes sigan la misma curva.
* Combinar luz, niebla, texturas y transparencias en un solo shader.
* Dibujar muchas personas y gotas sin que el juego se ponga lento.

**Solución**

* Cada ruta es una spline medida por distancia. Con ella se generan la
  malla de la calle y la ubicación de todo lo demás.
* Cada marchante avanza por la ruta y busca el lado libre. Los choques
  se calculan con círculos.
* El gas cae en tiro parabólico y se convierte en partículas.
* La lluvia se dibuja como una sola figura. No se dibuja a las personas
  ni los objetos que tapa la niebla o que quedan detrás de la cámara.

**Resultado final (lo wow)**

* El clima cambia la estrategia: la lluvia cansa, pero disipa el gas.
  También cambian la luz y la niebla.
* Las tres marchas se van encontrando en la Plaza de Bolívar.

Actualicen esta parte con lo que agregue cada quien.

### Convenciones

* El suelo es `y = 0` y **la altura es negativa**.
* Los personajes y vehículos miran hacia `-z` cuando `angle = 0`.
* Para ubicar algo en la calle se usa `game.world.route.at(s, lateral)`:
  `s` es la distancia desde el inicio y `lateral`, la distancia al
  centro (positiva a la derecha).
* `update(dt)` recibe segundos, y las velocidades van en unidades por
  segundo.
* El color se pone con `Shaders.material(...)`. No uses `lights()` ni
  `texture()`, porque p5 cambiaría nuestro shader por el suyo.
* Las rutas y la dificultad están en `LevelManager` (`tropel.js`); los
  valores de energía y paciencia, en `RULES` (`manager.js`).
