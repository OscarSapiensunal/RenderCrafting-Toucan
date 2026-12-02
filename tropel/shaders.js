// Shaders: iluminación, niebla y texturas procedurales.
//
// Todo el juego se dibuja con un solo shader. Desde cualquier draw():
//   Shaders.material([r, g, b]);               // color liso, 0 a 255
//   Shaders.material([r, g, b], { pattern: Shaders.TILES, repeat: 20 });
//   box(40);
//
// Importante: no usar lights() ni texture() de p5, porque p5 cambiaría
// este shader por el suyo. La luz se calcula aquí.
//
// Opciones de material():
//   pattern: patrón procedural    repeat: cuántas veces se repite
//   alpha: opacidad, 0 a 255      unlit: true para no calcular luz
//     (necesario en figuras sin normales, como beginShape())

class Shaders {
  // Patrones procedurales (uPattern en el fragment shader).
  static PLAIN = 0;
  static TILES = 1;
  static BRICK = 2;
  static GRASS = 3;
  static ASPHALT = 4;

  static scene = undefined;

  static setup() {
    Shaders.scene = createShader(sceneVert, sceneFrag);
  }

  // Se llama una vez por frame, después de camera().
  // eye y target son los mismos puntos que recibió la cámara.
  static begin(eye, target, env) {
    const sh = Shaders.scene;
    shader(sh);
    noStroke();

    // Las normales están en el espacio de la cámara, así que la
    // dirección de la luz también se pasa a ese espacio.
    const zAxis = p5.Vector.sub(eye, target).normalize();
    const xAxis = createVector(0, 1, 0).cross(zAxis).normalize();
    const yAxis = zAxis.cross(xAxis);
    const toLight = createVector(...env.toLight).normalize();

    sh.setUniform("uToLight", [
      xAxis.dot(toLight), yAxis.dot(toLight), zAxis.dot(toLight)
    ]);
    sh.setUniform("uAmbient", env.ambient);
    sh.setUniform("uFogColor", env.sky.map((c) => c / 255));
    sh.setUniform("uFogNear", env.fogNear);
    sh.setUniform("uFogFar", env.fogFar);
    sh.setUniform("uWetness", env.wetness);

    const vehicle = game.vehicles[0];
    if (vehicle === undefined) {
      sh.setUniform("uPointStrength", 0);
    } else {
      const light = createVector(vehicle.pos.x - eye.x,
        vehicle.pos.y - 85 - eye.y, vehicle.pos.z - eye.z);
      sh.setUniform("uPointPos", [
        xAxis.dot(light), yAxis.dot(light), zAxis.dot(light)
      ]);
      sh.setUniform("uPointStrength", 0.7);
    }
  }

  static material(rgb, options = {}) {
    const {
      pattern = Shaders.PLAIN, repeat = 1, alpha = 255, unlit = false
    } = options;

    Shaders.scene.setUniform("uPattern", pattern);
    Shaders.scene.setUniform("uRepeat", repeat);
    Shaders.scene.setUniform("uUnlit", unlit ? 1 : 0);
    fill(rgb[0], rgb[1], rgb[2], alpha);
  }
}

const sceneVert = `
  precision highp float;

  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec2 aTexCoord;

  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;
  uniform mat3 uNormalMatrix;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vTexCoord;

  void main() {
    vec4 viewPos = uModelViewMatrix * vec4(aPosition, 1.0);
    vViewPos = viewPos.xyz;
    vNormal = uNormalMatrix * aNormal;
    vTexCoord = aTexCoord;
    gl_Position = uProjectionMatrix * viewPos;
  }
`;

const sceneFrag = `
  precision highp float;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vTexCoord;

  uniform vec4 uMaterialColor;   // Lo llena fill()
  uniform vec3 uToLight;
  uniform float uAmbient;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uPattern;
  uniform float uRepeat;
  uniform float uUnlit;
  uniform float uWetness;
  uniform vec3 uPointPos;
  uniform float uPointStrength;

  // Baldosas: oscurece las juntas de una cuadrícula.
  float tiles(vec2 uv) {
    vec2 cell = fract(uv);
    vec2 inside = step(vec2(0.04), cell);
    return mix(0.75, 1.0, inside.x * inside.y);
  }

  float bricks(vec2 uv) {
    uv.y *= 2.0;
    uv.x += step(1.0, mod(floor(uv.y), 2.0)) * 0.5;
    vec2 cell = fract(uv);
    return mix(0.65, 1.0,
      step(0.035, cell.x) * step(0.06, cell.y));
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float grass(vec2 uv) {
    return 0.86 + hash(floor(uv * 18.0)) * 0.14;
  }

  float asphalt(vec2 uv) {
    return 0.88 + hash(floor(uv * 45.0)) * 0.12;
  }

  void main() {
    vec3 base = uMaterialColor.rgb;

    vec2 uv = vTexCoord * uRepeat;
    if (uPattern > 0.5 && uPattern < 1.5) {
      base *= tiles(uv);
    } else if (uPattern > 1.5 && uPattern < 2.5) {
      base *= bricks(uv);
    } else if (uPattern > 2.5 && uPattern < 3.5) {
      base *= grass(uv);
    } else if (uPattern > 3.5) {
      base *= asphalt(uv);
    }

    // Luz ambiental + difusa (Lambert).
    vec3 normal = normalize(vNormal);
    float diffuse = max(dot(normal, uToLight), 0.0);
    vec3 lit = base * (uAmbient + (1.0 - uAmbient) * diffuse);

    vec3 viewDir = normalize(-vViewPos);
    vec3 halfwayDir = normalize(uToLight + viewDir);
    float specular = pow(max(dot(normal, halfwayDir), 0.0), 28.0);
    lit += vec3(specular * uWetness * 0.35);

    vec3 pointDelta = uPointPos - vViewPos;
    float pointDistance = length(pointDelta);
    vec3 pointDir = normalize(pointDelta);
    float pointDiffuse = max(dot(normal, pointDir), 0.0);
    float attenuation = 1.0 / (1.0 + pointDistance * pointDistance / 700000.0);
    lit += base * pointDiffuse * attenuation * uPointStrength * 0.5;
    lit += vec3(pow(max(dot(normal, normalize(pointDir + viewDir)), 0.0), 20.0) *
      attenuation * uPointStrength * 0.25);

    if (uUnlit > 0.5) {
      lit = base;
    }

    // Niebla según la distancia a la cámara.
    float fog = smoothstep(uFogNear, uFogFar, length(vViewPos));
    gl_FragColor = vec4(mix(lit, uFogColor, fog), uMaterialColor.a);
  }
`;
