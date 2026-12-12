// One WebGL2 canvas, two programs, at most two draws per frame (spec 6.6, trimmed for the mockup: the sky is computed
// inside the composite instead of two quarter-resolution framebuffers, which is cheaper at this canvas size).
//   1. composite (one full-screen triangle): sky A/B by the veil test, the couple or solo layers A/B with halo, light
//      wrap, diya glow and per-person defocus, the hard-threshold swap, the veil body, the mist, a dither.
//   2. points (one instanced draw): bandhani-lattice bokeh, mirror glints, kesar sparks, lanterns.
// All positions are CSS px with y down (gl_FragCoord is converted once). highp everywhere (Mali / Adreno).

export const FULL_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`

export const COMPOSITE_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 outColor;

uniform vec2 uRes;      // drawing buffer px
uniform vec2 uView;     // canvas CSS px (W, 100lvh)
uniform float uSvh;     // CSS px per svh
uniform sampler2D uNoise;
uniform sampler2D uFigA;
uniform sampler2D uFigB;
uniform vec4 uBoxA;     // x, y, w, h (CSS px); w = 0: no figure
uniform vec4 uBoxB;
uniform vec4 uFocA;     // lod left, lod right, split u, feather u
uniform vec4 uFocB;
uniform vec4 uCutA;     // a, b, v0, side (+1 fade toward low u, -1 toward high u, 0 none)
uniform vec4 uCutB;
uniform vec4 uFig;      // legs from v, legs to v, wrap strength, ambient
uniform vec4 uTex;      // base lod A, base lod B, taps, veil cover (how much the core's silk hides the figure)
uniform vec4 uHalo;     // x, y, rx, ry (CSS px)
uniform vec4 uHands;    // x, y, radius, strength
uniform vec4 uWA[12];
uniform vec4 uWB[12];
uniform vec4 uV0;       // origin.xy, dir.xy (unit, y down)
uniform vec4 uV1;       // c, core, ramp, billow (px along dir)
uniform vec4 uV2;       // opacity over sky, over figure, lift, lod max
uniform vec4 uV3;       // swap line, swap fine (px), sky feather (px), sky line
uniform vec4 uV4;       // fold dir.xy, fold scale (px), fold phase
uniform vec4 uV5;       // fold amp, kind (0 none), zari, density max
uniform vec3 uSilk;
uniform vec3 uSilkLight;
uniform vec4 uHem;      // the cloth's - edge (trailing / top / left): rgb, alpha
uniform vec4 uHem2;     // the cloth's + edge (leading / bottom / right): rgb, alpha
uniform vec4 uV6;       // sheen position (band units, -1..1), sheen strength, sparkle strength, exposure lift
uniform vec4 uV7;       // hem width (px), density at the core, density at the edges, sparkle cell (px)
uniform vec3 uSpark;    // the sparkle's colour (sequins of the world's light)
uniform vec4 uMist;     // y, edge, see-through, phase
uniform vec4 uAnt;      // the antarpat (kind 3): woven border, sathiyo, sag of the held top edge (px), rim light
uniform vec4 uAnt2;     // the antarpat: the mist's one world blend (-1: follow the sky line), sathiyo t (px), R (px), x (px)
uniform vec3 uAntK;     // stage 3: the palette's kumkum (the antarpat's border ground and sathiyo)
uniform vec3 uAntG;     // stage 3: the palette's gold (rules, toran zig-zag, the ring of dots, zari)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec4 nz(vec2 uv) { return textureLod(uNoise, uv, 0.0); }

float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

vec3 skyOf(vec4 W[12], vec2 p, float H, float warp) {
  float y = p.y / H + warp;
  vec3 c = mix(W[0].rgb, W[1].rgb, smoothstep(0.0, W[1].w, y));
  c = mix(c, W[2].rgb, smoothstep(W[1].w, W[2].w, y));
  vec2 q = p / H;
  vec2 d1 = q - vec2(W[3].x * uView.x / H, W[3].y);
  c = mix(c, W[4].rgb, W[3].w * exp(-dot(d1, d1) / max(W[3].z * W[3].z, 1e-4)));
  vec2 d2 = q - vec2(W[5].x * uView.x / H, W[5].y);
  c = mix(c, W[6].rgb, W[5].w * exp(-dot(d2, d2) / max(W[5].z * W[5].z, 1e-4)));
  vec2 dh = (p - uHalo.xy) / max(uHalo.zw, vec2(1.0));
  c = mix(c, W[7].rgb, W[7].w * exp(-dot(dh, dh)));
  if (W[0].w > 0.001) {
    vec2 g = p / 13.0;
    vec2 id = floor(g);
    vec2 f = fract(g);
    float h = hash12(id);
    vec2 sp = vec2(hash12(id + 17.3), hash12(id + 41.9)) * 0.7 + 0.15;
    float st = step(0.982, h) * smoothstep(0.12, 0.0, length(f - sp)) * (0.45 + 0.55 * fract(h * 57.0));
    c += st * W[0].w * (1.0 - smoothstep(0.12, 0.6, p.y / H)) * 0.8;
  }
  return c;
}

vec4 figOf(sampler2D t, vec4 box, vec4 foc, vec4 cut, float baseLod, vec2 p, float extraLod, float ang, vec3 wrapCol) {
  if (box.z <= 0.0) return vec4(0.0);
  vec2 uv = (p - box.xy) / box.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  float focus = mix(foc.x, foc.y, smoothstep(foc.z - foc.w, foc.z + foc.w, uv.x));
  float lod = baseLod + focus + extraLod;
  vec4 c;
  if (focus + extraLod < 0.12) {
    c = textureLod(t, uv, baseLod);
  } else {
    vec2 ts = vec2(textureSize(t, 0));
    float r = exp2(lod - 0.35) / ts.y;
    vec2 rr = vec2(r * ts.y / ts.x, r);
    c = textureLod(t, uv, lod) * 0.3;
    float w = 0.7 / uTex.z;
    for (int i = 0; i < 8; i++) {
      if (float(i) >= uTex.z) break;
      float a = ang + float(i) * 6.2831853 / uTex.z;
      c += textureLod(t, uv + vec2(cos(a), sin(a)) * rr, lod) * w;
    }
  }
  // the mist takes the legs: any style's feet edge (the weakest part of a cutout) disappears
  c *= 1.0 - smoothstep(uFig.x, uFig.y, uv.y);
  // a solo's cut side, below the shoulders only
  if (cut.w != 0.0) {
    float vk = smoothstep(cut.z - 0.03, cut.z + 0.03, uv.y);
    float k = cut.w > 0.0 ? smoothstep(cut.x, cut.y, uv.x) : 1.0 - smoothstep(cut.x, cut.y, uv.x);
    c *= mix(1.0, k, vk);
  }
  // light wrap: the halo colour bleeds a few px into the silhouette edge, so they stand inside the light
  if (c.a > 0.004) {
    float ab = textureLod(t, uv, baseLod + 3.0).a;
    float wr = clamp((c.a - ab) * 2.2, 0.0, 1.0) * uFig.z;
    c.rgb = mix(c.rgb, wrapCol * c.a, wr);
    c.rgb = mix(c.rgb, wrapCol * c.a, uFig.w);
  }
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * (uView.x / uRes.x);
  float H = uSvh * 100.0;
  vec4 nzP = nz(p / 256.0);

  // ---- the veil frame: s along its travel, q across it; u across the cloth (0 on its centre line)
  vec2 rel = p - uV0.xy;
  float s = dot(rel, uV0.zw);
  float q = dot(rel, vec2(-uV0.w, uV0.z));
  float aa = max(fwidth(s), 0.6);
  bool veil = uV5.y > 0.5;
  float cloth = 0.0;
  float folds = 0.5;
  float useB = 0.0;
  float wB = 0.0;
  float bill = 0.0;
  float u = 0.0;
  if (veil) {
    float bscale = uV5.y > 2.5 ? 240.0 : (uV5.y > 1.5 ? 320.0 : 900.0);
    bill = uV1.w * (nz(vec2(q / bscale + 0.13, uV1.x / 1700.0)).r * 2.0 - 1.0);
    // the antarpat is held at its two top corners: its top edge sags between the hands that hold it
    if (uV5.y > 2.5 && uV5.y < 3.5) {
      float xn = p.x / uView.x * 2.0 - 1.0;
      bill += uAnt.z * (1.0 - xn * xn);
    }
    float sb = s - bill;
    u = sb - uV1.x;
    // sheer organza with a crisp edge (the hem is drawn on it): no soft smear at the band's edges
    float inside = 1.0 - smoothstep(uV1.y - 0.5 * aa, uV1.y + 0.5 * aa, abs(u));
    float prof = mix(uV7.z, uV7.y, smoothstep(uV1.y, 0.0, abs(u)));
    cloth = inside * prof * uV5.w;
    // soft drape: two long sines across the fold direction, their phase warped by our noise, travelling with the cloth
    vec2 fd = uV4.xy;
    float across = dot(p, vec2(-fd.y, fd.x));
    float warp = nz(vec2(u / 2600.0 + 0.37, across / 3400.0 + 0.11)).g;
    float f1 = sin(6.2831853 * (across / uV4.z + 0.55 * warp + uV4.w));
    float f2 = sin(6.2831853 * (across / (uV4.z * 0.43) + 0.8 * warp - 0.6 * uV4.w));
    folds = clamp(0.5 + 0.34 * f1 + 0.16 * f2, 0.0, 1.0);
    // the swap and the sky follow the same billowed line as the hem, so the hem covers the seam
    float fine = nz(p / 160.0 + 0.5).b - 0.5;
    float e = sb + uV3.y * fine - uV3.x;
    useB = 1.0 - smoothstep(-aa, aa, e);
    wB = 1.0 - smoothstep(-uV3.z, uV3.z, sb - uV3.w);
  }

  // ---- sky (A ahead of the veil, B behind it)
  float warp = (nz(vec2(p.x / 700.0, p.y / 1100.0) + uMist.w * 0.02).r - 0.5) * 0.04;
  vec3 sky = skyOf(uWA, p, H, warp);
  if (wB > 0.001) sky = mix(sky, skyOf(uWB, p, H, warp), wB);
  vec3 haloCol = mix(uWA[7].rgb, uWB[7].rgb, wB);

  // ---- the couple (old outfit ahead of the swap line, new behind it; never a ghosted mix)
  float ang = nzP.a * 6.2831853;
  float lodV = uV2.w * cloth;
  vec4 fA = vec4(0.0);
  vec4 fB = vec4(0.0);
  if (useB < 0.999) fA = figOf(uFigA, uBoxA, uFocA, uCutA, uTex.x, p, lodV, ang, haloCol);
  if (useB > 0.001) fB = figOf(uFigB, uBoxB, uFocB, uCutB, uTex.y, p, lodV, ang, haloCol);
  vec4 f = mix(fA, fB, useB);
  vec3 col = sky * (1.0 - f.a) + f.rgb;

  // ---- the diya point at the joined hands (warm light in front of the cool halo)
  vec2 dg = (p - uHands.xy) / max(uHands.z, 1.0);
  float g = exp(-dot(dg, dg) * 2.4);
  vec3 glowCol = mix(uWA[10].rgb, uWB[10].rgb, wB);
  col += glowCol * g * uHands.w * 0.62;
  col = min(col, vec3(1.0));

  // ---- the mist: rises to hold the words, sinks to give the couple back. Computed first: the breeze veil is drawn
  // OVER it (QA: under it, the old and new worlds' mists met in a bare diagonal wedge below the silk), every other
  // veil under it (the intro curtain stands in the mist; the Lagna cloth and the lantern veil rise behind it)
  float und = (nz(vec2(p.x / 520.0 + uMist.w * 0.013, 0.71)).r - 0.5) * 14.0;
  float my = uMist.x + und;
  float ma = smoothstep(my - uMist.y, my, p.y);
  // the antarpat changes the mist with one blend for the whole screen (QA wow pass: following the sky line, the
  // mist's two worlds met in a hard wavy seam below the cloth's lower edge while the outfit changed)
  float wM = uAnt2.x >= 0.0 ? uAnt2.x : wB;
  vec3 mt = mix(uWA[8].rgb, uWB[8].rgb, wM);
  vec3 mb = mix(uWA[9].rgb, uWB[9].rgb, wM);
  vec3 mc = mix(mt, mb, clamp((p.y - my) / max(uView.y - my, 1.0), 0.0, 1.0));
  ma *= 1.0 - uMist.z * f.a;
  bool overMist = veil && uV5.y > 0.5 && uV5.y < 1.5;
  if (overMist) col = mix(col, mc, ma);

  // ---- the veil body: sheer silk organza composited as light. Its folds set its density, a sheen travels across it
  // with the scroll, fine sequins of light glint on a bandhani (kodi) lattice that moves with the cloth, and a crisp
  // hem finishes each edge. Never a smear: everything behind it stays readable through the weave.
  if (veil && cloth > 0.001) {
    float fa = overMist ? f.a * (1.0 - ma) : f.a;
    float fm = 1.0 + uV5.x * (folds * 2.0 - 1.0);
    // the sheen (see below) also makes the silk less see-through where it catches the light
    float bu = u / max(uV1.y, 1.0);
    float sd = (bu - uV6.x) / 0.26;
    float sh = exp(-sd * sd) * (0.72 + 0.28 * smoothstep(0.25, 0.9, folds));
    float op = clamp(cloth * fm * mix(uV2.x, uV2.y, smoothstep(0.0, 0.5, fa)) + sh * uV6.y * 0.45 * cloth, 0.0, 1.0);
    float shade = 0.84 + 0.26 * smoothstep(0.2, 0.9, folds);
    vec3 silk = min(uSilk * shade, vec3(1.0));
    vec3 scr = 1.0 - (1.0 - col) * (1.0 - silk);
    col = mix(col, scr, op);
    col = mix(col, silk, op * uTex.w);
    // light on the crests of the folds
    col += uSilkLight * cloth * uV2.z * smoothstep(0.62, 0.96, folds);
    // the sheen: a soft band of light that slides across the cloth as the guest scrolls
    col = mix(col, uSilkLight, clamp(sh * uV6.y * cloth, 0.0, 1.0));
    // sequins: four fine dots round a centre (a kodi), on a lattice in the cloth's own frame
    if (uV6.z > 0.001) {
      vec2 g2 = vec2(u, q) / uV7.w;
      vec2 cid = floor(g2);
      vec2 fc = (fract(g2) - 0.5) * uV7.w;
      float h = hash12(cid + 3.7);
      float on = step(0.6, h);
      vec2 jit = (vec2(hash12(cid + 9.1), hash12(cid + 5.3)) - 0.5) * uV7.w * 0.45;
      vec2 k = fc - jit;
      float r = 2.3;
      float dmin = min(min(length(k - vec2(r, 0.0)), length(k + vec2(r, 0.0))), min(length(k - vec2(0.0, r)), length(k + vec2(0.0, r))));
      float single = step(0.86, h);
      dmin = mix(dmin, length(k), single);
      float dt = 1.0 - smoothstep(0.45, 1.15, dmin);
      float halo = exp(-dmin * dmin / 7.0) * 0.35;
      float tw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(6.2831853 * (h * 11.0 + uV6.x * 1.3 + uV4.w * 0.7)), 2.0);
      float spk = on * (dt + halo) * tw * (0.7 + 0.9 * sh) * cloth * uV6.z;
      col = mix(col, uSpark, clamp(spk, 0.0, 1.0));
    }
    // zari: sparse gold glints that light only where the folds crest (the Lagna cloth)
    if (uV5.z > 0.001) {
      vec2 zg = vec2(u, q) / 20.0;
      vec2 cell = floor(zg);
      vec2 cf = fract(zg) - 0.5;
      float onz = step(0.88, hash12(cell + 7.1));
      float glint = onz * smoothstep(0.16, 0.0, length(cf)) * smoothstep(0.58, 0.8, folds);
      col = mix(col, uAntG * vec3(1.0, 0.96, 0.86), glint * cloth * uV5.z);
    }
    col *= 1.0 + uV6.w * cloth;
  }
  // the antarpat's own cloth: a woven kumkum border with a gold zig-zag and pearl bindis under its top hem, a row of
  // bandhani dots below it, and a kumkum sathiyo in a ring of gold dots between the bride and the groom. All of it
  // lives in the cloth's own frame (it sags, billows and falls with the cloth) and is shaded by the same folds.
  if (veil && uAnt.x + uAnt.y + uAnt.w > 0.001) {
    float k = clamp(uView.x / 426.0, 0.82, 1.1);
    float t = u + uV1.y;
    float fs = 0.86 + 0.2 * smoothstep(0.2, 0.9, folds);
    vec3 KUM = uAntK * fs;
    vec3 GOLD = uAntG * (0.9 + 0.16 * smoothstep(0.55, 0.95, folds));
    vec3 PEARL = vec3(1.0, 0.975, 0.95);
    if (uAnt.x > 0.001 && t > 6.0 * k && t < 50.0 * k) {
      float y = t / k;
      // the band: kumkum ground between two gold rules
      float band = smoothstep(9.0 - 0.7, 9.0 + 0.7, y) * (1.0 - smoothstep(35.0 - 0.7, 35.0 + 0.7, y));
      vec3 bc = KUM;
      float rule = max(1.0 - smoothstep(0.55, 1.15, abs(y - 11.0)), 1.0 - smoothstep(0.55, 1.15, abs(y - 33.0)));
      // a gold zig-zag (toran) across the band, with a pearl bindi in each of its bays
      float px = 18.0;
      float xx = p.x / k;
      float tri = abs(fract(xx / px) - 0.5) * 2.0;
      float yz = 14.0 + 15.0 * (1.0 - tri);
      float zz = 1.0 - smoothstep(0.6, 1.25, abs(y - yz) * 0.52);
      float cxA = (floor(xx / px) + 0.5) * px;
      float cxB = floor(xx / px + 0.5) * px;
      float bA = length(vec2(xx - cxA, y - 17.0));
      float bB = length(vec2(xx - cxB, y - 25.5));
      float bindi = 1.0 - smoothstep(1.5, 2.2, min(bA, bB));
      bc = mix(bc, GOLD, max(rule, zz));
      bc = mix(bc, PEARL, bindi);
      // a row of fine bandhani dots under the band
      float dx = fract(xx / 9.0) - 0.5;
      float dot1 = 1.0 - smoothstep(1.2, 1.8, length(vec2(dx * 9.0, y - 42.0)));
      float a = uAnt.x * cloth;
      col = mix(col, bc, band * a);
      col = mix(col, KUM, dot1 * a * 0.85);
    }
    if (uAnt.y > 0.001) {
      float R = uAnt2.z;
      vec2 d = vec2(p.x - uAnt2.w, t - uAnt2.y);
      if (abs(d.x) < 2.1 * R && abs(d.y) < 2.1 * R) {
        // a sathiyo of lines and dots (its arms turn clockwise), in kumkum
        float dd = seg(d, vec2(0.0, -R), vec2(0.0, R));
        dd = min(dd, seg(d, vec2(-R, 0.0), vec2(R, 0.0)));
        dd = min(dd, seg(d, vec2(0.0, -R), vec2(R, -R)));
        dd = min(dd, seg(d, vec2(R, 0.0), vec2(R, R)));
        dd = min(dd, seg(d, vec2(0.0, R), vec2(-R, R)));
        dd = min(dd, seg(d, vec2(-R, 0.0), vec2(-R, -R)));
        float lw = 0.085 * R;
        float stroke = 1.0 - smoothstep(lw - 0.6, lw + 0.6, dd);
        float dots = 1.0 - smoothstep(0.1 * R - 0.6, 0.1 * R + 0.6, length(abs(d) - vec2(0.5 * R)));
        // a ring of gold dots round it
        float n = 24.0;
        float an = atan(d.y, d.x + 1e-3);
        float a0 = (floor(an / 6.2831853 * n) + 0.5) / n * 6.2831853;
        float ring = 1.0 - smoothstep(0.065 * R - 0.5, 0.065 * R + 0.6, length(d - vec2(cos(a0), sin(a0)) * 1.72 * R));
        float a = uAnt.y * cloth;
        col = mix(col, GOLD, ring * a);
        col = mix(col, KUM, max(stroke, dots) * a);
      }
    }
    // light spills over the top edge while the cloth is lowered (it finds their faces first)
    if (uAnt.w > 0.001 && t < 0.0) {
      float r = exp(-t * t / 900.0);
      col += vec3(1.0, 0.86, 0.66) * r * 0.26 * uAnt.w;
    }
  }
  // the hems: a crisp line on each edge with a breath of light inside it and a whisper of shade outside it
  if (veil) {
    float hw = uV7.x;
    float dm = abs(u + uV1.y);
    float dp = abs(u - uV1.y);
    float outside = step(uV1.y, abs(u));
    float hA = 1.0 - smoothstep(hw * 0.5, hw * 0.5 + aa, dm);
    float hB = 1.0 - smoothstep(hw * 0.5, hw * 0.5 + aa, dp);
    float shadeA = exp(-dm * dm / 10.0) * outside * uHem.a;
    float shadeB = exp(-dp * dp / 10.0) * outside * uHem2.a;
    col *= 1.0 - 0.07 * max(shadeA, shadeB);
    float gA = exp(-dm * dm / 26.0) * (1.0 - outside) * uHem.a * 0.35;
    float gB = exp(-dp * dp / 26.0) * (1.0 - outside) * uHem2.a * 0.35;
    col = mix(col, uSilkLight, max(gA, gB));
    col = mix(col, uHem.rgb, hA * uHem.a);
    col = mix(col, uHem2.rgb, hB * uHem2.a);
    // a thread of zari just inside the - hem (the Lagna cloth's kumkum border)
    if (uV5.z > 0.001) {
      float zl = 1.0 - smoothstep(0.5, 0.5 + aa, abs(u + uV1.y - hw - 2.5));
      col = mix(col, uAntG, zl * uHem.a * 0.9);
    }
  }

  if (!overMist) col = mix(col, mc, ma);

  col += (nzP.a / 255.0 - 0.5 / 255.0);
  outColor = vec4(col, 1.0);
}
`

export const POINTS_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aA;   // veil: s offset, q, size, speed   | lantern: birth offset, x (0..1), size, speed
layout(location = 2) in vec4 aB;   // seed, kind (0 far, 1 ring, 2 glint, 3 lantern), colour index, unused
uniform vec2 uView;
uniform float uSvh;
uniform sampler2D uNoise;
uniform vec4 uV0;
uniform vec4 uV1;
uniform vec4 uMist;
uniform vec4 uPt;    // mode (0 veil, 1 lanterns), c at mid travel, progress, alpha
uniform vec4 uPt2;   // sway amp (px), rise (px), size scale, 1 = the veil is drawn over the mist
uniform vec3 uDot0;
uniform vec3 uDot1;
uniform vec3 uDot2;
out vec2 vC;
out vec2 vP;
out vec3 vCol;
out vec3 vCol2;
out float vA;
flat out float vKind;

void main() {
  float kind = aB.y;
  float H = uSvh * 100.0;
  vec2 pos;
  float alpha;
  if (uPt.x < 0.5) {
    float c = uV1.x;
    float s = uPt.y + (c - uPt.y) * aA.w + aA.x;
    float q = aA.y + uPt2.x * sin(6.3 * uPt.z + aB.x * 6.2831853);
    s += uPt2.y * uPt.z * (0.4 + aB.x);
    vec2 dir = uV0.zw;
    vec2 perp = vec2(-dir.y, dir.x);
    pos = uV0.xy + dir * s + perp * q;
    float bill = uV1.w * (textureLod(uNoise, vec2(q / 900.0 + 0.13, c / 1700.0), 0.0).r * 2.0 - 1.0);
    alpha = 1.0 - smoothstep(uV1.y - uV1.z, uV1.y, abs(s - c - bill));
  } else {
    // rises with scroll (never with time); a lantern that has left the top comes back from under the mist
    float y = H * 1.04 + aA.x - mod(uPt.z * aA.w * H * 1.9, H * 2.3);
    float x = aA.y * uView.x + 16.0 * sin(uPt.z * 7.0 + aB.x * 6.2831853);
    pos = vec2(x, y);
    alpha = smoothstep(-0.04 * H, 0.16 * H, y) * (0.55 + 0.45 * aB.x);
  }
  float ma = smoothstep(uMist.x - uMist.y, uMist.x, pos.y);
  alpha *= (1.0 - ma * (1.0 - uPt2.w)) * uPt.w;
  float size = aA.z * uPt2.z;
  vec2 stretch = kind > 2.5 ? vec2(1.0, 1.3) : vec2(1.0);
  vec2 pp = pos + aCorner * size * 0.5 * stretch;
  gl_Position = alpha < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(pp.x / uView.x * 2.0 - 1.0, 1.0 - pp.y / uView.y * 2.0, 0.0, 1.0);
  vC = aCorner;
  vP = pp;
  vA = alpha;
  vKind = kind;
  vCol = aB.z < 0.5 ? uDot0 : (aB.z < 1.5 ? uDot1 : uDot2);
  vCol2 = uDot1;
}
`

export const POINTS_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vC;
in vec2 vP;
in vec3 vCol;
in vec3 vCol2;
in float vA;
flat in float vKind;
uniform sampler2D uFigA;
uniform vec4 uBoxA;   // the couple's box (CSS px); w = 0: no figure
out vec4 o;
void main() {
  float r = length(vC);
  if (r > 1.0) discard;
  vec3 col = vCol;
  float a;
  if (vKind < 0.5) {
    a = 1.0 - smoothstep(0.5, 1.0, r);
  } else if (vKind < 1.5) {
    // ring bokeh: a soft centre and a brighter rim, like a real lens
    a = (1.0 - smoothstep(0.84, 1.0, r)) * (0.2 + 0.8 * smoothstep(0.45, 0.9, r));
    a *= 0.75;
  } else if (vKind < 2.5) {
    // a sharp mirror-work glint
    a = exp(-r * r * 14.0) + 0.25 * exp(-r * r * 3.0);
    col = vec3(1.0);
  } else {
    // lantern: warm core, orange halo (glows, never a drawn shape)
    float core = exp(-r * r * 18.0);
    float halo = exp(-r * r * 3.2) * 0.42;
    col = (vCol * core + vCol2 * halo) / max(core + halo, 1e-3);
    a = core + halo;
  }
  a = clamp(a, 0.0, 1.0) * vA;
  // lanterns are far away: they rise BEHIND the couple (QA: a glow sat on the bride's forehead), using the
  // figure's own soft alpha, which is the same silhouette for every outfit
  if (vKind > 2.5 && uBoxA.z > 0.0) {
    vec2 uv = (vP - uBoxA.xy) / uBoxA.zw;
    if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) a *= 1.0 - textureLod(uFigA, uv, 3.0).a;
  }
  o = vec4(col * a, a * 0.55);
}
`
