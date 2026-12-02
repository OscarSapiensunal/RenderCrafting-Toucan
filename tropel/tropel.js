// Archivo principal: modelo global de datos, estados y niveles.

let game;
let levelManager;
let state;


// Game: todo lo que existe durante una partida.
class Game {
  // Cámara: ángulo de visión y distancias mínima y máxima.
  static FOV = Math.PI / 3;
  static NEAR = 5;
  static FAR = 4000;

  // Carga un nivel a partir de su configuración (LevelManager).
  // Cada módulo crea sus propios objetos. El orden importa: el
  // jugador, la gente y los vehículos necesitan la ruta, y la marcha
  // se ubica detrás del jugador.
  load(level) {
    this.projectiles = [];
    this.clouds = [];
    this.score = 0;
    this.elapsed = 0;
    this.scoreDistance = 0;
    this.weather = createWeather(level.weather);
    this.world = createWorld(level.world);
    this.player = createPlayer(level.player);
    this.crowd = createCrowd(level.crowd);
    this.vehicles = createVehicles(level.vehicles);
  }

  // Avanza dt segundos. Devuelve el resultado de applyRules().
  update(dt) {
    const objects = [
      this.weather, this.player, this.crowd, ...this.vehicles,
      ...this.projectiles, ...this.clouds
    ];
    for (const object of objects) {
      object.update(dt);
    }

    this.projectiles = this.projectiles.filter((p) => !p.done());
    this.clouds = this.clouds.filter((c) => !c.done());

    return applyRules(dt);
  }

  draw() {
    const { eye, target } = this.player.getCamera();
    const env = this.weather.getEnvironment();

    // Lo que necesita canSee().
    this.view = { eye: eye, angle: this.player.angle, far: env.fogFar };

    background(...env.sky);
    perspective(Game.FOV, width / height, Game.NEAR, Game.FAR);
    camera(eye.x, eye.y, eye.z, target.x, target.y, target.z, 0, 1, 0);
    Shaders.begin(eye, target, env);

    const objects = [
      this.world, this.crowd, this.player,
      ...this.vehicles, ...this.projectiles
    ];
    for (const object of objects) {
      object.draw();
    }

    // Lo transparente va de último.
    drawClouds(this.clouds, eye);
    this.weather.draw(this.player.pos);
  }

  // Indica si vale la pena dibujar algo que está en pos {x, z} y mide
  // hasta 'size' desde su centro. Descarta lo que tapa la niebla y lo
  // que queda detrás de la cámara.
  canSee(pos, size) {
    const { eye, angle, far } = this.view;
    const dx = pos.x - eye.x;
    const dz = pos.z - eye.z;
    const ahead = dx * sin(angle) - dz * cos(angle);

    return ahead > -size && Math.hypot(dx, dz) < far + size;
  }
}


// Funciones de p5

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  Shaders.setup();

  game = new Game();
  levelManager = new LevelManager();
  state = new StateManager();
}

// Cada estado implementa su propio draw().
function draw() {
  state.current.draw();
}

function keyPressed() {
  state.current.keyPressed(key);

  // Evita que las flechas y la barra espaciadora muevan la página.
  if ([UP_ARROW, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW, 32].includes(keyCode)) {
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}


// State Manager
class StateManager {
  // Transiciones permitidas: estado -> evento -> estado nuevo.
  static transitions = {
    initial: {
      PLAY: (manager) => manager.startLevel(0)
    },
    playing: {
      WIN: () => new WinState(),
      DIE: () => new LoseState(),
      PAUSE: (manager) => new PauseState(manager.current)
    },
    win: {
      NEXT: (manager) => manager.startLevel(manager.level + 1),
      MENU: () => new InitState()
    },
    lose: {
      RETRY: (manager) => manager.startLevel(manager.level)
    },
    pause: {
      // Vuelve a la misma partida, sin cargar el nivel otra vez.
      RESUME: (manager) => manager.current.paused,
      MENU: () => new InitState()
    }
  };

  constructor() {
    this.level = 0;
    this.enter(new InitState());
  }

  // Cambia de estado. Ignora los eventos que el estado no permite.
  change(event) {
    const transition = StateManager.transitions[this.current.name][event];
    if (transition !== undefined) {
      this.enter(transition(this));
    }
  }

  enter(next) {
    this.current = next;
    next.enter();
  }

  startLevel(number) {
    this.level = number;
    game.load(levelManager.getLevel(number));
    return new PlayState();
  }
}


// Estados. Cada uno tiene:
//   enter(): se llama al entrar    draw(): se llama en cada frame
//   keyPressed(key): se llama con cada tecla

class InitState {
  name = "initial";

  enter() {
    // Un nivel quieto sirve de fondo para el menú.
    game.load(levelManager.getLevel(0));
    hideHUD();
    showScreen("Artículo 37",
      "Guía las marchas de la Distrital, la Nacional y la Pedagógica " +
      "hasta la Plaza de Bolívar. Pasa por el lado libre de la calle y " +
      "evita los círculos rojos: ahí va a caer el gas.\n\n" +
      "La lluvia te cansa, pero disipa el gas. En las carpas azules " +
      "recuperas energía. El tapabocas reduce el daño del gas y la " +
      "tanqueta puede empujar a la marcha con agua.\n\n" +
      "WASD o flechas: moverse · SHIFT: correr · P: pausa\n\n" +
      "ESPACIO o J: saltar las barricadas (gasta energía)\n\n" +
      "Artículo 37 de la Constitución de Colombia protege la reunión y " +
      "la manifestación pública pacífica.\n\nENTER para empezar");
  }

  draw() {
    game.draw();
  }

  keyPressed(key) {
    if (key === "Enter") {
      state.change("PLAY");
    }
  }
}

class PlayState {
  name = "playing";

  enter() {
    hideScreen();
  }

  draw() {
    // Se limita dt para que nada salte al volver a la pestaña.
    const result = game.update(min(deltaTime, 50) / 1000);
    game.draw();
    updateHUD(levelManager.getLevel(state.level).name);

    if (result !== undefined) {
      state.change(result);
    }
  }

  keyPressed(key) {
    if (key === "p" || key === "P") {
      state.change("PAUSE");
    } else if (key === " " || key === "j" || key === "J" ||
        keyCode === 32) {
      game.player.jump();
    }
  }
}

class WinState {
  name = "win";

  enter() {
    this.last = levelManager.isLast(state.level);

    if (this.last) {
      showScreen("¡Llegaron las tres marchas!",
        `La Plaza de Bolívar está llena.\nPuntaje: ${game.score}\n\n` +
        "ENTER para volver al menú");
    } else {
      const next = levelManager.getLevel(state.level + 1);
      showScreen("¡Llegaron a la Plaza de Bolívar!",
        "Esta marcha va a esperar a las demás en la plaza.\n\n" +
        `Puntaje: ${game.score}\nSigue: ${next.name}\n\nENTER para continuar`);
    }
  }

  // La plaza sigue celebrando.
  draw() {
    for (const celebrant of game.crowd.celebrants) {
      celebrant.update(min(deltaTime, 50) / 1000);
    }
    game.draw();
  }

  keyPressed(key) {
    if (key === "Enter") {
      state.change(this.last ? "MENU" : "NEXT");
    }
  }
}

class LoseState {
  name = "lose";

  enter() {
    const title = game.player.energy <= 0 ?
      "Te quedaste sin energía" : "La marcha se dispersó";
    showScreen(title, `Puntaje: ${game.score}\n\nENTER para intentarlo otra vez`);
  }

  draw() {
    game.draw();
  }

  keyPressed(key) {
    if (key === "Enter") {
      state.change("RETRY");
    }
  }
}

class PauseState {
  name = "pause";

  // paused: el PlayState al que se vuelve.
  constructor(paused) {
    this.paused = paused;
  }

  enter() {
    showScreen("Pausa", "P: continuar · R: volver al menú");
  }

  draw() {
    game.draw();
  }

  keyPressed(key) {
    if (key === "p" || key === "P") {
      state.change("RESUME");
    }
    if (key === "r" || key === "R") {
      state.change("MENU");
    }
  }
}


// Level Manager: la configuración de cada nivel. Solo maneja datos;
// los objetos los crea cada módulo.
class LevelManager {
  // Una ruta por universidad, de la más corta a la más larga. Son
  // versiones simplificadas. El último punto es la Plaza de Bolívar.
  // clashes: dónde hay enfrentamientos (fracción de la ruta, 0 a 1).
  static ROUTES = [
    {
      name: "Universidad Distrital",
      points: [
        { x: 0, z: 0 }, { x: 150, z: -900 }, { x: -100, z: -1900 },
        { x: 150, z: -2900 }, { x: 0, z: -3900 }
      ],
      clashes: [0.35, 0.7]
    },
    {
      name: "Universidad Nacional",
      points: [
        { x: 0, z: 0 }, { x: 100, z: -1000 }, { x: 500, z: -1900 },
        { x: 1300, z: -2500 }, { x: 1900, z: -3200 },
        { x: 2000, z: -4300 }, { x: 1950, z: -5000 }
      ],
      clashes: [0.3, 0.55, 0.8]
    },
    {
      name: "Universidad Pedagógica",
      points: [
        { x: 0, z: 0 }, { x: -200, z: -1200 }, { x: 150, z: -2400 },
        { x: -150, z: -3600 }, { x: 200, z: -4800 }, { x: 0, z: -6000 },
        { x: 0, z: -6900 }
      ],
      clashes: [0.22, 0.42, 0.62, 0.82]
    }
  ];

  isLast(number) {
    return number === LevelManager.ROUTES.length - 1;
  }

  getLevel(number) {
    const { name, points, clashes } = LevelManager.ROUTES[number];

    // El lado bloqueado se alterna (1 derecha, -1 izquierda).
    const blockedSide = (i) => i % 2 === 0 ? 1 : -1;
    const last = clashes.length - 1;

    return {
      name: name,
      // weather.js (shaders.js también usa env)
      weather: {
        dryTime: 14 - number,      // Segundos.
        rainTime: 8 + number,
        env: {
          sky: [[185, 200, 210], [220, 165, 115], [80, 95, 125]][number],
          toLight: [0.5, -1, 0.4], // Hacia la luz (-y es arriba).
          ambient: [0.45, 0.4, 0.32][number],
          fogNear: 600,
          fogFar: 1900
        }
      },
      // world.js: hay una carpa antes de cada enfrentamiento.
      world: {
        id: number,
        points: points,
        shelters: clashes.map((at) => at - 0.15),
        obstacles: [
          { at: 0.17, lateral: 0, width: 92, height: 38, depth: 24,
            color: [135, 85, 55] },
          { at: 0.51, lateral: number % 2 === 0 ? -18 : 18,
            width: 78, height: 46, depth: 26, color: [80, 105, 120] },
          { at: 0.88, lateral: 0, width: 88, height: 40, depth: 24,
            color: [135, 85, 55] }
        ]
      },
      // player.js
      player: { s: 250 },
      // crowd.js
      crowd: {
        level: number,
        marchers: 20,
        minimum: 8,
        clashes: clashes.map((at, i) => ({
          at: at,
          side: blockedSide(i),
          launchEvery: [3.2, 2.8, 2.4][number] // Segundos.
        }))
      },
      // vehicles.js: una tanqueta después del último enfrentamiento,
      // en el lado que estaba libre.
      vehicles: [{
        at: clashes[last] + 0.05,
        lateral: -80 * blockedSide(last),
        range: 70,
        speed: 60 + 10 * number
      }]
    };
  }
}
