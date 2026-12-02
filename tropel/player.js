// Jugador: quien guía la marcha, y su cámara.
//
// W/S o flechas arriba/abajo: caminar. A/D o izquierda/derecha: girar.
// SHIFT: correr (gasta energía, ver manager.js).

class Player extends Person {
  static MAX_ENERGY = 100;
  static WALK_SPEED = 115;
  static RUN_SPEED = 175;
  static TURN_SPEED = 2.4;       // Radianes por segundo.
  static JUMP_SPEED = 285;
  static JUMP_COST = 2;

  // Códigos de las teclas.
  static KEY_W = 87;
  static KEY_A = 65;
  static KEY_S = 83;
  static KEY_D = 68;

  // s: en qué punto de la ruta empieza.
  constructor(s) {
    const start = game.world.route.at(s);

    super(start.x, start.z, Player.WALK_SPEED, {
      body: [200, 50, 60],
      legs: [50, 55, 75],
      head: [200, 150, 115]
    });
    this.angle = start.angle;
    this.energy = Player.MAX_ENERGY;
    this.running = false;
    this.hasMask = true;
    this.cameraEye = undefined;
    this.jumpVelocity = 0;
    this.updatePlace();
  }

  update(dt) {
    if (this.hop > 0 || this.jumpVelocity > 0) {
      this.jumpVelocity -= Physics.GRAVITY * dt;
      this.hop = max(0, this.hop + this.jumpVelocity * dt);
      if (this.hop === 0) {
        this.jumpVelocity = 0;
      }
    }

    const turn = this.pressed(Player.KEY_D, RIGHT_ARROW) -
      this.pressed(Player.KEY_A, LEFT_ARROW);
    const walk = this.pressed(Player.KEY_W, UP_ARROW) -
      this.pressed(Player.KEY_S, DOWN_ARROW);

    this.angle += turn * Player.TURN_SPEED * dt;
    this.moving = walk !== 0;
    this.running = this.moving && keyIsDown(SHIFT);
    this.speed = this.running ? Player.RUN_SPEED : Player.WALK_SPEED;

    if (this.moving) {
      const step = walk * this.speed * dt;
      this.advance(sin(this.angle) * step, -cos(this.angle) * step);
    }

  }

  // Actualiza en qué parte de la ruta está. Se guarda porque la usa
  // toda la marcha, y así se calcula una sola vez por frame.
  updatePlace() {
    this.place = game.world.route.nearest(this.pos);
  }

  // 1 si alguna de las dos teclas está oprimida, 0 si no.
  pressed(code, arrow) {
    return keyIsDown(code) || keyIsDown(arrow) ? 1 : 0;
  }

  jump() {
    if (this.hop > 0 || this.jumpVelocity > 0 ||
        this.energy < Player.JUMP_COST) {
      return false;
    }
    this.jumpVelocity = Player.JUMP_SPEED;
    this.energy -= Player.JUMP_COST;
    return true;
  }

  // Cámara en tercera persona, detrás del jugador.
  getCamera() {
    const fx = sin(this.angle);
    const fz = -cos(this.angle);
    const desired = createVector(
      this.pos.x - fx * 230, -170, this.pos.z - fz * 230);

    if (this.cameraEye === undefined) {
      this.cameraEye = desired;
    } else {
      const smoothing = 1 - Math.exp(-8 * min(deltaTime, 50) / 1000);
      this.cameraEye.lerp(desired, smoothing);
    }

    this.avoidBuildings();
    return {
      eye: this.cameraEye.copy(),
      target: createVector(this.pos.x + fx * 120, -30, this.pos.z + fz * 120)
    };
  }

  avoidBuildings() {
    for (const building of game.world.buildings) {
      const dx = this.cameraEye.x - building.x;
      const dz = this.cameraEye.z - building.z;
      const cos = Math.cos(building.angle);
      const sin = Math.sin(building.angle);
      const x = cos * dx + sin * dz;
      const z = -sin * dx + cos * dz;
      const halfW = building.w / 2 + 24;
      const halfD = building.d / 2 + 24;

      if (Math.abs(x) >= halfW || Math.abs(z) >= halfD) {
        continue;
      }

      if (halfW - Math.abs(x) < halfD - Math.abs(z)) {
        const side = x < 0 ? -1 : 1;
        this.cameraEye.x += cos * (side * halfW - x);
        this.cameraEye.z += sin * (side * halfW - x);
      } else {
        const side = z < 0 ? -1 : 1;
        this.cameraEye.x += -sin * (side * halfD - z);
        this.cameraEye.z += cos * (side * halfD - z);
      }
    }
  }

  drawExtras() {
    if (game.player !== this) {
      return;
    }

    // Pañuelo y sombrilla automática durante la lluvia.
    push();
    translate(0, -40, -5);
    Shaders.material([45, 45, 50]);
    sphere(3, 8, 6);
    pop();

    if (game.weather.rain > 0.1) {
      push();
      translate(0, -52, 4);
      Shaders.material([55, 100, 145]);
      cylinder(18, 3, 12, 1);
      translate(0, 17, 0);
      Shaders.material([75, 75, 80]);
      cylinder(2, 34, 8, 1);
      pop();
    }
  }
}

function createPlayer(config) {
  return new Player(config.s);
}
