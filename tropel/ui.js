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
// TODO: barras, minimapa de la ruta, aviso al entrar al gas...
function updateHUD(levelName) {
  const { player, crowd, world, weather } = game;
  const progress = floor(100 * player.place.s / world.route.length);
  const hud = document.getElementById("hud");

  hud.hidden = false;
  hud.textContent = [
    levelName,
    `Energía: ${ceil(player.energy)}`,
    `Marcha: ${crowd.active().length} (mínimo ${crowd.minimum})`,
    `Ruta: ${progress} %`,
    weather.raining ? "Lluvia" : "Sin lluvia",
    "P: pausa"
  ].join(" · ");
}

function hideHUD() {
  document.getElementById("hud").hidden = true;
}
