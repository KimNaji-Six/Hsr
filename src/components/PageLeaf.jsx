import { useEffect, useRef } from 'react';

// Daun halaman yang dibalik, dirender GPU dengan WebGL mentah:
// geometri kertas menekuk di vertex shader (sudut putar membesar dari
// punggung buku ke tepi daun), pencahayaan mengikuti lengkungan,
// tekstur depan/belakang adalah potret lembar asli.
// Bila WebGL/potret tidak tersedia, Book memakai fallback CssLeaf.

const VERT = `
attribute vec2 aPos;          // x: 0 di punggung buku .. 1 di tepi daun, y: 0..1
uniform float uT;             // progres balik 0..1
uniform float uDir;           // 1 = maju (daun kanan), -1 = mundur (daun kiri)
varying vec2 vUv;
varying float vShade;
void main() {
  float s = aPos.x;
  float theta = uT * 3.14159265;
  // daun menekuk: tepi berputar lebih jauh daripada pangkalnya
  float phi = theta * (0.30 + 0.70 * pow(s, 1.35));
  float lift = sin(min(theta, 3.14159265)) * 0.16 * s * (1.0 - s) * 4.0;
  float bx = uDir * s * cos(phi);
  float bz = s * sin(phi) * 0.92 + lift * 0.25;
  float by = aPos.y * 2.0 - 1.0;
  float persp = 1.0 / (1.0 - bz * 0.16);
  gl_Position = vec4(bx * persp, by * persp, 0.0, 1.0);
  vUv = vec2(s, 1.0 - aPos.y);
  // cahaya menyapu mengikuti lengkungan
  vShade = 0.72 + 0.28 * cos(phi - 0.7);
}
`;

const FRAG = `
precision mediump float;
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform float uDir;
varying vec2 vUv;
varying float vShade;
void main() {
  vec4 c;
  if (gl_FrontFacing) {
    vec2 uv = uDir > 0.0 ? vUv : vec2(1.0 - vUv.x, vUv.y);
    c = texture2D(uFront, uv);
  } else {
    vec2 uv = uDir > 0.0 ? vec2(1.0 - vUv.x, vUv.y) : vUv;
    c = texture2D(uBack, uv);
  }
  gl_FragColor = vec4(c.rgb * vShade, 1.0);
}
`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
}

export function webglSupported() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

export default function PageLeaf({ frontCanvas, backCanvas, progress, dir }) {
  const canvasRef = useRef(null);
  const glRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frontCanvas || !backCanvas) return undefined;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return undefined;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);

    // grid kertas 72 x 1 segmen
    const SEG = 72;
    const verts = [];
    const idx = [];
    for (let i = 0; i <= SEG; i++) {
      verts.push(i / SEG, 0, i / SEG, 1);
      if (i < SEG) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const makeTex = (srcCanvas, unit) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      return tex;
    };
    const texF = makeTex(frontCanvas, 0);
    const texB = makeTex(backCanvas, 1);
    gl.uniform1i(gl.getUniformLocation(prog, 'uFront'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'uBack'), 1);
    gl.disable(gl.CULL_FACE);

    glRef.current = {
      gl,
      prog,
      draw(t, d) {
        const parent = canvas.parentElement;
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(gl.getUniformLocation(prog, 'uT'), t);
        gl.uniform1f(gl.getUniformLocation(prog, 'uDir'), d);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      },
    };
    glRef.current.draw(progress, dir);

    return () => {
      gl.deleteTexture(texF);
      gl.deleteTexture(texB);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
      glRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frontCanvas, backCanvas]);

  useEffect(() => {
    if (glRef.current) glRef.current.draw(progress, dir);
  }, [progress, dir]);

  return <canvas ref={canvasRef} className="webgl-leaf" aria-hidden="true" />;
}

// Fallback tanpa WebGL: daun bersegmen CSS 3D yang tetap menekuk.
export function CssLeaf({ frontHtml, backHtml, frontClass, backClass, progress, dir }) {
  const STRIPS = 18;
  const theta = progress * 180;
  return (
    <div className="css-leaf" aria-hidden="true" style={{ transform: dir < 0 ? 'scaleX(-1)' : undefined }}>
      {Array.from({ length: STRIPS }, (_, i) => {
        const s0 = i / STRIPS;
        const s1 = (i + 1) / STRIPS;
        const phi = (s) => theta * (0.3 + 0.7 * Math.pow(s, 1.35));
        const x = (s) => 50 + 50 * s * Math.cos((phi(s) * Math.PI) / 180);
        const left = Math.min(x(s0), x(s1));
        const width = Math.max(0.2, Math.abs(x(s1) - x(s0)));
        const shade = 0.72 + 0.28 * Math.cos(((phi((s0 + s1) / 2) - 40) * Math.PI) / 180);
        const back = phi((s0 + s1) / 2) > 90;
        return (
          <div
            key={i}
            className="css-strip"
            style={{ left: `${left}%`, width: `${width}%`, filter: `brightness(${shade})` }}
          >
            <div
              className="css-strip-inner"
              style={{
                width: `${100 / (width / 50)}%`,
                transform: `translateX(${back ? -(1 - s1) * 100 : -s0 * 100}%)`,
              }}
            >
              <article
                className={back ? backClass : frontClass}
                style={{ position: 'relative', width: '100%', height: '100%' }}
                dangerouslySetInnerHTML={{ __html: back ? backHtml : frontHtml }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
