/** Adapted from the user-supplied Originkit One Solid Glass shader. The studio
 * strips and internal refraction are evaluated on each existing physics body,
 * rather than replacing the hero's scene, background, clock, or interaction. */
export const heroGlassVertex = `
  varying vec3 vLocalPosition;
  varying vec3 vLocalNormal;
  void main() {
    vLocalPosition = position;
    vLocalNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const heroGlassFragment = `
  #ifndef GLASS_BOUNCES
  #define GLASS_BOUNCES 3
  #endif
  uniform mat4 modelMatrix;
  uniform vec3 uLocalCamera;
  uniform vec3 uAccent;
  varying vec3 vLocalPosition;
  varying vec3 vLocalNormal;

  float sdBox(vec3 p) {
    vec3 q = abs(p) - vec3(0.69);
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.11;
  }
  vec3 boxNormal(vec3 p) {
    const float e = 0.0012;
    const vec2 k = vec2(1.0, -1.0);
    return normalize(k.xyy * sdBox(p + k.xyy * e) + k.yyx * sdBox(p + k.yyx * e)
      + k.yxy * sdBox(p + k.yxy * e) + k.xxx * sdBox(p + k.xxx * e));
  }
  vec2 slab(vec3 o, vec3 d) {
    vec3 dd = mix(d, vec3(0.000001), step(abs(d), vec3(0.000001)));
    vec3 a = (vec3(-0.8) - o) / dd;
    vec3 b = (vec3(0.8) - o) / dd;
    vec3 nearT = min(a, b), farT = max(a, b);
    return vec2(max(max(nearT.x, nearT.y), nearT.z), min(min(farT.x, farT.y), farT.z));
  }
  float strip(vec2 p, vec2 center, vec2 halfSize) {
    vec2 q = abs(p - center) - halfSize;
    return (1.0 - smoothstep(-0.02, 0.02, q.x)) * (1.0 - smoothstep(-0.02, 0.02, q.y));
  }
  vec3 environment(vec3 d) {
    vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)));
    vec3 light = vec3(0.0);
    light += uAccent * strip(a, vec2(0.05, 0.78), vec2(0.6, 0.16));
    light += vec3(0.91, 0.85, 0.44) * strip(a, vec2(-0.82, 0.12), vec2(0.13, 0.42));
    light += vec3(0.88, 0.25, 0.48) * strip(a, vec2(0.84, -0.02), vec2(0.12, 0.46));
    light += vec3(0.67, 0.69, 0.87) * strip(a, vec2(0.3, -0.78), vec2(0.5, 0.14));
    light += vec3(0.5, 0.88, 0.78) * strip(a, vec2(-0.4, -0.58), vec2(0.11, 0.13));
    light += vec3(0.58, 0.48, 0.65) * strip(a, vec2(1.25, -0.55), vec2(0.16, 0.12));
    light += vec3(0.95) * strip(a, vec2(1.65, 0.35), vec2(0.07, 0.6));
    light += vec3(0.95) * strip(a, vec2(-1.7, -0.25), vec2(0.06, 0.5));
    light += vec3(0.76) * strip(a, vec2(2.6, 0.55), vec2(0.3, 0.06));
    light += uAccent * strip(a, vec2(-2.65, -0.4), vec2(0.28, 0.08));
    light += vec3(0.64, 0.60, 0.31) * strip(a, vec2(-1.3, 0.75), vec2(0.18, 0.1));
    light += vec3(0.70, 0.20, 0.38) * strip(a, vec2(2.2, -0.6), vec2(0.15, 0.1));
    float smoke = smoothstep(0.35, 1.3, abs(a.x)) * (1.0 - abs(a.y) * 0.63);
    // Preset background as an environment reflection only; the actual stage
    // background remains unchanged and continues to show through the glass.
    return vec3(21.0, 22.0, 29.0) / 255.0 + light + 0.25 * smoke * vec3(0.25, 0.29, 0.35);
  }
  vec3 worldDirection(vec3 d) { return normalize(mat3(modelMatrix) * d); }
  float schlick(float c) { return 0.04 + 0.96 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
  void main() {
    vec3 d = normalize(vLocalPosition - uLocalCamera);
    vec3 n = normalize(vLocalNormal);
    float f = schlick(dot(-d, n));
    vec3 col = environment(worldDirection(reflect(d, n))) * f;
    vec3 rd = refract(d, n, 1.0 / 1.5);
    vec3 throughput = vec3(1.0 - f) * vec3(0.957, 0.965, 1.0);
    vec3 p = vLocalPosition - n * 0.002;
    for (int b = 0; b < GLASS_BOUNCES; b++) {
      vec3 q = p + rd * max(slab(p, rd).y, 0.0);
      for (int i = 0; i < 12; i++) {
        float distanceToSurface = sdBox(q);
        if (distanceToSurface < 0.0004) break;
        q -= rd * distanceToSurface;
      }
      vec3 n2 = boxNormal(q);
      vec3 green = refract(rd, -n2, 1.5);
      if (dot(green, green) > 0.5) {
        vec3 red = refract(rd, -n2, 1.47);
        vec3 blue = refract(rd, -n2, 1.53);
        float fe = schlick(dot(green, n2));
        vec3 spectrum = vec3(dot(red, red) > 0.5 ? environment(worldDirection(red)).r : 0.0,
          environment(worldDirection(green)).g,
          dot(blue, blue) > 0.5 ? environment(worldDirection(blue)).b : 0.0);
        col += throughput * (1.0 - fe) * spectrum;
        throughput *= min(fe * 2.5, 1.0) * vec3(0.957, 0.965, 1.0);
      } else throughput *= vec3(0.957, 0.965, 1.0);
      rd = reflect(rd, -n2);
      p = q - n2 * 0.002;
    }
    vec3 over = max(col - vec3(0.8), 0.0);
    col = min(col, vec3(0.8)) + 0.15 * (1.0 - exp(-over / 0.15));
    // Dark smoked glass keeps a subtle view of the layers behind it while
    // retaining the sharp colored highlights of the supplied reference.
    float reflection = max(max(col.r, col.g), col.b);
    float opacity = clamp(0.75 + f * 0.25 + reflection * 0.10, 0.75, 0.94);
    vec3 glassLight = col * 0.70;
    gl_FragColor = vec4(clamp(glassLight / opacity, 0.0, 1.0), opacity);
  }
`;
