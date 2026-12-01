// Spline: la ruta de la marcha es una curva Catmull-Rom que pasa por
// todos los puntos de control.
//
// Además de (x, z), una posición de la calle se puede describir con:
//   s: distancia recorrida desde el inicio de la ruta
//   lateral: distancia al centro de la calle (positiva a la derecha)

class Route {
  // Puntos que se calculan por cada tramo de la curva.
  static SAMPLES = 24;

  // points: puntos de control {x, z}.
  constructor(points) {
    this.samples = [];
    this.sample(points);
    this.length = this.samples[this.samples.length - 1].s;
  }

  // Convierte la curva en puntos seguidos y guarda la distancia
  // acumulada (s) de cada uno. Así se puede avanzar a una rapidez
  // constante, que no es posible usando el parámetro de la curva.
  sample(points) {
    const last = points.length - 1;
    let s = 0;

    for (let i = 0; i < last; i++) {
      // En los extremos se repite el primer o el último punto.
      const a = points[max(i - 1, 0)];
      const b = points[i];
      const c = points[i + 1];
      const d = points[min(i + 2, last)];

      // El inicio de cada tramo ya es el final del anterior.
      for (let k = i === 0 ? 0 : 1; k <= Route.SAMPLES; k++) {
        const u = k / Route.SAMPLES;
        const x = curvePoint(a.x, b.x, c.x, d.x, u);
        const z = curvePoint(a.z, b.z, c.z, d.z, u);
        const previous = this.samples[this.samples.length - 1];

        if (previous !== undefined) {
          s += Math.hypot(x - previous.x, z - previous.z);
        }
        this.samples.push({ x, z, s });
      }
    }
  }

  // Posición {x, z} y dirección (angle) en un punto de la calle.
  at(s, lateral = 0) {
    s = constrain(s, 0, this.length);

    let i = 1;
    while (i < this.samples.length - 1 && this.samples[i].s < s) {
      i++;
    }

    const a = this.samples[i - 1];
    const b = this.samples[i];
    const u = (s - a.s) / (b.s - a.s);
    const angle = atan2(b.x - a.x, a.z - b.z);

    // (cos, sin) apunta hacia la derecha de la ruta.
    return {
      x: lerp(a.x, b.x, u) + cos(angle) * lateral,
      z: lerp(a.z, b.z, u) + sin(angle) * lateral,
      angle: angle
    };
  }

  // Punto del centro de la calle más cercano a pos:
  // {x, z, s, lateral, dist}.
  nearest(pos) {
    let best = { dist: Infinity };

    for (let i = 1; i < this.samples.length; i++) {
      const a = this.samples[i - 1];
      const b = this.samples[i];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = b.s - a.s;

      // Proyección de pos sobre el segmento, de 0 a 1.
      const u = constrain(
        ((pos.x - a.x) * dx + (pos.z - a.z) * dz) / (length * length), 0, 1);
      const x = a.x + dx * u;
      const z = a.z + dz * u;
      const d = Math.hypot(pos.x - x, pos.z - z);

      if (d < best.dist) {
        // El signo del producto cruz indica de qué lado está.
        const cross = dx * (pos.z - a.z) - dz * (pos.x - a.x);
        best = {
          x: x,
          z: z,
          s: a.s + length * u,
          lateral: cross < 0 ? -d : d,
          dist: d
        };
      }
    }

    return best;
  }
}
