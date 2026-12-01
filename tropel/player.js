// Jugador: quien guía la marcha, y su cámara.
//
// W/S o flechas arriba/abajo: caminar. A/D o izquierda/derecha: girar.
// SHIFT: correr (gasta energía, ver manager.js).

class Player extends Person {
  static MAX_ENERGY = 100;
  static WALK_SPEED = 115;
  static RUN_SPEED = 175;
  static TURN_SPEED = 2.4;       // Radianes por segundo.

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
    this.updatePlace();
  }

  update(dt) {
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

    // TODO: objetos (agua, tapabocas, sombrilla...).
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

  // Cámara en tercera persona, detrás del jugador.
  // TODO: suavizarla y evitar que atraviese edificios.
  getCamera() {
    const fx = sin(this.angle);
    const fz = -cos(this.angle);

    return {
      eye: createVector(this.pos.x - fx * 230, -170, this.pos.z - fz * 230),
      target: createVector(this.pos.x + fx * 120, -30, this.pos.z + fz * 120)
    };
  }
}

function createPlayer(config) {
  return new Player(config.s);
}
