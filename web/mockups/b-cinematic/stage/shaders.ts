// The stage's two passes (WebGL2, highp): the composite (plate, title with the couple's shadow, relit cast, fog, and the
// agni-rekha ring that turns scene A into scene B with no blend zone) and the points pass (stars, embers, specks).

export const FULLSCREEN_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`

export const COMPOSITE_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 uView;
uniform vec2 uViewPx;
uniform float uDpr;
uniform float uCam;
uniform vec2 uAnchor;
uniform vec2 uHands;
uniform float uRmax;
uniform float uRing;
uniform int uMode;
uniform float uIgnite;
uniform vec3 uCore;
uniform vec3 uGlow;
uniform vec3 uOuter;
uniform float uOuterOn;
uniform float uGlowW;
uniform float uCoreW;
uniform float uSoftW;
uniform float uLineK;
uniform sampler2D uNoise;
uniform float uNoiseScale;
uniform float uFog;
uniform float uFogTop;
uniform float uSettle;
uniform float uGrain;
uniform float uSeed;
uniform float uFlash;
uniform float uDiya;
uniform vec2 uDiyaC;
uniform vec2 uDiyaR;
uniform float uDefringe;
uniform float uBoost;
uniform float uFade;
uniform float uFogAll;

uniform sampler2D uPlate0;
uniform sampler2D uPlate1;
uniform sampler2D uTitle0;
uniform sampler2D uTitle1;
uniform sampler2D uCast0;
uniform sampler2D uCast1;
uniform sampler2D uNorm0;
uniform sampler2D uNorm1;

uniform vec4 uCastRect[2];
uniform vec4 uTitleRect[2];
uniform vec3 uKeyL[2];
uniform float uKeyS[2];
uniform vec3 uKeyCol[2];
uniform vec3 uRimL[2];
uniform vec3 uRimCol[2];
uniform vec3 uTitleLit[2];
uniform vec3 uFloor[2];
uniform vec4 uLook[2];
uniform vec4 uSpot[2];
uniform vec3 uCut[2];
uniform float uRelight[2];
uniform vec2 uShadowOff[2];
uniform float uCastLod[2];
// a lamp carried past as a poster lands: x (CSS px), strength, unused, half-width (CSS px); 0 strength at rest
uniform vec4 uGlide[2];
// the agni flicker on the Lagna (0 at rest)
uniform float uFlick[2];
uniform vec3 uTitleBase;
uniform vec3 uKick;
uniform vec3 uBrass;
uniform vec3 uSil;

out vec4 outColor;

float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec2 toLayer(vec2 p, float k) {
  float s = 1.0 + (uCam - 1.0) * k;
  return uAnchor + (p - uAnchor) / s;
}

vec4 castTex(sampler2D t, vec4 rect, vec3 cut, vec2 q, float lod) {
  vec2 uv = (q - rect.xy) / rect.zw;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return vec4(0.0);
  vec4 c = textureLod(t, uv, lod);
  if (cut.z > 0.5) {
    float k = clamp((uv.x - cut.x) / (cut.y - cut.x), 0.0, 1.0);
    c *= 1.0 - k * k * (3.0 - 2.0 * k);
  }
  return c;
}

vec3 shadeScene(int i, sampler2D plate, sampler2D title, sampler2D castS, sampler2D norm, vec2 p, out float castA, out float titleV) {
  vec4 look = uLook[i];
  float lights = look.x;
  float castVis = look.y;
  float titleA = look.z;
  float plateK = look.w;

  vec2 qp = toLayer(p, 0.3);
  vec3 col = textureLod(plate, clamp(qp / uView, vec2(0.0), vec2(1.0)), 0.0).rgb;
  col *= plateK;

  if (uDiya > 0.0) {
    vec2 dd = (p - uDiyaC) / uDiyaR;
    col += vec3(0.949, 0.722, 0.329) * 0.30 * uDiya * exp(-dot(dd, dd) * 2.2);
  }

  vec2 qc = toLayer(p, 1.0);
  vec4 rect = uCastRect[i];
  vec3 cut = uCut[i];
  vec2 L2 = normalize(uKeyL[i].xy + vec2(1e-4, 1e-4));

  // the couple's soft shadow on the plate and the title (away from the key)
  float sh = 0.0;
  if (castVis > 0.0 && uSettle > 0.0) {
    sh = castTex(castS, rect, cut, qc - uShadowOff[i], uCastLod[i] + 3.6).a * castVis * uSettle * lights;
  }
  col *= 1.0 - 0.18 * sh;

  // title (R = giant word, G = kicker)
  vec2 qt = toLayer(p, 0.6);
  vec4 tr = uTitleRect[i];
  vec2 tuv = (qt - tr.xy) / tr.zw;
  vec2 tm = vec2(0.0);
  if (titleA > 0.0 && tuv.x > 0.0 && tuv.y > 0.0 && tuv.x < 1.0 && tuv.y < 1.0) tm = textureLod(title, tuv, 0.0).rg * titleA;
  vec4 gd = uGlide[i];
  float gBand = 0.0;
  if (gd.y > 0.0) {
    // the lamp's footprint: a soft band, its top leading (a raking light carried past at chest height)
    float gx = p.x + 0.18 * (p.y - uView.y * 0.45);
    float dd = (gx - gd.x) / gd.w;
    gBand = exp(-dd * dd) * gd.y;
  }
  if (tm.r + tm.g > 0.0) {
    float litT = clamp(0.5 + 0.75 * dot(tuv - 0.5, L2), 0.0, 1.0);
    float dim = (1.0 - 0.35 * sh) * mix(0.3, 1.0, lights);
    vec3 tl = mix(uTitleBase, uTitleLit[i], litT) * dim;
    // the poster type catches the lamp as it passes, and the agni below on the Lagna
    tl = mix(tl, min(tl * 1.22 + 0.04, vec3(1.0)), gBand);
    if (uFlick[i] > 0.0) tl = min(tl * (1.0 + uFlick[i] * 0.4 * vec3(1.0, 0.62, 0.3) * (0.4 + 0.6 * tuv.y)), vec3(1.0));
    col = mix(col, tl, tm.r);
    col = mix(col, uKick * dim, tm.g);
  }
  titleV = max(tm.r, tm.g);

  // the cast (premultiplied)
  vec4 c = castTex(castS, rect, cut, qc, uCastLod[i]);
  if (uDefringe > 0.0 && c.a < 0.7) c.rgb *= mix(1.0, smoothstep(0.15, 0.7, c.a), uDefringe);
  c *= castVis;

  float rim = 0.0;
  if (lights < 0.999 && castVis > 0.0) {
    // the figure's own edge that faces the key (inside its outline): a thin brass rim on a solid figure
    float aL = castTex(castS, rect, cut, qc + L2 * 1.7, uCastLod[i]).a * castVis;
    rim = clamp(c.a - aL, 0.0, 1.0) * (1.0 - lights);
  }

  vec3 castCol = vec3(0.0);
  if (c.a > 0.001) {
    vec3 art = c.rgb;
    vec3 lit = art;
    float s = uRelight[i] * uSettle * uKeyS[i] * uBoost;
    vec2 cuv = (qc - rect.xy) / rect.zw;
    vec2 nn = vec2(0.0);
    if (s > 0.0 || gBand > 0.002 || uFlick[i] > 0.0) nn = textureLod(norm, cuv, 0.0).rg * 2.0 - 1.0;
    if (s > 0.0) {
      vec3 N = vec3(nn, sqrt(max(0.0, 1.0 - dot(nn, nn))));
      vec3 L = uKeyL[i];
      float w = clamp((dot(N, L) + 0.5) / 1.5, 0.0, 1.0);
      lit = art * (1.0 - 0.12 * s + 0.24 * s * w);
      vec3 kc = uKeyCol[i] / max(lum(uKeyCol[i]), 0.25);
      lit = mix(lit, lit * kc, 0.15 * s);
      float edge = pow(1.0 - N.z, 2.0);
      lit += c.a * edge * max(dot(N.xy, L.xy), 0.0) * 0.10 * s * uKeyCol[i];
      if (uRimL[i].z > 0.0) lit += c.a * edge * max(dot(N.xy, uRimL[i].xy), 0.0) * 0.22 * uRimL[i].z * uSettle * uRimCol[i];
      float l0 = lum(art);
      float l1 = lum(lit);
      if (l1 > 1e-4) lit *= clamp(l1, l0 * 0.85, l0 * 1.12 + 0.015 * c.a) / l1;
    }
    if (gBand > 0.002) {
      // the lamp carried past: warm light on the cloth, more on the surfaces turned toward it (normals from alpha)
      float side = clamp((gd.x - p.x) / (0.6 * gd.w), -1.0, 1.0);
      float face = clamp(1.0 + 0.9 * nn.x * side, 0.3, 1.8);
      vec3 kc = uKeyCol[i] / max(lum(uKeyCol[i]), 0.25);
      lit = min(lit * (1.0 + 0.5 * gBand * face * mix(vec3(1.0), kc, 0.45)), vec3(c.a));
    }
    if (uFlick[i] > 0.0) {
      // agni: the fire below and in front dances on them (surfaces turned down catch more; y is down)
      float under = clamp(0.8 + 0.6 * nn.y, 0.45, 1.4) * mix(0.8, 1.15, clamp(cuv.y, 0.0, 1.0));
      lit = min(lit * (1.0 + uFlick[i] * under * vec3(1.0, 0.6, 0.26)), vec3(c.a));
    }
    if (uSpot[i].z > 0.0) {
      float sp = 1.0 - smoothstep(0.55, 1.0, length((p - uSpot[i].xy) / uSpot[i].zw));
      lit *= mix(0.28, 1.0, sp);
    }
    // the light going down: a tungsten dim (the art darkens multiplicatively and warms, keeping its own contrast) onto
    // a solid figure in shadow, darker than the night behind it, with only a memory of its form: never see-through
    float lk = lights * lights * (3.0 - 2.0 * lights);
    vec3 sil = c.a * uSil * 0.72 + 0.03 * art;
    castCol = sil * (1.0 - lk) + lit * mix(vec3(1.0, 0.7, 0.48), vec3(1.0), lights) * lk;
    castCol += uBrass * rim * 0.95;
  }

  float f = smoothstep(uFogTop, uFogTop + 80.0, p.y) * uFog;
  castCol = mix(castCol, uFloor[i] * c.a, f);
  col = col * (1.0 - c.a) + castCol;
  col = mix(col, uFloor[i], f);
  castA = c.a;
  return col;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uViewPx.y - gl_FragCoord.y) / uDpr;
  vec3 col;
  float cA = 0.0;
  float tA = 0.0;
  float cB = 0.0;
  float tB = 0.0;
  if (uMode == 0) {
    col = shadeScene(0, uPlate0, uTitle0, uCast0, uNorm0, p, cA, tA);
  } else if (uMode == 1) {
    col = shadeScene(1, uPlate1, uTitle1, uCast1, uNorm1, p, cB, tB);
  } else {
    float r = length(p - uHands) / uRmax;
    vec2 nuv = p / uNoiseScale;
    float n = 0.100 * (textureLod(uNoise, nuv, 0.0).r - 0.5) + 0.025 * (textureLod(uNoise, nuv * 5.3 + 0.37, 0.0).r - 0.5);
    float d = r + smoothstep(0.0, 0.1, r) * n;
    float ePx = (d - uRing) * uRmax;
    float softPx = uSoftW * uRmax;
    float near = max(uGlowW * 5.0, softPx);
    if (ePx > near) {
      col = shadeScene(0, uPlate0, uTitle0, uCast0, uNorm0, p, cA, tA);
    } else if (ePx < -near) {
      col = shadeScene(1, uPlate1, uTitle1, uCast1, uNorm1, p, cB, tB);
    } else {
      vec3 a = shadeScene(0, uPlate0, uTitle0, uCast0, uNorm0, p, cA, tA);
      vec3 b = shadeScene(1, uPlate1, uTitle1, uCast1, uNorm1, p, cB, tB);
      float aa = 1.2 / uDpr;
      float inB = 1.0 - smoothstep(-aa, aa, ePx);
      vec3 hard = mix(a, b, inB);
      // the cloth gate: the line burns only where the two outfits differ
      vec2 qc = toLayer(p, 1.0);
      vec4 ga = castTex(uCast0, uCastRect[0], uCut[0], qc, uCastLod[0] + 2.0);
      vec4 gb = castTex(uCast1, uCastRect[1], uCut[1], qc, uCastLod[1] + 2.0);
      float gate = smoothstep(0.10, 0.22, length(ga.rgb - gb.rgb));
      float castBoth = max(cA, cB);
      float soft = 1.0 - smoothstep(-softPx, softPx, ePx);
      col = mix(hard, mix(a, b, soft), (1.0 - gate) * castBoth);
      float core = 1.0 - smoothstep(0.0, uCoreW, abs(ePx));
      float glow = ePx > 0.0 ? exp(-ePx / uGlowW) : 0.25 * exp(ePx / (0.4 * uGlowW));
      float tv = max(tA * (1.0 - cA), tB * (1.0 - cB));
      // Fire lives only on the sky and the giant title. On the couple the line is a thin seam of white-gold light
      // (no ember glow, no orange edge), so a changing saree or safa never reads as cloth catching fire.
      float k = max(tv, max(0.3 * gate * castBoth, 0.45 * (1.0 - castBoth))) * uLineK;
      vec3 gc = mix(uGlow, uOuter, uOuterOn * (1.0 - castBoth) * clamp(ePx / (uGlowW * 2.2), 0.0, 1.0));
      float glowK = 1.0 - 0.8 * castBoth;
      col += k * (core * uCore + glowK * glow * gc * (ePx > 0.0 ? 1.0 : 0.8));
    }
  }
  if (uIgnite > 0.0) {
    float rr = length(p - uHands);
    float rad = mix(4.0, 22.0, uIgnite);
    col += uCore * uIgnite * (1.15 * exp(-(rr * rr) / (rad * rad)) + 0.28 * exp(-rr / (rad * 2.6)));
  }
  col = mix(col, uFloor[0], uFogAll);
  col *= 1.0 + 0.08 * uFlash;
  float vd = length(p - uView * 0.5) / uView.y;
  col *= 1.0 - 0.12 * clamp((vd - 0.3) / 0.45, 0.0, 1.0);
  float gn = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
  col += (gn - 0.5) * 0.06 * uGrain * (0.3 + lum(col));
  col *= uFade;
  outColor = vec4(max(col, vec3(0.0)), 1.0);
}
`

export const POINTS_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
layout(location = 0) in vec4 aP;
layout(location = 1) in vec4 aC;
uniform vec2 uView;
uniform float uDpr;
uniform float uCam;
uniform vec2 uAnchor;
uniform vec2 uHands;
uniform float uRmax;
uniform float uRing;
uniform int uMode;
uniform sampler2D uNoise;
uniform float uNoiseScale;
uniform sampler2D uCast0;
uniform sampler2D uCast1;
uniform vec4 uCastRect[2];
uniform vec4 uLook[2];
uniform float uFlare;
uniform float uFade;
out vec3 vC;

float castA(sampler2D t, vec4 rect, vec2 q) {
  vec2 uv = (q - rect.xy) / rect.zw;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return 0.0;
  return textureLod(t, uv, 2.0).a;
}

void main() {
  vec2 p = aP.xy;
  float kind = aP.w;
  float bright = aC.a;
  if (kind < 1.5) {
    float s = 1.0 + (uCam - 1.0) * 0.25;
    p = uAnchor + (p - uAnchor) * s;
    int sc = kind < 0.5 ? 0 : 1;
    float vis;
    float d = 0.0;
    if (uMode == 2) {
      float r = length(p - uHands) / uRmax;
      vec2 nuv = p / uNoiseScale;
      float n = 0.1 * (textureLod(uNoise, nuv, 0.0).r - 0.5) + 0.025 * (textureLod(uNoise, nuv * 5.3 + 0.37, 0.0).r - 0.5);
      d = r + smoothstep(0.0, 0.1, r) * n;
      vis = sc == 0 ? step(uRing, d) : step(d, uRing);
    } else {
      vis = uMode == sc ? 1.0 : 0.0;
    }
    vec2 qc = uAnchor + (p - uAnchor) / uCam;
    float ca = sc == 0 ? castA(uCast0, uCastRect[0], qc) * uLook[0].y : castA(uCast1, uCastRect[1], qc) * uLook[1].y;
    float lights = sc == 0 ? uLook[0].x : uLook[1].x;
    float pk = sc == 0 ? uLook[0].w : uLook[1].w;
    bright *= vis * (1.0 - ca) * mix(0.55, 1.0, lights) * mix(0.6, 1.0, pk);
    if (sc == 1 && uFlare > 0.5 && uMode == 2) bright *= 1.0 + 2.5 * exp(-max(uRing - d, 0.0) / 0.04);
  }
  vC = aC.rgb * bright * uFade;
  gl_PointSize = aP.z * uDpr * 2.2;
  vec2 ndc = vec2(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0);
  gl_Position = bright > 0.002 ? vec4(ndc, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}
`

export const POINTS_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vC;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 4.5);
  o = vec4(vC * a, a);
}
`
