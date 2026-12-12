// Shaders for the one stage canvas (WebGL2, highp, premultiplied alpha). Section 6 of the spec.
// Couple pass: a hard-threshold outfit change that starts at the joined hands. Every cloth pixel is outfit A, a
// thin brass band, or outfit B; never a ghosted mix. Skin, ivory and gold (same in both looks, at most a different
// grade) shift tone in one soft wave instead, and never catch the brass. World pass: the incoming ceremony world
// opens from behind the couple through its craft pattern. Sparks: haldi and kumkum flecks thrown off the front
// (tiers 1 and 2).

export const QUAD_VS = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uRect;     // x, y, w, h in CSS px (top-left origin)
uniform vec2 uView;     // canvas size in CSS px
uniform vec2 uVRange;   // v at the top and the bottom of the drawn rect
out vec2 vUv;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 px = uRect.xy + c * uRect.zw;
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
  vUv = vec2(c.x, mix(uVRange.x, uVRange.y, c.y));
}`

export const COUPLE_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uNoise;
uniform float uP;        // change progress (smootherstep applied)
uniform float uMorph;    // 1 while A and B are different looks
uniform vec2 uHands;     // uv of the joined hands
uniform float uAspect;   // box width / height
uniform float uDMax;     // farthest painted corner from the hands (box heights)
uniform float uBandPx;   // brass core half-width, device px
uniform float uGlowK;
uniform vec3 uBrass;
uniform vec3 uGlowC;     // the warm light either side of the edge (lighter than the brass)
uniform vec3 uRim;
uniform float uRimK;
uniform float uRimLow;
uniform vec3 uTint;
uniform float uTintK;
uniform vec3 uShadowC;
uniform float uShadowK;
uniform float uFeet;
in vec2 vUv;
out vec4 o;

// When this pixel changes: 74% distance from the hands, 26% streaky brush noise (25 degrees, stretched 2 x 9).
// (Wow pass: was 62 / 38, which scattered the streaks over most of the cloth at once; now the change reads as one
// wave travelling out from the joined hands, still brush-streaked at its edge.)
float when(vec2 uv) {
  float d = length((uv - uHands) * vec2(uAspect, 1.0)) / uDMax;
  vec2 r = mat2(0.906, -0.423, 0.423, 0.906) * uv;
  return clamp(0.74 * d + 0.26 * texture(uNoise, r * vec2(2.0, 9.0)).r, 0.0, 1.0);
}

// How much the cloth itself changed here (0 = same dye, 1 = new dye), independent of brightness: hue and
// saturation relative to lightness, plus a large change of value or of the silhouette. A look graded darker,
// cooler or warmer as a whole (a night or a morning take) moves skin, ivory and gold only in tone, so they stay
// out of the hard front and never catch the brass. Measured on the stand-ins: unchanged pixels <= 0.093,
// changed cloth >= 0.235.
float clothOf(vec4 a, vec4 b) {
  vec3 ca = a.rgb / max(a.a, 1e-3);
  vec3 cb = b.rgb / max(b.a, 1e-3);
  float la = dot(ca, vec3(0.299, 0.587, 0.114));
  float lb = dot(cb, vec3(0.299, 0.587, 0.114));
  float chroma = length((ca - la) / (la + 0.08) - (cb - lb) / (lb + 0.08));
  float both = smoothstep(0.05, 0.3, min(a.a, b.a));
  float dye = max(smoothstep(0.12, 0.22, chroma), smoothstep(0.22, 0.4, abs(la - lb)));
  return max(both * dye, smoothstep(0.15, 0.5, abs(a.a - b.a)));
}

void main() {
  vec2 uv = vUv;
  vec4 c = vec4(0.0);
  if (uv.y <= 1.0) {
    vec4 a = texture(uA, uv);
    vec4 b = texture(uB, uv);
    float soft;
    if (uMorph > 0.5) {
      float t = when(uv);
      float e = uP * 1.04 - 0.02;
      float s = t - e;
      float px = max(fwidth(t), 1e-4);
      float hard = 1.0 - smoothstep(-px, px, s);       // 1 behind the front: outfit B
      // Where only the tone differs (skin, ivory, gold under a different grade), the same picture shifts tone in
      // one soft wave from the hands instead: no streaks on faces, and no double image, since A and B show the
      // same thing there. 0 at p = 0 and 1 at p = 1 everywhere, so rest frames stay exact.
      float dist = clamp(length((uv - uHands) * vec2(uAspect, 1.0)) / uDMax, 0.0, 1.0);
      float tone = smoothstep(0.0, 1.0, uP * 1.6 - dist * 0.6);
      float cloth = clothOf(a, b);
      float k = mix(tone, hard, cloth);
      c = mix(a, b, k);                                 // colour and alpha switch together
      float paint = max(a.a, b.a);
      float core = 1.0 - smoothstep(0.0, uBandPx * px, abs(s));
      float after = (s < 0.0 ? exp(s / (6.0 * px)) : 0.0) * 0.28 * (1.0 - smoothstep(0.92, 1.0, uP));
      float k2 = cloth * paint * uGlowK * smoothstep(0.0, 0.015, uP) * (1.0 - smoothstep(0.985, 1.0, uP));
      // A soft glow either side of the front, wider behind it: the edge reads as warm light passing through the
      // cloth rather than a drawn line. Cloth only (k2), so faces, hands and ivory never glow.
      float wide = exp(-abs(s) / ((s < 0.0 ? 16.0 : 6.0) * px));
      // The core is brass itself (mixed in, so it never blows out to white on light cloth); the afterglow is light.
      c.rgb = mix(c.rgb, uBrass * c.a, clamp(core * k2, 0.0, 1.0) * 0.92);
      c.rgb += uBrass * (after * k2 * 0.55) + uGlowC * (wide * k2 * 0.26 * c.a);
      soft = mix(textureLod(uA, uv, 4.5).a, textureLod(uB, uv, 4.5).a, k);
    } else {
      c = b;
      soft = textureLod(uB, uv, 4.5).a;
    }
    // Seat the cutout in its world: a rim from a low mip of the alpha, and a tint of at most 6%.
    float rim = clamp(c.a - soft, 0.0, 1.0) * 1.7;
    rim *= mix(1.0, smoothstep(0.45, 0.98, uv.y) * 1.6, uRimLow);
    c.rgb += uRim * (rim * uRimK * c.a);
    c.rgb = mix(c.rgb, uTint * c.a, uTintK);
  }
  // Soft elliptical contact shadow under the feet (FULL and COVER shots only).
  vec2 sd = (uv - vec2(uHands.x, uFeet)) / vec2(0.30, 0.024);
  float sh = (1.0 - smoothstep(0.15, 1.0, length(sd))) * uShadowK;
  o = c + vec4(uShadowC * sh, sh) * (1.0 - c.a);
}`

export const WORLD_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

export const WORLD_FS = /* glsl */ `#version 300 es
precision highp float;
uniform float uDpr;
uniform float uCanvasH;  // device px
uniform vec2 uHands;     // CSS px
uniform float uFront;    // 0..1, 1 covers the farthest corner
uniform int uPattern;    // 0 jaali, 1 bandhani, 2 torn paper, 3 gharchola grid
uniform float uCell;
uniform float uSeed;
uniform float uQuant;    // bandhani: open times quantised to this many beats
uniform float uDMax;     // CSS px from the hands to the farthest corner
uniform vec3 uField;
uniform vec3 uLine;
uniform vec3 uShade;
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + uSeed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return v;
}
// Open time of a cell whose centre is at q (CSS px from the hands): distance plus a seeded jitter, capped so
// every cell is fully open when the front reaches 1.
float openAt(vec2 q, vec2 id, float jitter) {
  return clamp(clamp(length(q) / uDMax, 0.0, 1.0) * 0.86 + (hash(id) - 0.5) * jitter, 0.0, 0.88);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvasH - gl_FragCoord.y) / uDpr;
  vec2 q = p - uHands;
  float fill = 0.0;
  vec4 extra = vec4(0.0);

  if (uPattern == 0) {
    // Jaali: a 44 px diamond lattice; each diamond opens from its centre to 1.06x as the front passes it.
    float side = uCell * 0.70710678;
    vec2 r = mat2(0.70710678, 0.70710678, -0.70710678, 0.70710678) * q / side;
    vec2 id = floor(r + 0.5);
    vec2 f = r - id;
    float d = max(abs(f.x), abs(f.y)) * 2.0;
    vec2 c = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678) * (id * side);
    float k = clamp((uFront - openAt(c, id, 0.16)) / 0.12, 0.0, 1.0) * 1.08;
    float aa = fwidth(d) * 0.75;
    fill = k > 0.0 ? 1.0 - smoothstep(k - aa, k + aa, d) : 0.0;
    // a thin light lip on diamonds still opening
    float lip = (1.0 - smoothstep(0.0, aa * 3.0, abs(d - k))) * step(k, 1.0) * 0.55;
    extra = vec4(uLine, 1.0) * lip * (1.0 - fill) * step(0.001, k);
  } else if (uPattern == 1) {
    // Bandhani: 28 px cells of four dots at +-7 px; dots grow to an 11 px radius and merge. Open times are
    // quantised to beats, so clusters come on like lights at nightfall.
    vec2 g = q / uCell;
    vec2 id0 = floor(g);
    float sdf = 1e5;
    float ring = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = id0 + vec2(float(i), float(j));
        vec2 cc = (id + 0.5) * uCell;
        float t0 = openAt(cc, id, 0.22);
        if (uQuant > 0.5) t0 = min(0.88, floor(t0 * uQuant) / uQuant);
        float grow = clamp((uFront - t0) / 0.1, 0.0, 1.0);
        float rr = grow > 0.0 ? mix(2.5, 11.0, grow * grow * (3.0 - 2.0 * grow)) : -1.0;
        for (int k = 0; k < 4; k++) {
          vec2 dp = cc + vec2((k & 1) == 1 ? 7.0 : -7.0, (k & 2) == 2 ? 7.0 : -7.0);
          float s = length(q - dp) - rr;
          if (s < sdf) { sdf = s; ring = grow; }
        }
      }
    }
    float aa = 0.75 / uDpr + fwidth(sdf) * 0.5;
    fill = 1.0 - smoothstep(-aa, aa, sdf);
    float halo = (1.0 - smoothstep(0.0, 5.0, sdf)) * step(0.0, sdf) * step(0.001, ring) * (1.0 - ring) * 0.5;
    extra = vec4(uLine, 1.0) * halo;
  } else if (uPattern == 2) {
    // Torn kankotri paper: one ragged hole with paper fibres, a pale lip inside, a soft shade outside.
    float ang = atan(q.y, q.x);
    vec2 circ = vec2(cos(ang), sin(ang));
    float jag = fbm(circ * 2.4 + uSeed * 7.0) - 0.5;
    float fib = vnoise(circ * 90.0 + uSeed * 3.0) - 0.5;
    float R = uFront * (uDMax * 1.16 + 12.0);
    float edge = R * (1.0 + 0.16 * jag) + 6.0 * fib * smoothstep(0.0, 40.0, R);
    float sd = length(q) - edge;
    float aa = 0.8 / uDpr + fwidth(sd) * 0.5;
    fill = R > 0.5 ? 1.0 - smoothstep(-aa, aa, sd) : 0.0;
    float lip = fill * smoothstep(-2.5 - aa, -2.5 + aa, sd) * 0.85;
    float shade = (1.0 - fill) * (1.0 - smoothstep(0.0, 3.5, sd)) * 0.3 * step(0.5, R);
    vec3 col = mix(uField, uLine, lip);
    o = vec4(col * fill, fill) + vec4(uShade * shade, shade);
    return;
  } else {
    // Gharchola: 40 px squares aligned to the hands. Zari lines run ahead of the front by 12%, then each square
    // fills from its centre; the lines fade under the fill so the finished field is flat.
    vec2 g = q / uCell + 0.5;
    vec2 id = floor(g);
    vec2 f = g - id - 0.5;
    vec2 cc = id * uCell;
    float k = clamp((uFront - openAt(cc, id, 0.06)) / 0.1, 0.0, 1.0) * 1.05;
    float d = max(abs(f.x), abs(f.y)) * 2.0;
    float aa = fwidth(d) * 0.75;
    fill = k > 0.0 ? 1.0 - smoothstep(k - aa, k + aa, d) : 0.0;
    float edgePx = (0.5 - max(abs(f.x), abs(f.y))) * uCell;
    float lineW = 0.75;
    float la = 1.0 - smoothstep(lineW - 0.6 / uDpr, lineW + 0.6 / uDpr, edgePx);
    float reach = 1.0 - smoothstep(uFront + 0.1, uFront + 0.12, length(q) / uDMax);
    float line = la * reach * 0.85 * (1.0 - fill);
    extra = vec4(uLine, 1.0) * line;
  }
  o = vec4(uField * fill, fill) + extra * (1.0 - fill);
}`

// Haldi and kumkum flecks thrown off the edge (stage 2 wow pass). Each fleck sits on cloth that changes, below
// the heads; it lights up as the front reaches it, is thrown sideways away from the centre line (slowing) and falls
// a little, like powder, so it never crosses a face; it fades within uLife of change time. A pure function of the
// change progress: scrolling back reverses it exactly, and nothing moves at rest.
export const SPARK_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSpot;   // u, v on the couple canvas, the spot's change time, a seed in [0, 1)
uniform vec4 uRect;      // couple box (CSS px)
uniform vec2 uView;
uniform vec2 uHands;     // CSS px
uniform float uE;        // the front's position in change time
uniform float uDpr;
uniform float uLife;
out float vA;
out float vKind;
void main() {
  float k = (uE - aSpot.z) / uLife;           // 0 as the front reaches the spot, 1 at the end of its life
  float on = smoothstep(-0.15, 0.0, k) * (1.0 - smoothstep(0.5, 1.0, k));
  if (on <= 0.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vKind = 0.0; return; }
  float f = clamp(k, 0.0, 1.0);
  float fly = 1.0 - (1.0 - f) * (1.0 - f) * (1.0 - f);
  float sd = aSpot.w;
  vec2 p0 = uRect.xy + aSpot.xy * uRect.zw;
  float dx = p0.x - uHands.x;
  float side = abs(dx) > 6.0 ? sign(dx) : (fract(sd * 9.13) < 0.5 ? -1.0 : 1.0);
  float ang = (fract(sd * 3.31) - 0.5) * 0.9;
  vec2 dir = vec2(side * cos(ang), 0.6 * sin(ang));
  float dist = mix(18.0, 56.0, fract(sd * 7.31));
  float fall = mix(6.0, 28.0, fract(sd * 3.77));
  vec2 px = p0 + dir * dist * fly + vec2(0.0, fall * f * f);
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
  float size = mix(5.0, 10.0, fract(sd * 13.7)) * (1.0 - 0.3 * f);
  gl_PointSize = size * uDpr;
  vA = on;
  vKind = fract(sd * 5.31) < 0.56 ? 0.0 : 1.0;
}`

export const SPARK_FS = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uHaldi;
uniform vec3 uKumkum;
in float vA;
in float vKind;
out vec4 o;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float core = 1.0 - smoothstep(0.3, 0.62, r);
  float halo = 1.0 - smoothstep(0.25, 1.0, r);
  if (vKind < 0.5) {
    // haldi: a glowing fleck, mostly light
    o = vec4(uHaldi * (core + halo * 0.5) * vA, core * vA * 0.3);
  } else {
    // kumkum: a fleck of powder, with a faint warm glow around it
    o = vec4(uKumkum * (core + halo * 0.3) * vA, core * vA * 0.9);
  }
}`
