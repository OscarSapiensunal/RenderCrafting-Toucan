// Física: funciones pequeñas de física 3D, sin librerías.
//
// Ejes (los de p5 en WEBGL):
//   x: derecha   y: hacia ABAJO (el suelo es y = 0, la altura es -y)
//   z: hacia atrás cuando angle = 0 (hacia adelante es -z)
// Las velocidades van en unidades por segundo. Una persona mide
// unas 45 unidades de alto.

class Physics {
  // Positiva porque y crece hacia abajo.
  static GRAVITY = 500;

  // Velocidad inicial para ir de 'from' a 'to' en 'time' segundos
  // (tiro parabólico).
  static launchVelocity(from, to, time) {
    return createVector(
      (to.x - from.x) / time,
      (to.y - from.y) / time - 0.5 * Physics.GRAVITY * time,
      (to.z - from.z) / time
    );
  }

  // Avanza un cuerpo con pos y vel. La posición incluye el término
  // de la aceleración para que el tiro caiga donde se calculó.
  static integrate(body, dt) {
    body.pos.add(p5.Vector.mult(body.vel, dt));
    body.pos.y += 0.5 * Physics.GRAVITY * dt * dt;
    body.vel.y += Physics.GRAVITY * dt;
  }

  // Distancia sobre el suelo (ignora la altura).
  static groundDist(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  // Saca un círculo (visto desde arriba) de otro que no se mueve.
  // minDist: suma de los dos radios. Devuelve true si se tocaban.
  static pushOutOfCircle(pos, other, minDist) {
    const dx = pos.x - other.x;
    const dz = pos.z - other.z;
    const d = Math.hypot(dx, dz);

    if (d >= minDist) {
      return false;
    }

    if (d > 0) {
      pos.x = other.x + dx / d * minDist;
      pos.z = other.z + dz / d * minDist;
    } else {
      pos.x += minDist;
    }
    return true;
  }

  // Separa dos cuerpos móviles por mitades para evitar que se atraviesen.
  static separateCircles(a, b, minDist) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    const d = Math.hypot(dx, dz);

    if (d >= minDist) {
      return false;
    }

    const nx = d > 0 ? dx / d : 1;
    const nz = d > 0 ? dz / d : 0;
    const overlap = (minDist - d) / 2;
    a.x += nx * overlap;
    a.z += nz * overlap;
    b.x -= nx * overlap;
    b.z -= nz * overlap;
    return true;
  }
}
