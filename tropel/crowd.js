// Gente: la marcha, los enfrentamientos y quienes ya llegaron.
//
// En cada enfrentamiento (Clash), los encapuchados y el ESMAD ocupan
// casi toda la calle y la marcha debe pasar por el lado libre. Son
// personajes ficticios, sin nombres ni caras reales.

// Person (sus métodos se pueden sobreescribir o extender
// en las clases hijas).
class Person {
  static RADIUS = 12;

  // colors: { body, legs, head }
  constructor(x, z, speed, colors) {
    this.pos = createVector(x, 0, z);
    this.speed = speed;
    this.colors = colors;

    // Hacia dónde mira: 0 es hacia -z, PI / 2 es hacia +x.
    this.angle = 0;

    // Ciclo de la caminata, en radianes.
    this.walk = random(TWO_PI);
    this.moving = false;

    // Altura sobre el piso (para saltar).
    this.hop = 0;
  }

  // Cada clase hija decide cómo se mueve.
  update(dt) {
  }

  // Camina hacia un punto y se detiene a 'stopAt' de distancia.
  moveTo(x, z, dt, stopAt = 4) {
    const dx = x - this.pos.x;
    const dz = z - this.pos.z;
    const d = Math.hypot(dx, dz);

    this.moving = d > stopAt;
    if (!this.moving) {
      return;
    }

    const step = min(this.speed * dt, d - stopAt);
    this.angle = atan2(dx, -dz);
    this.advance(dx / d * step, dz / d * step);
  }

  // Se desplaza. Los choques se resuelven después, en manager.js.
  advance(dx, dz) {
    this.pos.x += dx;
    this.pos.z += dz;
    this.walk += Math.hypot(dx, dz) * 0.12;
  }

  // Transformaciones jerárquicas: las partes del cuerpo se ubican
  // respecto a la persona, y cada extremidad gira desde su unión.
  draw() {
    if (!game.canSee(this.pos, 60)) {
      return;
    }

    const swing = this.moving ? sin(this.walk) * 0.6 : 0;

    push();
    translate(this.pos.x, -this.hop, this.pos.z);
    rotateY(-this.angle);

    // Piernas y brazos.
    this.drawLimb(-4, -18, 18, swing, this.colors.legs);
    this.drawLimb(4, -18, 18, -swing, this.colors.legs);
    this.drawLimb(-10, -34, 15, -swing, this.colors.body);
    this.drawLimb(10, -34, 15, swing, this.colors.body);

    // Torso.
    push();
    translate(0, -27, 0);
    Shaders.material(this.colors.body);
    box(14, 18, 8);
    pop();

    // Cabeza.
    push();
    translate(0, -41, 0);
    Shaders.material(this.colors.head);
    sphere(5.5, 10, 8);
    pop();

    this.drawExtras();
    pop();
  }

  // (x, y) es la unión: la cadera o el hombro.
  drawLimb(x, y, length, angle, rgb) {
    push();
    translate(x, y, 0);
    rotateX(angle);
    translate(0, length / 2, 0);
    Shaders.material(rgb);
    box(5, length, 5);
    pop();
  }

  // Accesorios de cada clase, ubicados respecto a la persona
  // (el frente es -z).
  drawExtras() {
  }
}


// La marcha

// Color de la ropa de cada marcha, en el orden de los niveles.
const MARCH_COLORS = [
  [235, 185, 55],
  [75, 165, 95],
  [80, 130, 205]
];

// Persona de la marcha: sigue al jugador y mantiene su puesto.
// Si pasa mucho tiempo en el gas, se va (ver manager.js).
class Marcher extends Person {
  static MAX_PATIENCE = 100;

  // Segundos que se ve corriendo antes de desaparecer.
  static LEAVE_TIME = 2;

  // Cuánto adelanta la vista para seguir las curvas de la calle.
  static LOOK_AHEAD = 100;

  // back y side: su puesto, detrás y al lado del jugador.
  constructor(x, z, back, side, rgb) {
    super(x, z, 200, {
      body: rgb,
      legs: random([[50, 60, 90], [70, 70, 75], [90, 75, 60]]),
      head: random([[115, 75, 55], [165, 115, 85], [210, 165, 130]])
    });
    this.back = back;
    this.side = side;
    this.patience = Marcher.MAX_PATIENCE;
    this.leaving = false;
    this.leaveTime = Marcher.LEAVE_TIME;
    this.hasBanner = random() < 0.12;
  }

  update(dt) {
    const route = game.world.route;
    const s = route.nearest(this.pos).s;

    // Se devuelve por la ruta.
    if (this.leaving) {
      this.leaveTime -= dt;
      const away = route.at(s - 300);
      this.moveTo(away.x, away.z, dt);
      return;
    }

    // Avanza por la calle hacia su puesto. No va en línea recta para
    // no quedarse atascado detrás del ESMAD o de la tanqueta.
    const leader = game.player.place;
    const target = route.at(
      min(leader.s - this.back, s + Marcher.LOOK_AHEAD),
      game.crowd.freeLateral(s, leader.lateral + this.side));
    this.moveTo(target.x, target.z, dt, 8);

  }

  drawExtras() {
    if (!this.hasBanner) {
      return;
    }

    push();
    translate(9, -49, -5);
    Shaders.material([95, 65, 45]);
    box(2, 28, 2);
    translate(16, -8, 0);
    Shaders.material(this.colors.body);
    box(32, 16, 2);
    pop();
  }
}

// Persona de una marcha que ya llegó: celebra en la plaza.
class Celebrant extends Person {
  constructor(x, z, rgb) {
    super(x, z, 0, {
      body: rgb,
      legs: [60, 65, 85],
      head: [165, 115, 85]
    });
    this.angle = random(TWO_PI);
    this.time = random(TWO_PI);
  }

  update(dt) {
    this.time += dt * 5;
    this.hop = abs(sin(this.time)) * 10;
  }
}


// Los enfrentamientos

// Integrante de un bando: mantiene su puesto en la línea, que avanza
// y retrocede según clash.front.
class LineMember extends Person {
  // turn: 0 si mira hacia adelante en la ruta, PI si mira hacia atrás.
  constructor(clash, s, lateral, turn, colors) {
    const place = game.world.route.at(s, lateral);
    super(place.x, place.z, 70, colors);
    this.clash = clash;
    this.s = s;
    this.lateral = lateral;
    this.turn = turn;
    this.angle = place.angle + turn;
  }

  update(dt) {
    const target = game.world.route.at(
      this.s + this.clash.front, this.lateral);
    this.moveTo(target.x, target.z, dt, 1);

    // Siempre mira al otro bando, incluso cuando retrocede.
    this.angle = target.angle + this.turn;
  }
}

class Encapuchado extends LineMember {
  constructor(clash, s, lateral) {
    super(clash, s, lateral, 0, {
      body: random([[35, 35, 40], [70, 40, 45], [40, 55, 75]]),
      legs: [45, 55, 80],
      head: [30, 30, 35]
    });
  }

  drawExtras() {
    const gesture = sin(this.clash.time * 3) * 0.25;
    this.drawLimb(10, -34, 15, -1.35 + gesture, this.colors.body);
  }
}

// El ESMAD bloquea el paso (ver resolveContacts() en manager.js).
class Esmad extends LineMember {
  constructor(clash, s, lateral) {
    super(clash, s, lateral, PI, {
      body: [40, 50, 45],
      legs: [30, 35, 35],
      head: [25, 30, 30]
    });
  }

  // Escudo.
  drawExtras() {
    push();
    translate(0, -24, -12);
    Shaders.material([130, 150, 160]);
    box(18, 30, 2);
    pop();
  }
}

// Clash: un enfrentamiento en un punto de la ruta.
class Clash {
  // Integrantes del ESMAD, separación entre ellos y dónde empieza la
  // línea. Van desde un poco más allá del centro hasta el andén, así
  // que hay que pasar pegado al otro andén.
  static LINE = 11;
  static SPACING = 20;
  static START = -50;

  // Distancia entre los dos bandos.
  static GAP = 170;

  // Lanza gas cuando el jugador está entre BEFORE antes de la línea
  // y AFTER después.
  static BEFORE = 750;
  static AFTER = 150;

  // config: { at, side, launchEvery }. 'at' es la fracción de la ruta
  // y 'side' el andén bloqueado (1 derecha, -1 izquierda).
  constructor(config) {
    this.s = config.at * game.world.route.length;
    this.side = config.side;
    this.launchEvery = config.launchEvery;
    this.nextLaunch = 1;
    this.time = random(TWO_PI);

    // Cuánto se ha corrido la línea sobre la ruta.
    this.front = 0;

    this.esmad = [];
    this.encapuchados = [];
    for (let i = 0; i < Clash.LINE; i++) {
      const lateral = config.side * (Clash.START + i * Clash.SPACING);
      this.esmad.push(new Esmad(this, this.s, lateral));

      // Los encapuchados son menos y van en desorden.
      if (i % 4 !== 3) {
        this.encapuchados.push(new Encapuchado(
          this, this.s - Clash.GAP + random(-30, 30), lateral));
      }
    }
  }

  people() {
    return [...this.esmad, ...this.encapuchados];
  }

  update(dt) {
    this.time += dt;
    this.front = sin(this.time * 0.6) * 25;

    for (const person of this.people()) {
      person.update(dt);
    }

    const ahead = this.s - game.player.place.s;
    if (ahead > Clash.BEFORE || ahead < -Clash.AFTER) {
      return;
    }

    this.nextLaunch -= dt;
    if (this.nextLaunch <= 0) {
      this.launchGas();
      this.nextLaunch = this.launchEvery;
    }
  }

  // Lanza gas cerca del jugador o un poco más adelante.
  launchGas() {
    const from = random(this.esmad).pos.copy();
    from.y = -35;

    const { s, lateral } = game.player.place;
    const place = game.world.route.at(
      s + random(-40, 220), lateral + random(-110, 110));
    const to = createVector(place.x, 0, place.z);
    game.world.resolve(to, 0);

    game.projectiles.push(new Projectile(from, to, 2, (pos) => {
      game.clouds.push(new GasCloud(pos));
    }));
  }
}


// Crowd: toda la gente del nivel, menos el jugador.
class Crowd {
  // Personas de cada marcha que espera en la plaza.
  static CELEBRANTS = 14;

  // Al pasar un obstáculo, distancia mínima al centro de la calle.
  static CLEARANCE = 90;

  // config: { level, marchers, minimum, clashes } (ver LevelManager).
  constructor(config) {
    this.minimum = config.minimum;
    this.marchers = this.createMarch(
      config.marchers, MARCH_COLORS[config.level]);
    this.clashes = config.clashes.map((clash) => new Clash(clash));
    this.celebrants = this.createCelebrants(config.level);
  }

  // La marcha empieza detrás del jugador, en filas de cinco.
  createMarch(count, rgb) {
    const marchers = [];

    for (let i = 0; i < count; i++) {
      const back = 45 + floor(i / 5) * 35;
      const side = (i % 5 - 2) * 26 + random(-5, 5);
      const place = game.world.route.at(game.player.place.s - back, side);
      marchers.push(new Marcher(place.x, place.z, back, side, rgb));
    }

    return marchers;
  }

  // Las marchas de los niveles anteriores esperan alrededor de la
  // plaza, cada una en su sector.
  createCelebrants(marches) {
    const plaza = game.world.plaza;
    const total = marches * Crowd.CELEBRANTS;
    const celebrants = [];

    for (let i = 0; i < total; i++) {
      const angle = TWO_PI * i / total;
      const radius = random(170, 310);
      celebrants.push(new Celebrant(
        plaza.x + cos(angle) * radius,
        plaza.z + sin(angle) * radius,
        MARCH_COLORS[floor(i / Crowd.CELEBRANTS)]
      ));
    }

    return celebrants;
  }

  // Corrige 'lateral' para que quien va en 's' pase por el lado libre
  // de los enfrentamientos y las tanquetas que tiene cerca.
  freeLateral(s, lateral) {
    for (const { s: at, side } of [...this.clashes, ...game.vehicles]) {
      if (s > at - 180 && s < at + 70) {
        return -side * max(-side * lateral, Crowd.CLEARANCE);
      }
    }

    for (const obstacle of game.world.obstacles) {
      if (s <= obstacle.s - 150 || s >= obstacle.s + 110 ||
          abs(lateral - obstacle.lateral) >=
            obstacle.width / 2 + Crowd.CLEARANCE) {
        continue;
      }

      const clearance = obstacle.width / 2 + Crowd.CLEARANCE;
      const left = constrain(obstacle.lateral - clearance,
        -World.HALF_WIDTH + Crowd.CLEARANCE,
        World.HALF_WIDTH - Crowd.CLEARANCE);
      const right = constrain(obstacle.lateral + clearance,
        -World.HALF_WIDTH + Crowd.CLEARANCE,
        World.HALF_WIDTH - Crowd.CLEARANCE);
      return abs(lateral - left) < abs(lateral - right) ? left : right;
    }

    return lateral;
  }

  // Quienes siguen en la marcha.
  active() {
    return this.marchers.filter((marcher) => !marcher.leaving);
  }

  update(dt) {
    const items = [...this.marchers, ...this.clashes, ...this.celebrants];
    for (const item of items) {
      item.update(dt);
    }

    this.marchers = this.marchers.filter((m) => m.leaveTime > 0);
  }

  draw() {
    const people = [
      ...this.marchers,
      ...this.clashes.flatMap((clash) => clash.people()),
      ...this.celebrants
    ];
    for (const person of people) {
      person.draw();
    }
  }
}

function createCrowd(config) {
  return new Crowd(config);
}
