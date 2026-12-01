// Efectos: proyectiles y sistemas de partículas.
//
// Game guarda los proyectiles en game.projectiles y las nubes en
// game.clouds, y elimina los que respondan true en done().

// Proyectil en tiro parabólico. Al tocar el suelo llama onLand(pos).
class Projectile {
  constructor(from, to, time, onLand) {
    this.pos = from.copy();
    this.target = to.copy();
    this.vel = Physics.launchVelocity(from, to, time);
    this.onLand = onLand;
    this.landed = false;
  }

  update(dt) {
    Physics.integrate(this, dt);

    if (this.pos.y >= 0) {
      this.pos.y = 0;
      this.landed = true;
      this.onLand(this.pos.copy());
    }
  }

  draw() {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    Shaders.material([70, 70, 75]);
    sphere(4, 8, 6);
    pop();

    // Aviso de dónde va a caer.
    push();
    translate(this.target.x, -1.5, this.target.z);
    Shaders.material([220, 70, 50], { unlit: true });
    cylinder(GasCloud.RADIUS, 1, 20, 1);
    pop();
  }

  done() {
    return this.landed;
  }

  // TODO: otros proyectiles, choques con edificios y rebotes.
}

// Una partícula de humo: sube, crece y se desvanece.
class SmokeParticle {
  constructor(origin) {
    this.pos = origin.copy();
    this.vel = createVector(random(-25, 25), random(-22, -6), random(-25, 25));
    this.maxLife = random(1.5, 3);
    this.life = this.maxLife;
  }

  update(dt) {
    // TODO: viento y turbulencia.
    this.pos.add(p5.Vector.mult(this.vel, dt));
    this.life -= dt;
  }

  draw() {
    const age = 1 - this.life / this.maxLife;
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    Shaders.material([225, 225, 215], { alpha: 90 * (1 - age) });
    sphere(8 + 22 * age, 8, 6);
    pop();
  }

  done() {
    return this.life <= 0;
  }
}

// Nube de gas: emite humo un tiempo y afecta a quien esté dentro de
// RADIUS (la regla está en manager.js).
class GasCloud {
  static RADIUS = 80;
  static DURATION = 7;
  static RATE = 12;              // Partículas por segundo.

  // Con lluvia fuerte se acaba (1 + RAIN_FACTOR) veces más rápido.
  static RAIN_FACTOR = 2;

  constructor(pos) {
    this.pos = pos;
    this.time = GasCloud.DURATION;
    this.pending = 0;
    this.particles = [];
  }

  update(dt) {
    this.time -= dt * (1 + GasCloud.RAIN_FACTOR * game.weather.rain);

    if (this.active()) {
      this.pending += GasCloud.RATE * dt;
      while (this.pending >= 1) {
        this.particles.push(new SmokeParticle(this.pos));
        this.pending -= 1;
      }
    }

    for (const particle of this.particles) {
      particle.update(dt);
    }
    this.particles = this.particles.filter((p) => !p.done());
  }

  active() {
    return this.time > 0;
  }

  contains(pos) {
    return this.active() &&
      Physics.groundDist(this.pos, pos) < GasCloud.RADIUS;
  }

  done() {
    return !this.active() && this.particles.length === 0;
  }
}

// Las partículas son transparentes: se dibujan al final y de la más
// lejana a la más cercana para que se mezclen bien.
function drawClouds(clouds, eye) {
  const particles = clouds.flatMap((cloud) => cloud.particles);
  particles.sort((a, b) =>
    p5.Vector.dist(b.pos, eye) - p5.Vector.dist(a.pos, eye));

  for (const particle of particles) {
    particle.draw();
  }
}
