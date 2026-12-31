import * as THREE from 'three';

/** Shared by every pencil surface: the drawing being drawn (0 to 1), and which of the wobbling drawings is showing. */
export const pencil = { drawn: { value: 1 }, seed: { value: 0 } };

const NOISE = `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const PAPER = 'vec3(0.988, 0.973, 0.941)', LEAD = 'vec3(0.13, 0.12, 0.17)';

/** Paper shaded with pencil strokes: the darker the place, the more layers of strokes cross it. */
export function graphite(color: THREE.ColorRepresentation, map: THREE.Texture | null = null) {
  return new THREE.ShaderMaterial({
    uniforms: { ...pencil, tint: { value: new THREE.Color(color) }, map: { value: map }, mapped: { value: map ? 1 : 0 } },
    vertexShader: `varying vec3 P, N, W; varying vec2 vUv2;
      void main() { P = position; vUv2 = uv; N = normalize(mat3(modelMatrix) * normal); W = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.0); }`,
    fragmentShader: `uniform vec3 tint; uniform sampler2D map; uniform float mapped, drawn, seed; varying vec3 P, N, W; varying vec2 vUv2;
      ${NOISE}
      // one layer: many short strokes side by side, each with its own place, length and pressure
      float layer(float across, float along, float gap, float len, float dark, float k) {
        across += gap * 1.1 * (noise(vec3(along * 2.1, across * 1.3, k + seed * 2.0)) - 0.5);
        float v = across / gap, id = floor(v), w = fwidth(v) * 1.6;
        float r1 = hash(vec3(id, k, 1.7)), cut = along / (len * (0.7 + 0.6 * r1)) + r1 * 9.0 + seed * 0.13, r2 = hash(vec3(id, floor(cut), k + seed));
        float taper = smoothstep(0.0, 0.16, fract(cut)) * smoothstep(1.0, 0.72, fract(cut));
        float wide = clamp(dark, 0.0, 1.0) * (0.35 + 0.65 * r2) * (0.35 + 0.65 * taper), line = abs(fract(v) - 0.5) * 2.0;
        return (1.0 - smoothstep(wide - w, wide + w, line)) * (0.55 + 0.45 * r2) * smoothstep(0.02, 0.12, dark);
      }
      float strokes(vec3 p, float angle, float gap, float dark, float k) {
        float s = sin(angle), c = cos(angle); return layer(p.x * c + p.y * s, -p.x * s + p.y * c, gap, 0.42, dark, k);
      }
      void main() {
        vec3 base = mapped > 0.5 ? texture2D(map, vUv2).rgb : tint;
        vec3 n = normalize(N) * (gl_FrontFacing ? 1.0 : -1.0);
        float light = 0.5 + 0.5 * dot(n, normalize(vec3(-0.5, 0.6, 0.65)));
        float tone = pow(dot(base, vec3(0.3, 0.59, 0.11)), 0.42) * mix(0.42, 1.12, smoothstep(0.1, 0.95, light));
        // lines first, then each layer of shading, sweeping down from the top left
        float sweep = clamp((W.x * 0.25 - W.y * 0.3 + 1.1) / 2.4, 0.0, 1.0);
        float d1 = smoothstep(0.0, 0.12, drawn * 1.75 - 0.35 - sweep * 0.5), d2 = smoothstep(0.0, 0.12, drawn * 1.75 - 0.75 - sweep * 0.5), d3 = smoothstep(0.0, 0.12, drawn * 1.75 - 1.1 - sweep * 0.5);
        float a = strokes(P, 0.8, 0.042, smoothstep(0.93, 0.4, tone) * 0.8, 1.0) * d1;
        float b = strokes(P, 0.35, 0.046, smoothstep(0.66, 0.25, tone) * 0.8, 5.0) * d2;
        // dark hair and cloth: long strokes that follow the shape
        float deep = smoothstep(0.46, 0.2, tone);
        float c = layer(P.x * 0.75 + P.z - P.y * 0.35, P.y - P.x * 0.3, 0.05, 0.6, deep * 1.05, 9.0) * d2;
        float e = layer(P.x * 0.9 + P.z * 0.8 - P.y * 0.12, P.y, 0.034, 0.4, deep * 0.9, 13.0) * d3;
        float tooth = 0.8 + 0.35 * noise(vec3(gl_FragCoord.xy * 0.9, 1.0));
        float lead = 1.0 - (1.0 - a * 0.6) * (1.0 - b * 0.55) * (1.0 - c * 0.72) * (1.0 - e * 0.62) * (1.0 - deep * 0.5 * d3) * (1.0 - 0.1 * smoothstep(0.9, 0.5, tone) * d2);
        gl_FragColor = vec4(mix(${PAPER}, ${LEAD}, clamp(lead * tooth, 0.0, 1.0)), 1.0);
      }`,
  });
}

/** A loose pencil outline that never quite sits still. */
export function outline(width: number, back: number, which: 0 | 1) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: back,
    uniforms: { ...pencil },
    vertexShader: `uniform float seed; varying vec3 P, W; ${NOISE}
      void main() { P = position; float n = noise(position * 5.0 + seed * 9.0 + ${which}.0 * 31.0);
        vec3 p = position + normalize(normal) * (${width.toFixed(4)} * (0.35 + 1.15 * n));
        vec4 w = modelMatrix * vec4(p, 1.0); w.xy += (vec2(noise(w.xyz * 1.7 + seed * 5.0 + ${which}.0 * 17.0), noise(w.yzx * 1.7 + seed * 7.0 + ${which}.0 * 11.0)) - 0.5) * ${which ? '0.05' : '0.014'};
        W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float drawn; varying vec3 P, W; ${NOISE}
      void main() { float sweep = clamp((W.x * 0.25 - W.y * 0.3 + 1.1) / 2.4, 0.0, 1.0);
        if (drawn * 1.75 < sweep * 0.45) discard;
        gl_FragColor = vec4(mix(${LEAD}, ${PAPER}, 0.28 * noise(P * 22.0)), 1.0); }`,
  });
}
