// Vehículos: la tanqueta, que va y viene por el lado libre de la calle.

class Tanqueta {
  static RADIUS = 48;

  // config: { at, lateral, range, speed }. 'at' es la fracción de la
  // ruta donde patrulla y 'range' cuánto se aleja de ese punto.
  constructor(config) {
    this.config = config;
    this.center = config.at * game.world.route.length;

    // Posición actual en la ruta y lado que ocupa (1 derecha,
    // -1 izquierda).
    this.s = this.center;
    this.side = config.lateral > 0 ? 1 : -1;

    this.time = 0;
    this.place();
  }

  update(dt) {
    this.time += dt;
    this.place();

    // TODO: chorro de agua (partículas) que empuje a la marcha.
  }

  // Se mueve sobre la ruta, así que sigue las curvas de la calle.
  place() {
    const { range, lateral, speed } = this.config;
    this.s = this.center + sin(this.time * speed / range) * range;
    const p = game.world.route.at(this.s, lateral);

    this.pos = createVector(p.x, 0, p.z);

    // Siempre mira hacia donde viene la marcha.
    this.angle = p.angle + PI;
  }

  // El frente es -z. TODO: reemplazar por un modelo 3D.
  draw() {
    if (!game.canSee(this.pos, 100)) {
      return;
    }

    push();
    translate(this.pos.x, 0, this.pos.z);
    rotateY(-this.angle);

    // Carrocería.
    push();
    translate(0, -40, 0);
    Shaders.material([55, 65, 70]);
    box(60, 50, 90);
    pop();

    // Torreta y cañón de agua.
    push();
    translate(0, -75, -10);
    Shaders.material([45, 52, 56]);
    box(30, 20, 40);
    translate(0, 0, -35);
    box(6, 6, 35);
    pop();

    // Ruedas.
    for (const x of [-30, 30]) {
      for (const z of [-28, 28]) {
        push();
        translate(x, -15, z);
        rotateZ(HALF_PI);
        Shaders.material([25, 25, 25]);
        cylinder(15, 10, 14, 1);
        pop();
      }
    }

    pop();
  }
}

function createVehicles(configs) {
  return configs.map((config) => new Tanqueta(config));
}
