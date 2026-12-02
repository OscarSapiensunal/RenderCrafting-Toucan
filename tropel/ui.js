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

  hud.hidden = false;
  hud.innerHTML = "";

  const status = document.createElement("div");
  status.textContent = [
    levelName,
    `Energía: ${ceil(player.energy)} %`,
    `Marcha: ${crowd.active().length}/${crowd.minimum} mín.`,
    `Ruta: ${progress} %`,
    `Puntaje: ${floor(game.score)}`,
    weather.raining ? "Lluvia" : "Sin lluvia",
    gas ? "¡Gas cerca!" : "",
    "P: pausa"
  ].filter(Boolean).join(" · ");

  const energy = document.createElement("progress");
  energy.max = Player.MAX_ENERGY;
  energy.value = player.energy;
  energy.setAttribute("aria-label", "Energía");

  const route = document.createElement("progress");
  route.max = 100;
  route.value = progress;
  route.setAttribute("aria-label", "Progreso de la ruta");

  hud.append(status, energy, document.createTextNode(" Energía "), route,
    document.createTextNode(" Ruta"));
}

function hideHUD() {
  document.getElementById("hud").hidden = true;
}
