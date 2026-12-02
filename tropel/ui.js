// Interfaz: textos en HTML sobre el canvas (ver index.html).

// Pantalla completa: menú, pausa, victoria y derrota.
function showScreen(title, text) {
  const screen = document.getElementById("screen");
  screen.querySelector("h1").textContent = title;
  screen.querySelector("p").textContent = text;
  screen.hidden = false;
}

function hideScreen() {
  document.getElementById("screen").hidden = true;
}

// Información durante la partida.
function updateHUD(levelName) {
  const { player, crowd, world, weather } = game;
  const progress = floor(100 * player.place.s / world.route.length);
  const hud = document.getElementById("hud");
  const gas = game.clouds.some((cloud) => cloud.contains(player.pos));
  const obstacleAhead = world.obstacles.some((obstacle) =>
    obstacle.s - player.place.s > 0 &&
    obstacle.s - player.place.s < 260);

  hud.hidden = false;
  hud.querySelector('[data-hud="level"]').textContent = levelName;
  hud.querySelector('[data-hud="weather"]').textContent =
    weather.raining ? "Lluvia" : "Tiempo seco";
  hud.querySelector('[data-hud="energy-value"]').textContent =
    `${ceil(player.energy)} %`;
  hud.querySelector('[data-hud="energy"]').value = player.energy;
  hud.querySelector('[data-hud="crowd"]').textContent =
    `${crowd.active().length} / ${crowd.minimum} mín.`;
  hud.querySelector('[data-hud="route-value"]').textContent = `${progress} %`;
  hud.querySelector('[data-hud="route"]').value = progress;
  hud.querySelector('[data-hud="score"]').textContent = floor(game.score);
  hud.querySelector('[data-hud="gas"]').hidden = !gas;
  hud.querySelector('[data-hud="obstacle"]').hidden = !obstacleAhead;
}

function hideHUD() {
  document.getElementById("hud").hidden = true;
}
