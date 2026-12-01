// Escenario: la calle, los edificios, las carpas y la plaza.
// Es una versión simplificada de Bogotá, no un mapa a escala.

class World {
  // Distancia del centro de la calle a cada andén.
  static HALF_WIDTH = 160;

  // La plaza está al final de la ruta. Para ganar hay que llegar a
  // GOAL_RADIUS del centro.
  static PLAZA_RADIUS = 360;
  static GOAL_RADIUS = 120;

  static SHELTER_RADIUS = 60;

  // config: { id, points, shelters } (ver LevelManager).
  constructor(config) {
    this.route = new Route(config.points);
    this.plaza = this.route.at(this.route.length);
    this.road = this.createRoad(config.id);
    this.buildings = this.createBuildings();

    // Las carpas se alternan a los dos lados de la calle.
    this.shelters = config.shelters.map((fraction, i) =>
      this.route.at(fraction * this.route.length, i % 2 === 0 ? 95 : -95));
  }

  // Malla de la calle: dos vértices (izquierda y derecha) por cada
  // punto de la ruta, unidos con triángulos.
  // p5 guarda cada malla según su gid, por eso cada ruta tiene uno.
  createRoad(id) {
    const route = this.route;

    return new p5.Geometry(1, 1, function () {
      this.gid = "road-" + id;

      route.samples.forEach((sample, i) => {
        for (const side of [-1, 1]) {
          const p = route.at(sample.s, side * World.HALF_WIDTH);
          this.vertices.push(createVector(p.x, 0, p.z));
          this.vertexNormals.push(createVector(0, -1, 0));
          this.uvs.push((side + 1) / 2, sample.s / (2 * World.HALF_WIDTH));
        }

        if (i > 0) {
          const k = 2 * i;
          this.faces.push([k - 2, k - 1, k], [k - 1, k + 1, k]);
        }
      });
    });
  }

  createBuildings() {
    const colors = [
      [165, 95, 70], [190, 120, 85], [205, 195, 175], [150, 150, 155]
    ];
    const buildings = [];
    const end = this.route.length - World.PLAZA_RADIUS - 100;

    for (let s = 0; s < end; s += 190) {
      for (const side of [-1, 1]) {
        const place = this.route.at(s, side * (World.HALF_WIDTH + 100));
        buildings.push({
          ...place,
          w: 140,
          h: random(130, 340),
          d: 170,
          color: random(colors)
        });
      }
    }

    return buildings;
  }

  // Mantiene un círculo dentro de la calle o de la plaza.
  resolve(pos, radius) {
    const road = this.route.nearest(pos);
    const roadExtra = road.dist - (World.HALF_WIDTH - radius);

    const plazaDist = Physics.groundDist(pos, this.plaza);
    const plazaExtra = plazaDist - (World.PLAZA_RADIUS - radius);

    if (roadExtra <= 0 || plazaExtra <= 0) {
      return;
    }

    // Está afuera: vuelve a la zona que tenga más cerca.
    const [center, dist, extra] = roadExtra < plazaExtra ?
      [road, road.dist, roadExtra] :
      [this.plaza, plazaDist, plazaExtra];
    pos.x += (center.x - pos.x) / dist * extra;
    pos.z += (center.z - pos.z) / dist * extra;
  }

  inShelter(pos) {
    return this.shelters.some((shelter) =>
      Physics.groundDist(pos, shelter) < World.SHELTER_RADIUS);
  }

  draw() {
    this.drawGround();

    Shaders.material([100, 100, 106], { pattern: Shaders.TILES, repeat: 4 });
    model(this.road);

    for (const b of this.buildings) {
      if (game.canSee(b, 200)) {
        this.drawBox(b, 0, 0, b.w, b.h, b.d, b.color);
      }
    }

    for (const shelter of this.shelters) {
      if (game.canSee(shelter, 100)) {
        this.drawShelter(shelter);
      }
    }

    if (game.canSee(this.plaza, 800)) {
      this.drawPlaza();
    }

    // TODO: grafitis, árboles, postes, estaciones de TransMilenio...
  }

  // Un piso que sigue al jugador, debajo de la calle.
  drawGround() {
    push();
    translate(game.player.pos.x, 6, game.player.pos.z);
    Shaders.material([112, 122, 100]);
    box(5000, 4, 5000);
    pop();
  }

  // Caja apoyada en el piso. 'place' es {x, z, angle}; (x, z) es la
  // posición de la caja respecto a ese lugar.
  drawBox(place, x, z, w, h, d, rgb) {
    push();
    translate(place.x, 0, place.z);
    rotateY(-place.angle);
    translate(x, -h / 2, z);
    Shaders.material(rgb);
    box(w, h, d);
    pop();
  }

  drawShelter(shelter) {
    for (const x of [-45, 45]) {
      for (const z of [-45, 45]) {
        this.drawBox(shelter, x, z, 4, 70, 4, [230, 230, 230]);
      }
    }

    push();
    translate(shelter.x, -72, shelter.z);
    rotateY(-shelter.angle);
    Shaders.material([45, 130, 190]);
    box(105, 5, 105);
    pop();
  }

  // TODO: reemplazar las cajas por modelos 3D.
  drawPlaza() {
    const p = this.plaza;

    push();
    translate(p.x, -0.5, p.z);
    Shaders.material([175, 165, 150]);
    cylinder(World.PLAZA_RADIUS, 1, 40, 1);
    translate(0, -1, 0);
    Shaders.material([70, 190, 115]);
    cylinder(World.GOAL_RADIUS, 1, 32, 1);
    pop();

    // Monumento en el centro.
    this.drawBox(p, 0, 0, 24, 45, 24, [215, 210, 200]);
    this.drawBox(p, 0, 0, 9, 80, 9, [75, 90, 80]);

    // Fachada con dos torres, al fondo.
    const stone = [205, 185, 145];
    this.drawBox(p, 0, -460, 420, 170, 120, stone);
    this.drawBox(p, -150, -450, 70, 290, 120, stone);
    this.drawBox(p, 150, -450, 70, 290, 120, stone);
  }
}

function createWorld(config) {
  return new World(config);
}
