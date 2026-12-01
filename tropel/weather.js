// Clima: ratos secos y aguaceros.
//
// La lluvia quita energía a quien no esté en una carpa, pero hace
// que el gas se disipe más rápido (ver manager.js y effects.js).

class Weather {
  // Segundos que tarda en empezar o en parar de llover.
  static FADE = 3;

  // Volumen de lluvia alrededor del jugador.
  static DROPS = 350;
  static AREA = 700;
  static HEIGHT = 400;
  static FALL_SPEED = 700;

  // Ambiente cuando llueve por completo.
  static STORM = {
    sky: [95, 105, 118],
    ambient: 0.6,
    fogNear: 200,
    fogFar: 1300
  };

  // config: { dryTime, rainTime, env } (ver LevelManager).
  constructor(config) {
    this.config = config;
    this.raining = false;
    this.timer = config.dryTime;

    // Intensidad de la lluvia, de 0 a 1.
    this.rain = 0;

    // Gotas: posición dentro del volumen (que sigue al jugador).
    this.drops = [];
    for (let i = 0; i < Weather.DROPS; i++) {
      this.drops.push({
        x: random(Weather.AREA),
        y: random(Weather.HEIGHT),
        z: random(Weather.AREA)
      });
    }
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.raining = !this.raining;
      this.timer = this.raining ? this.config.rainTime : this.config.dryTime;
    }

    const change = (this.raining ? 1 : -1) * dt / Weather.FADE;
    this.rain = constrain(this.rain + change, 0, 1);

    for (const drop of this.drops) {
      drop.y = (drop.y + Weather.FALL_SPEED * dt) % Weather.HEIGHT;
    }

    // TODO: viento (que también mueva el gas), truenos y charcos.
  }

  // Mezcla el ambiente seco con el de lluvia.
  getEnvironment() {
    const dry = this.config.env;
    const wet = Weather.STORM;
    const mix = (key) => lerp(dry[key], wet[key], this.rain);

    return {
      toLight: dry.toLight,
      sky: dry.sky.map((c, i) => lerp(c, wet.sky[i], this.rain)),
      ambient: mix("ambient"),
      fogNear: mix("fogNear"),
      fogFar: mix("fogFar")
    };
  }

  // Todas las gotas se dibujan en una sola figura porque dibujar
  // cada una por separado sería muy lento.
  draw(center) {
    const count = floor(this.drops.length * this.rain);
    if (count === 0) {
      return;
    }

    // Las gotas están fijas en el mundo: cuando el jugador avanza, las
    // que quedan atrás reaparecen adelante.
    const half = Weather.AREA / 2;
    const wrap = (value, c) => {
      const offset = (value - c + half) % Weather.AREA;
      return c - half + (offset + Weather.AREA) % Weather.AREA;
    };

    Shaders.material([205, 220, 240], { alpha: 150, unlit: true });
    beginShape(TRIANGLES);
    for (let i = 0; i < count; i++) {
      const drop = this.drops[i];
      const x = wrap(drop.x, center.x);
      const z = wrap(drop.z, center.z);
      const y = drop.y - Weather.HEIGHT;

      vertex(x - 0.6, y, z);
      vertex(x + 0.6, y, z + 0.6);
      vertex(x, y + 16, z);
    }
    endShape();
  }
}

function createWeather(config) {
  return new Weather(config);
}
