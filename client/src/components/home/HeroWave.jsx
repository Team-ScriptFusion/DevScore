import { useEffect, useRef, useState } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visuals.css';

gsap.registerPlugin(ScrollTrigger);

/*
 * The hero's glowing ribbed dune. Every strand is a thin ribbon running
 * front-to-back; the vertex shader lifts it into a rolling wave and the
 * fragment shader shades its cross-section like a tube, which is what gives
 * the "bundle of glowing cables" look. One draw call for all strands, one for
 * the floating dust.
 */

const STRANDS = 150;
const SEGMENTS = 120;
const SPAN_X = 34; // world units across
const Z_BACK = -14;
const Z_FRONT = 6;
const RIBBON = 0.62; // fraction of the strand pitch the ribbon fills
const DUST = 380;

const HEIGHT_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform vec2 uMouse;

  float waveHeight(vec2 p) {
    float t = uTime;
    // Tall on the flanks, a valley through the middle where the cards sit.
    float edge = smoothstep(0.0, 1.0, abs(p.x) / 15.0);
    float base = 0.7 + 3.4 * edge * edge;
    float w = sin(p.x * 0.26 + t * 0.32) * 0.9
            + sin(p.x * 0.58 - p.y * 0.34 + t * 0.52) * 0.5
            + cos(p.y * 0.42 + p.x * 0.14 - t * 0.28) * 0.75
            + sin((p.x + p.y) * 1.05 + t * 0.75) * 0.1;
    // Rises toward the back so the far ridge forms a wall of light.
    float depth = mix(0.35, 1.0, smoothstep(6.0, -8.0, p.y));
    vec2 m = uMouse * vec2(13.0, 6.0) + vec2(0.0, -3.0);
    float bulge = 0.9 * exp(-dot(p - m, p - m) / 10.0);
    return (base + w * 0.85 + bulge) * depth * uAmp;
  }
`;

const ribbonVertex = /* glsl */ `
  ${HEIGHT_GLSL}
  attribute float aSide;
  varying float vSide;
  varying float vHeight;
  varying float vDepth;
  varying float vEdge;
  varying vec3 vNormal;

  void main() {
    vec2 p = vec2(position.x, position.z);
    float h = waveHeight(p);
    float e = 0.06;
    float dx = (waveHeight(p + vec2(e, 0.0)) - h) / e;
    float dz = (waveHeight(p + vec2(0.0, e)) - h) / e;
    vNormal = normalize(vec3(-dx, 1.0, -dz));
    vSide = aSide;
    vHeight = h;
    vDepth = (position.z - ${Z_BACK.toFixed(1)}) / ${(Z_FRONT - Z_BACK).toFixed(1)};
    vEdge = abs(position.x) / ${(SPAN_X / 2).toFixed(1)};
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, h, position.z, 1.0);
  }
`;

const ribbonFragment = /* glsl */ `
  varying float vSide;
  varying float vHeight;
  varying float vDepth;
  varying float vEdge;
  varying vec3 vNormal;

  void main() {
    // Round cross-section: bright spine, dark edges.
    float tube = sqrt(max(1.0 - vSide * vSide, 0.0));
    vec3 n = normalize(vNormal);
    float diff = max(dot(n, normalize(vec3(-0.25, 0.9, 0.55))), 0.0);
    float k = clamp(vHeight / 4.2, 0.0, 1.0);

    vec3 deep = vec3(0.012, 0.11, 0.07);
    vec3 mid = vec3(0.07, 0.55, 0.30);
    vec3 hot = vec3(0.55, 1.0, 0.72);
    vec3 col = mix(deep, mid, smoothstep(0.0, 0.7, k * diff + 0.1));
    col = mix(col, hot, pow(k, 3.0) * diff * 0.85);
    col *= 0.25 + 0.95 * tube;
    col += hot * pow(tube, 14.0) * k * 0.45;

    // Fade into the frame: far back, near front and the extreme sides.
    float alpha = smoothstep(0.0, 0.22, vDepth) * smoothstep(1.0, 0.78, vDepth);
    alpha *= smoothstep(1.0, 0.82, vEdge);
    gl_FragColor = vec4(col, alpha);
  }
`;

const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vTwinkle;

  void main() {
    vec3 p = position;
    p.y += mod(uTime * (0.12 + aSeed * 0.2) + aSeed * 10.0, 9.0);
    p.x += sin(uTime * 0.2 + aSeed * 30.0) * 0.4;
    vTwinkle = 0.35 + 0.65 * abs(sin(uTime * (0.6 + aSeed) + aSeed * 50.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (1.2 + aSeed * 2.4) * uPixelRatio * (14.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const dustFragment = /* glsl */ `
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vTwinkle * 0.55;
    gl_FragColor = vec4(0.62, 1.0, 0.78, a);
  }
`;

function buildRibbons() {
  const pitch = SPAN_X / STRANDS;
  const half = (pitch * RIBBON) / 2;
  const rows = SEGMENTS + 1;
  const verts = STRANDS * rows * 2;
  const positions = new Float32Array(verts * 3);
  const sides = new Float32Array(verts);
  const indices = new Uint32Array(STRANDS * SEGMENTS * 6);

  let v = 0;
  let i = 0;
  for (let s = 0; s < STRANDS; s += 1) {
    const cx = -SPAN_X / 2 + pitch * (s + 0.5);
    const first = v;
    for (let r = 0; r < rows; r += 1) {
      const z = Z_BACK + ((Z_FRONT - Z_BACK) * r) / SEGMENTS;
      for (const side of [-1, 1]) {
        positions[v * 3] = cx + side * half;
        positions[v * 3 + 1] = 0;
        positions[v * 3 + 2] = z;
        sides[v] = side;
        v += 1;
      }
    }
    for (let r = 0; r < SEGMENTS; r += 1) {
      const a = first + r * 2;
      indices[i++] = a;
      indices[i++] = a + 2;
      indices[i++] = a + 1;
      indices[i++] = a + 1;
      indices[i++] = a + 2;
      indices[i++] = a + 3;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSide', new BufferAttribute(sides, 1));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
}

function buildDust() {
  const positions = new Float32Array(DUST * 3);
  const seeds = new Float32Array(DUST);
  for (let i = 0; i < DUST; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * SPAN_X;
    positions[i * 3 + 1] = Math.random() * 2 - 1;
    positions[i * 3 + 2] = Z_BACK + Math.random() * (Z_FRONT - Z_BACK - 2);
    seeds[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  return geometry;
}

export default function HeroWave({ className = '' }) {
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return undefined;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(34, 1, 0.1, 100);
    const camBase = { y: 5.2, z: 17 };

    const uniforms = {
      uTime: { value: 6 },
      uAmp: { value: 1 },
      uMouse: { value: [0, 0] },
    };
    const ribbonGeo = buildRibbons();
    const ribbonMat = new ShaderMaterial({
      uniforms,
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      transparent: true,
      side: DoubleSide,
    });
    scene.add(new Mesh(ribbonGeo, ribbonMat));

    const dustGeo = buildDust();
    const dustMat = new ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uPixelRatio: { value: pixelRatio } },
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    scene.add(new Points(dustGeo, dustMat));

    // Pointer eases toward its target each frame rather than snapping.
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const scroll = { p: 0 };

    const render = () => {
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      uniforms.uMouse.value = [pointer.x, pointer.y];
      uniforms.uAmp.value = 1 - scroll.p * 0.45;
      camera.position.x = pointer.x * 1.2;
      camera.position.y = camBase.y + pointer.y * 0.6 + scroll.p * 2.5;
      camera.lookAt(0, 1.2 - scroll.p * 1.5, -3);
      renderer.render(scene, camera);
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull back on narrow screens so the flanks stay in frame.
      camera.position.z = camBase.z * Math.max(1, 1.35 / camera.aspect);
      camera.updateProjectionMatrix();
      // Resizing clears the canvas; repaint so a static (reduced-motion) frame survives.
      render();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let raf = 0;
    let visible = true;
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      uniforms.uTime.value += Math.min((now - last) / 1000, 0.05);
      last = now;
      render();
    };

    const onPointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    let io;
    let st;
    if (reducedMotion) {
      render();
    } else {
      io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
      io.observe(host);
      window.addEventListener('pointermove', onPointer, { passive: true });
      st = ScrollTrigger.create({
        trigger: host.closest('.home-hero') || host,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => { scroll.p = self.progress; },
      });
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      st?.kill();
      window.removeEventListener('pointermove', onPointer);
      ribbonGeo.dispose();
      ribbonMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={hostRef} className={`home-wave ${failed ? 'home-wave--fallback' : ''} ${className}`} aria-hidden="true" />
  );
}
