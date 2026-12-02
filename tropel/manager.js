// Reglas: energía, marcha, choques, victoria y derrota.

const RULES = {
  // Cambios en la energía del jugador, por segundo.
  GAS: -18,
  TANQUETA: -30,
  RAIN: -3,
  RUN: -3,
  REST: 3,                       // Si no llueve ni está corriendo.
  SHELTER: 12,

  // Cambios en la paciencia de los marchantes, por segundo.
  // La lluvia no los afecta (por ahora).
  MARCHER_GAS: -40,
  MARCHER_TANQUETA: -80,
  MARCHER_REST: 10
};

// Aplica las reglas de un frame.
// Devuelve "WIN", "DIE" o undefined si la partida sigue.
function applyRules(dt) {
  game.elapsed += dt;
  resolveContacts(dt);
  game.player.updatePlace();
  updateEnergy(dt);
  updateMarch(dt);

  const active = game.crowd.active().length;
  const distance = max(0, game.player.place.s - game.scoreDistance);
  game.scoreDistance = max(game.scoreDistance, game.player.place.s);
  game.score += distance * 0.25 + active * dt;

  if (game.player.energy <= 0 ||
      active < game.crowd.minimum) {
    return "DIE";
  }
  if (hasArrived()) {
    game.score = max(0, floor(game.score + game.player.energy * 10 +
      active * 100 - game.elapsed * 2));
    return "WIN";
  }
  return undefined;
}

// El ESMAD y la tanqueta no dejan pasar al jugador ni a la marcha.
function resolveContacts(dt) {
  const player = game.player;
  const esmad = game.crowd.clashes.flatMap((clash) => clash.esmad);

  for (const person of [player, ...game.crowd.marchers]) {
    for (const agent of esmad) {
      Physics.pushOutOfCircle(person.pos, agent.pos, 2 * Person.RADIUS);
    }

    for (const vehicle of game.vehicles) {
      const hit = Physics.pushOutOfCircle(
        person.pos, vehicle.pos, Person.RADIUS + Tanqueta.RADIUS);

      if (hit && person === player) {
        player.energy += RULES.TANQUETA * dt;
      } else if (hit) {
        person.patience += RULES.MARCHER_TANQUETA * dt;
      }
    }

    for (const vehicle of game.vehicles) {
      for (const drop of vehicle.spray) {
        if (drop.pos.y > -65) {
          Physics.pushOutOfCircle(person.pos, drop.pos, Person.RADIUS + 5);
        }
      }
    }

    game.world.resolve(person.pos, Person.RADIUS, person.hop || 0);
  }

  const marchers = game.crowd.active();
  for (let i = 0; i < marchers.length; i++) {
    for (let j = i + 1; j < marchers.length; j++) {
      Physics.separateCircles(
        marchers[i].pos, marchers[j].pos, 2 * Person.RADIUS);
    }
    game.world.resolve(marchers[i].pos, Person.RADIUS, marchers[i].hop);
  }
}

// Varias nubes juntas hacen el mismo daño que una.
function inGas(pos) {
  return game.clouds.some((cloud) => cloud.contains(pos));
}

function updateEnergy(dt) {
  const player = game.player;
  const rain = game.weather.rain;
  let change = 0;

  if (game.world.inShelter(player.pos)) {
    change += RULES.SHELTER;
  } else if (rain > 0) {
    change += RULES.RAIN * rain;
  } else if (!player.running) {
    change += RULES.REST;
  }

  if (player.running) {
    change += RULES.RUN;
  }
  if (inGas(player.pos)) {
    change += RULES.GAS * (player.hasMask ? 0.65 : 1);
  }

  player.energy = constrain(
    player.energy + change * dt, 0, Player.MAX_ENERGY);
}

// Quien se queda sin paciencia se va de la marcha.
function updateMarch(dt) {
  for (const marcher of game.crowd.active()) {
    const change = inGas(marcher.pos) ?
      RULES.MARCHER_GAS : RULES.MARCHER_REST;

    marcher.patience = min(
      marcher.patience + change * dt, Marcher.MAX_PATIENCE);
    marcher.leaving = marcher.patience <= 0;
  }
}

// Hay que llegar al centro de la plaza con suficientes personas.
function hasArrived() {
  const plaza = game.world.plaza;
  const arrived = game.crowd.active().filter((marcher) =>
    Physics.groundDist(marcher.pos, plaza) < World.PLAZA_RADIUS);

  return Physics.groundDist(game.player.pos, plaza) < World.GOAL_RADIUS &&
    arrived.length >= game.crowd.minimum;
}
