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
    this.trees = this.createTrees();
    this.streetlights = this.createStreetlights();
    this.stations = this.createStations();
    this.obstacles = this.createObstacles(config.obstacles);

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
          side: side,
          w: 140,
          h: random(130, 340),
          d: 170,
          color: random(colors),
          graffiti: random() < 0.35 ?
            random([[220, 95, 65], [70, 145, 115], [225, 185, 70]]) : undefined
        });
      }
    }

    return buildings;
  }

  createStreetlights() {
    const lights = [];
    for (let s = 300; s < this.route.length - World.PLAZA_RADIUS; s += 520) {
      const side = lights.length % 2 === 0 ? 1 : -1;
      lights.push(this.route.at(s, side * (World.HALF_WIDTH + 35)));
    }
    return lights;
  }

  createTrees() {
    const trees = [];
    for (let s = 450; s < this.route.length - World.PLAZA_RADIUS; s += 620) {
      const side = trees.length % 2 === 0 ? 1 : -1;
      trees.push(this.route.at(s, side * (World.HALF_WIDTH + 210)));
    }
    return trees;
  }

  createStations() {
    const stations = [];
    for (let s = 1250; s < this.route.length - World.PLAZA_RADIUS; s += 2300) {
      const side = stations.length % 2 === 0 ? 1 : -1;
      stations.push(this.route.at(s, side * (World.HALF_WIDTH + 70)));
    }
    return stations;
  }

  createObstacles(configs = []) {
    return configs.map((config) => ({
      ...this.route.at(config.at * this.route.length, config.lateral),
      s: config.at * this.route.length,
      lateral: config.lateral,
      width: config.width,
      height: config.height,
      depth: config.depth,
      color: config.color
    }));
  }

  // Normal horizontal a la cara del edificio donde chocó el proyectil.
  projectileNormal(pos) {
    for (const building of this.buildings) {
      if (pos.y < -building.h || pos.y > 0) {
        continue;
      }

      const dx = pos.x - building.x;
      const dz = pos.z - building.z;
      const cos = Math.cos(building.angle);
      const sin = Math.sin(building.angle);
      const x = cos * dx + sin * dz;
      const z = -sin * dx + cos * dz;

      if (Math.abs(x) > building.w / 2 || Math.abs(z) > building.d / 2) {
        continue;
      }

      const toX = building.w / 2 - Math.abs(x);
      const toZ = building.d / 2 - Math.abs(z);
      if (toX < toZ) {
        const side = x < 0 ? -1 : 1;
        return { x: cos * side, z: sin * side };
      }

      const side = z < 0 ? -1 : 1;
      return { x: -sin * side, z: cos * side };
    }
    return undefined;
  }

  // Mantiene un círculo dentro de la calle o de la plaza.
  resolve(pos, radius, jumpHeight = 0) {
    const road = this.route.nearest(pos);
    const roadExtra = road.dist - (World.HALF_WIDTH - radius);

    const plazaDist = Physics.groundDist(pos, this.plaza);
    const plazaExtra = plazaDist - (World.PLAZA_RADIUS - radius);

    if (roadExtra > 0 && plazaExtra > 0) {
      // Está afuera: vuelve a la zona que tenga más cerca.
      const [center, dist, extra] = roadExtra < plazaExtra ?
        [road, road.dist, roadExtra] :
        [this.plaza, plazaDist, plazaExtra];
      pos.x += (center.x - pos.x) / dist * extra;
      pos.z += (center.z - pos.z) / dist * extra;
    }

    for (const obstacle of this.obstacles) {
      if (jumpHeight >= obstacle.height + 5) {
        continue;
      }

      const dx = pos.x - obstacle.x;
      const dz = pos.z - obstacle.z;
      const cos = Math.cos(obstacle.angle);
      const sin = Math.sin(obstacle.angle);
      const localX = cos * dx + sin * dz;
      const localZ = -sin * dx + cos * dz;
      const closestX = constrain(localX, -obstacle.width / 2, obstacle.width / 2);
      const closestZ = constrain(localZ, -obstacle.depth / 2, obstacle.depth / 2);
      let pushX = localX - closestX;
      let pushZ = localZ - closestZ;
      const distance = Math.hypot(pushX, pushZ);

      if (distance >= radius) {
        continue;
      }

      if (distance > 0) {
        const scale = (radius - distance) / distance;
        pushX *= scale;
        pushZ *= scale;
      } else if (obstacle.width / 2 - Math.abs(localX) <
          obstacle.depth / 2 - Math.abs(localZ)) {
        pushX = (localX < 0 ? -1 : 1) *
          (radius + obstacle.width / 2 - Math.abs(localX));
      } else {
        pushZ = (localZ < 0 ? -1 : 1) *
          (radius + obstacle.depth / 2 - Math.abs(localZ));
      }

      pos.x += cos * pushX - sin * pushZ;
      pos.z += sin * pushX + cos * pushZ;
    }
  }

  inShelter(pos) {
    return this.shelters.some((shelter) =>
      Physics.groundDist(pos, shelter) < World.SHELTER_RADIUS);
  }

  draw() {
    this.drawGround();

    Shaders.material([85, 88, 94], { pattern: Shaders.ASPHALT, repeat: 24 });
    model(this.road);

    for (const b of this.buildings) {
      if (game.canSee(b, 200)) {
        this.drawBox(b, 0, 0, b.w, b.h, b.d, b.color);
        if (b.graffiti !== undefined) {
          this.drawBox(b, -b.side * (b.w / 2 + 1), 0,
            2, 35, 48, b.graffiti);
        }
      }
    }

    for (const tree of this.trees) {
      if (game.canSee(tree, 100)) {
        this.drawTree(tree);
      }
    }

    for (const light of this.streetlights) {
      if (game.canSee(light, 180)) {
        this.drawBox(light, 0, 0, 5, 135, 5, [70, 72, 75]);
        this.drawBox(light, 0, -5, 34, 5, 5, [70, 72, 75]);
        this.drawBox(light, 15, -5, 12, 4, 12, [235, 205, 125]);
      }
    }

    for (const station of this.stations) {
      if (game.canSee(station, 120)) {
        this.drawStation(station);
      }
    }

    for (const obstacle of this.obstacles) {
      if (game.canSee(obstacle, 100)) {
        this.drawObstacle(obstacle);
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

  drawTree(tree) {
    this.drawBox(tree, 0, 0, 14, 75, 14, [105, 75, 50]);
    push();
    translate(tree.x, -100, tree.z);
    Shaders.material([65, 125, 75]);
    sphere(38, 10, 8);
    pop();
  }

  drawStation(station) {
    this.drawBox(station, 0, 0, 110, 5, 50, [115, 115, 120]);
    this.drawBox(station, 0, 0, 125, 5, 60, [185, 45, 45]);
    for (const x of [-55, 55]) {
      this.drawBox(station, x, 0, 5, 45, 5, [70, 75, 80]);
    }
  }

  drawObstacle(obstacle) {
    this.drawBox(obstacle, 0, 0, obstacle.width,
      obstacle.height, obstacle.depth, obstacle.color);
    push();
    translate(obstacle.x, 0, obstacle.z);
    rotateY(-obstacle.angle);
    translate(0, -obstacle.height * 0.25, 0);
    Shaders.material([240, 205, 95]);
    box(obstacle.width * 0.78, 5, obstacle.depth + 2);
    pop();

    for (const x of [-obstacle.width * 0.3, obstacle.width * 0.3]) {
      push();
      translate(obstacle.x, 0, obstacle.z);
      rotateY(-obstacle.angle);
      translate(x, -obstacle.height / 2, 0);
      Shaders.material([45, 50, 55]);
      box(7, obstacle.height - 8, obstacle.depth + 4);
      pop();
    }
  }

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
