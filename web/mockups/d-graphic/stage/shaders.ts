// The bandhani print (spec 6.4): one program, one full-screen triangle. For every pixel: find its 45° lattice point,
// compute that cell's local time from the rising front, read the cell's average alpha and luminance of couples A and B
// from a mip level, then decide whether the pixel is A, a dot, the new dye, the old page (transparent) or B.
// Premultiplied alpha throughout; A and B never share a pixel, so there is no ghosted cross-fade anywhere.

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

export const FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uA, uB, uKA, uKB;
uniform vec4 uBoxA, uBoxB;          // couple boxes: left, top, width, height (CSS px)
uniform vec2 uRes, uBuf, uPrint;    // canvas size in CSS px and device px; print offset (CSS px)
uniform float uP, uPitch, uBand, uTilt, uJit, uMargin, uAA, uSticker;
uniform float uLodA, uLodB, uPixA, uPixB;   // cell-average mip level and display mip level per couple
uniform float uRevL;                        // the reveal line (front units): the new page shows through below it
uniform vec3 uOldField, uNewField, uCtrA, uCtrB, uDeepA, uDeepB, uKey;
uniform vec4 uFA0, uFA1, uFB0, uFB1;        // the faces of couples A and B: centre and radii (CSS px)
uniform vec3 uWetCol;                       // the wet dye: the new field darkened while the page is printed in
uniform float uWet;
uniform int uHasA, uHasB, uMode, uRev;
// The ride (wow pass): on a print with no new couple the old sticker is lifted off the page and carried away over the
// top edge ahead of the dye (1); on a print with no old couple the new sticker rides in behind the dye and is pressed
// into its place (2). A riding sticker is never tied into knots: its faces stay on its body.
uniform int uRide;
uniform vec4 uRideT;                        // centre x, y (CSS px), rotation (rad, y down), scale
uniform vec2 uRideD, uRideP;                // translation; the print's offset while it rides (CSS px)
out vec4 o;

const mat2 ROT = mat2(0.70710678, 0.70710678, -0.70710678, 0.70710678);
float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
bool inside(vec2 uv) { return uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0; }
vec4 tex(sampler2D s, vec2 uv, float lod) { return inside(uv) ? textureLod(s, uv, lod) : vec4(0.0); }

// A couple at pixel q: the image graded toward its duotone by k, over its keyline and print.
vec4 couple(sampler2D img, sampler2D key, vec4 box, vec2 q, vec3 deep, vec3 ctr, float k, bool sticker, float lod) {
  vec2 uv = (q - box.xy) / box.zw;
  vec4 c = tex(img, uv, lod);
  vec3 rgb = c.rgb / max(c.a, 1e-4);
  rgb = mix(rgb, mix(deep, ctr, luma(rgb)), k);
  vec4 col = vec4(rgb * c.a, c.a);
  if (sticker && uSticker > 0.5) {
    float kl = tex(key, uv, 0.0).r;
    float pr = tex(key, (q - uPrint - box.xy) / box.zw, 0.0).r;
    col = over(col, over(vec4(uKey, 1.0) * kl, vec4(ctr, 1.0) * pr));
  }
  return col;
}

// A riding sticker at pixel q: its image, keyline and print, moved as one rigid piece (the print stays a screen offset).
vec2 unride(vec2 q) {
  vec2 p = q - uRideD - uRideT.xy;
  float c = cos(uRideT.z), s = sin(uRideT.z);
  return mat2(c, -s, s, c) * p / uRideT.w + uRideT.xy;
}
vec4 ridden(sampler2D img, sampler2D key, vec4 box, vec2 q, vec3 ctr, float lod) {
  vec2 uv = (unride(q) - box.xy) / box.zw;
  vec4 col = tex(img, uv, lod);
  if (uSticker > 0.5) {
    float kl = tex(key, uv, 0.0).r;
    float pr = tex(key, (unride(q - uRideP) - box.xy) / box.zw, 0.0).r;
    col = over(col, over(vec4(uKey, 1.0) * kl, vec4(ctr, 1.0) * pr));
  }
  return col;
}

// How far a couple is graded toward its duotone while it prints (QA): a full duotone turned faces olive, red or
// jaundiced mid-print; at half strength the image takes the print's colour and stays a face.
const float GRADE = 0.5;
// Faces are never printed (finish pass): a face stays A's whole until the front's turn reaches it, then it is B's
// whole. Only the clothes are tied, dyed and untied; a face never turns into dots or into half and half.
const float FACE_GRADE = 0.18;
const float TURN = 0.62;
float faceW(vec2 q, vec4 e) { return 1.0 - smoothstep(0.80, 1.0, length((q - e.xy) / e.zw)); }

// The front's local time at a point (no jitter): when the turn reaches a face.
float tFace(vec4 e, float f) {
  float g = e.y / uRes.y + uTilt * (e.x / uRes.x - 0.5) * (uRes.x / uRes.y);
  return clamp((g + uBand - f) / uBand, 0.0, 1.0);
}

// One pixel of the print (everything but the faces).
vec4 printed(vec2 q, vec2 c, vec2 cell, float gc, float f, float d, float aa, float R) {

  // A riding sticker is drawn whole over the print (main), so its side is not printed here.
  bool hA = uHasA == 1 && uRide != 1;
  bool hB = uHasB == 1 && uRide != 2;
  // Each cell's average of couples A and B (a coarse mip at its lattice point): the figure test and the dot sizes.
  vec4 mA = hA ? tex(uA, (c - uBoxA.xy) / uBoxA.zw, uLodA) : vec4(0.0);
  vec4 mB = hB ? tex(uB, (c - uBoxB.xy) / uBoxB.zw, uLodB) : vec4(0.0);
  // Cells on a figure keep a tight front (QA): the full ragged jitter turned faces into a patchwork of image cells,
  // dots and dye, which read as a glitch. The field around the couple keeps the ragged bandhani edge.
  float jit = (mA.a > 0.15 || mB.a > 0.15) ? 0.3 * uJit : uJit;
  float yn = gc + (hash(cell) - 0.5) * 2.0 * jit;
  float t = clamp((yn + uBand - f) / uBand, 0.0, 1.0);
  // The grade follows the pixel's own place in the band, not its cell's, so it is a smooth sweep, never diamond patches.
  float gq = q.y / uRes.y + uTilt * (q.x / uRes.x - 0.5) * (uRes.x / uRes.y);
  float tq = clamp((gq + uBand - f) / uBand, 0.0, 1.0);

  // The reveal: a fully dyed cell wholly below the reveal line lets the new page (its field, facts and buttons, laid
  // out under the canvas and clipped to the same line) show through, so the page is printed in behind the front
  // instead of appearing at p = 1. Cells that cross the line stay solid dye, so the line itself never shows.
  bool rev = uRev == 1 && t >= 0.62 && gc >= uRevL + 0.8 * uPitch / uRes.y;

  // the dye arrives wet (a deeper shade of the new field) and stays wet until the page under it is printed in, so the
  // front always shows, also when the old and new fields are the same colour (finish pass: the mor-on-mor prints read
  // as an empty page in their second half)
  vec3 dye = mix(uNewField, uWetCol, uWet);
  if (t < 0.15) return hA ? couple(uA, uKA, uBoxA, q, uDeepA, uCtrA, GRADE * smoothstep(0.0, 0.15, tq), true, uPixA) : vec4(0.0);
  if (t >= 0.88) {
    vec4 b = hB ? couple(uB, uKB, uBoxB, q, uDeepB, uCtrB, GRADE * (1.0 - smoothstep(0.88, 1.0, tq)), t >= 0.9, uPixB) : vec4(0.0);
    return rev ? b : over(b, vec4(dye, 1.0));
  }
  float rk = 0.30 * uPitch;
  float rA = max(rk, 0.47 * uPitch * min(1.0, 1.2 * mA.a) * (0.62 + 0.38 * luma(mA.rgb / max(mA.a, 1e-4))));
  float rB = max(rk, 0.47 * uPitch * min(1.0, 1.2 * mB.a) * (0.62 + 0.38 * luma(mB.rgb / max(mB.a, 1e-4))));

  float h = t < 0.30 ? 1e4 : R * (1.0 - smoothstep(0.30, 0.62, t));
  vec4 col = vec4(dye, 1.0) * smoothstep(h - aa, h + aa, d);               // the dye closing in from the cell edges

  bool isA = t < 0.62;
  bool fig = isA ? (hA && mA.a > 0.15) : (hB && mB.a > 0.15);
  if (rev && !fig) return vec4(0.0);
  if (fig) {
    float rkA = uHasB == 1 ? rk : rk * (1.0 - smoothstep(0.42, 0.62, t));   // print out: the knots sink into the dye
    float rkB = uHasA == 1 ? rk : 0.0;                                       // print in: the knots grow from nothing
    float rad; bool showImg = false;
    if (t < 0.28)      { rad = mix(R, rA, smoothstep(0.15, 0.28, t)); showImg = rad > 0.5 * uPitch; }
    else if (t < 0.42) { rad = mix(rA, rk, smoothstep(0.28, 0.42, t)); }
    else if (t < 0.62) { rad = rkA; }
    else if (t < 0.78) { rad = mix(rkB, rB, smoothstep(0.62, 0.78, t)); }
    else               { rad = mix(rB, R, smoothstep(0.78, 0.88, t)); showImg = rad > 0.5 * uPitch; }
    vec4 dotc;
    if (showImg) {
      dotc = isA ? couple(uA, uKA, uBoxA, q, uDeepA, uCtrA, GRADE, false, uPixA)
                 : over(couple(uB, uKB, uBoxB, q, uDeepB, uCtrB, GRADE, false, uPixB), vec4(dye, 1.0));
    } else {
      dotc = vec4(isA ? uCtrA : uCtrB, 1.0);
      float eye = rad > 3.0 ? 1.0 - smoothstep(0.24 * rad - aa, 0.24 * rad + aa, d) : 0.0;
      dotc.rgb = mix(dotc.rgb, isA ? uOldField : dye, eye);   // the pinhole: tied resist points, not Ben-Day
    }
    col = mix(col, dotc, 1.0 - smoothstep(rad - aa, rad + aa, d));
  }
  return col;
}

void main() {
  vec2 q = vec2(gl_FragCoord.x, uBuf.y - gl_FragCoord.y) * (uRes / uBuf);   // CSS px, y down (like the DOM)
  vec2 r = ROT * q / uPitch;
  vec2 cell = floor(r);
  vec2 c = transpose(ROT) * ((cell + 0.5) * uPitch);                          // this pixel's lattice point
  float gc = c.y / uRes.y + uTilt * (c.x / uRes.x - 0.5) * (uRes.x / uRes.y);
  // the front enters below the bottom edge at p = 0 and its last cells finish at the top edge at p = 1 (no idle tail)
  float f = 1.0 + uMargin + uBand - uP * (1.0 + 2.0 * uMargin + uBand);
  float d = length(q - c), aa = uAA, R = 0.75 * uPitch;

  // The jump curtain: the target's dye closes in over the page, cell by cell.
  if (uMode == 1) {
    float tc = clamp((gc + (hash(cell) - 0.5) * 2.0 * uJit + uBand - f) / uBand, 0.0, 1.0);
    float h = R * (1.0 - smoothstep(0.30, 0.62, tc)); o = vec4(uNewField, 1.0) * smoothstep(h - aa, h + aa, d); return;
  }
  vec4 col = printed(q, c, cell, gc, f, d, aa, R);
  // the faces, over the cell's colour (A's before their turn, B's from it); the soft rim meets the dots
  vec4 face = vec4(0.0);
  float fw = 0.0;
  if (uHasA == 1 && uRide != 1) {
    float w0 = faceW(q, uFA0), w1 = faceW(q, uFA1);
    vec4 e = w0 >= w1 ? uFA0 : uFA1;
    float w = max(w0, w1), te = tFace(e, f);
    if (w > 0.0 && te < TURN) { face = couple(uA, uKA, uBoxA, q, uDeepA, uCtrA, FACE_GRADE * smoothstep(0.0, 0.15, te), false, uPixA); fw = w; }
  }
  if (uHasB == 1 && uRide != 2 && fw <= 0.0) {
    float w0 = faceW(q, uFB0), w1 = faceW(q, uFB1);
    vec4 e = w0 >= w1 ? uFB0 : uFB1;
    float w = max(w0, w1), te = tFace(e, f);
    if (w > 0.0 && te >= TURN) { face = couple(uB, uKB, uBoxB, q, uDeepB, uCtrB, FACE_GRADE * (1.0 - smoothstep(0.88, 1.0, te)), false, uPixB); fw = w; }
  }
  o = fw > 0.0 ? mix(col, over(face, col), fw) : col;
  // the riding sticker, whole, over the page (it is kept clear of the dye by the engine)
  if (uRide == 1) o = over(ridden(uA, uKA, uBoxA, q, uCtrA, uPixA), o);
  else if (uRide == 2) o = over(ridden(uB, uKB, uBoxB, q, uCtrB, uPixB), o);
}
`
