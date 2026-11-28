/*
 * PAINEL DE LED — material em shader.
 * Conteúdo: composições abstratas nas cores da T&C (linhas, quadros em perspectiva,
 * faixas com varredura de luz, matriz de pontos em onda) alternando com fotografias
 * reais de eventos (uso "hero" em dados.js). Nenhum texto ou logotipo inventado.
 * Aparência de equipamento: gabinetes de 0,5 m com emendas, calibração levemente
 * irregular por gabinete e estrutura de pixels visível só de perto.
 */
import * as THREE from 'three';
import { COR, LED } from './config.js';
import { guardar } from './materiais.js';

const vert = /* glsl */`
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const frag = /* glsl */`
  uniform float uTime, uIntensidade, uFoto, uVar, uAsp, uFotoAsp, uLuz;
  uniform sampler2D uFotoTex;
  uniform float uModo, uForma, uLogoOk;   // modo 1: formação da logo (painel principal)
  uniform sampler2D uLogo;
  uniform vec4 uLogoRect;                 // centro (xy) e tamanho (zw) da logo, em coordenadas do painel
  uniform vec2 uGab;          // gabinetes (colunas, linhas)
  uniform vec2 uRes;          // pixels (colunas, linhas)
  uniform vec3 cNavy, cRoyal, cEletrico, cBranco;
  varying vec2 vUv;
  #include <common>
  #include <fog_pars_fragment>

  float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float linha(float d, float w) { float f = fwidth(d) + 1e-4; return 1.0 - smoothstep(w, w + f * 1.5, abs(d)); }

  vec3 fundo(vec2 uv) {
    vec3 c = mix(cNavy * 0.1, cNavy * 0.55, smoothstep(0.0, 1.0, uv.y));
    c += cRoyal * 0.16 * smoothstep(0.9, 0.0, length((uv - vec2(0.5, 0.45)) * vec2(1.0, 1.7)));
    return c;
  }

  // 0 · feixes de linhas ondulando
  vec3 p0(vec2 uv, float t) {
    vec3 c = fundo(uv);
    float x = uv.x * uAsp;
    for (int i = 0; i < 22; i++) {
      float fi = float(i);
      float amp = 0.27 * (0.55 + 0.45 * sin(t * 0.21 + fi * 0.13));
      float y = 0.5 + amp * sin(x * 0.9 + t * 0.32 + fi * 0.17) * cos(x * 0.31 - t * 0.12) + (fi - 10.5) * 0.017;
      float l = linha(uv.y - y, 0.0011);
      vec3 col = mix(cRoyal, cEletrico, fi / 21.0);
      if (i == 11) col = cBranco;
      c += col * l * (0.55 + 0.45 * sin(x * 1.7 - t * 0.6 + fi));
    }
    return c;
  }

  // 1 · quadros em perspectiva (corredor de molduras avançando devagar)
  vec3 p1(vec2 uv, float t) {
    vec3 c = fundo(uv);
    vec2 q = (uv - vec2(0.5, 0.47)) * vec2(uAsp, 1.0);
    for (int i = 0; i < 9; i++) {
      float z = fract(float(i) / 9.0 + t * 0.028);
      float s = mix(0.05, 1.9, z * z);
      vec2 b = vec2(1.0, 0.56) * s;
      vec2 d = abs(q) - b;
      float r = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      float a = smoothstep(0.0, 0.25, z) * (1.0 - smoothstep(0.75, 1.0, z));
      c += mix(cRoyal, cBranco, step(8.0, float(i))) * linha(r, 0.0012 + z * 0.002) * a * 1.2;
    }
    // linhas de fuga discretas
    float ang = atan(q.y, q.x);
    c += cRoyal * 0.25 * linha(sin(ang * 4.0), 0.004) * smoothstep(0.08, 0.8, length(q));
    return c;
  }

  // 2 · faixas diagonais com varredura de luz branca
  vec3 p2(vec2 uv, float t) {
    vec3 c = fundo(uv);
    float x = uv.x * uAsp;
    float d = x * 0.55 - uv.y;
    float banda = fract(d * 3.2 - t * 0.05);
    c += mix(cNavy, cRoyal, smoothstep(0.35, 0.5, banda) * smoothstep(0.65, 0.5, banda)) * 0.55;
    c += cEletrico * linha(banda - 0.5, 0.004) * 0.7;
    float var = fract(t * 0.07) * (uAsp + 1.4) - 0.7;
    float brilho = exp(-pow((x - var - uv.y * 0.55) * 2.4, 2.0));
    c += cBranco * brilho * 0.55 * smoothstep(0.42, 0.5, banda) * smoothstep(0.58, 0.5, banda);
    c += cBranco * brilho * 0.08;
    return c;
  }

  // 3 · matriz de pontos sobre uma superfície em onda (forma tridimensional)
  vec3 p3(vec2 uv, float t) {
    vec3 c = fundo(uv);
    vec2 g = vec2(uv.x * uAsp, uv.y) * 38.0;
    vec2 id = floor(g), f = fract(g) - 0.5;
    vec2 p = id / 38.0;
    float onda = sin(p.x * 2.4 + t * 0.4) * cos(p.y * 3.1 - t * 0.27) + 0.5 * sin(length(p - vec2(uAsp * 0.5, 0.5)) * 6.0 - t * 0.5);
    float v = smoothstep(-0.2, 1.3, onda);
    float r = 0.08 + v * 0.26;
    float dot_ = 1.0 - smoothstep(r - 0.06, r + 0.06, length(f));
    c += mix(cRoyal * 0.6, cBranco, smoothstep(0.75, 1.0, v)) * dot_ * (0.25 + v);
    return c;
  }

  // 4 · duas fitas de linhas que se cruzam, com campo de partículas
  vec3 p4(vec2 uv, float t) {
    vec3 c = fundo(uv);
    float x = uv.x * uAsp;
    for (int i = 0; i < 16; i++) {
      float fi = float(i) / 15.0;
      float yA = 0.5 + 0.3 * sin(x * 1.15 + t * 0.16 - 1.2) * (0.6 + 0.4 * fi) + (fi - 0.5) * 0.16 * sin(x * 0.9 + t * 0.1);
      float yB = 0.5 + 0.3 * sin(x * 1.05 - t * 0.13 + 1.9) * (0.6 + 0.4 * fi) + (fi - 0.5) * 0.13 * cos(x * 0.8 - t * 0.12);
      c += mix(cRoyal, cEletrico, fi) * linha(uv.y - yA, 0.0009) * 0.55;
      c += mix(cEletrico, cBranco, fi * 0.6) * linha(uv.y - yB, 0.0009) * 0.55;
    }
    // brilho difuso das fitas
    float yA0 = 0.5 + 0.3 * sin(x * 1.15 + t * 0.16 - 1.2) * 0.8, yB0 = 0.5 + 0.3 * sin(x * 1.05 - t * 0.13 + 1.9) * 0.8;
    c += cRoyal * 0.18 * (exp(-pow((uv.y - yA0) * 8.0, 2.0)) + exp(-pow((uv.y - yB0) * 8.0, 2.0)));
    // partículas: mais densas à esquerda, cintilando devagar
    vec2 g = vec2(x, uv.y) * 64.0, id = floor(g), f = fract(g) - 0.5;
    float h = h21(id), dens = smoothstep(uAsp * 0.62, 0.0, x) * smoothstep(0.0, 0.25, uv.y) * smoothstep(1.0, 0.7, uv.y);
    float on = step(1.0 - 0.6 * dens, h) * (0.45 + 0.55 * sin(t * 1.2 + h * 40.0));
    c += mix(cEletrico, cBranco, step(0.97, h)) * on * (1.0 - smoothstep(0.08, 0.28, length(f))) * 0.9;
    return c;
  }

  vec3 padrao(float i, vec2 uv, float t) {
    i = mod(i, 5.0);
    if (i < 0.5) return p4(uv, t);
    if (i < 1.5) return p0(uv, t);
    if (i < 2.5) return p1(uv, t);
    if (i < 3.5) return p2(uv, t);
    return p3(uv, t);
  }

  // fundo da formação: linhas digitais que atravessam o painel e se alinham às bordas da logo
  vec3 fundoForma(vec2 uv, float t, float f) {
    vec3 c = fundo(uv) * (1.0 - 0.3 * f);
    // (as linhas que atravessavam o painel foram removidas em 27/11: liam como riscos horizontais artificiais)
    // varredura suave de luz, alinhada aos gabinetes, que só dá vida ao fundo
    float varre = exp(-pow((uv.x - fract(t * 0.025)) * 2.2, 2.0));
    c += cRoyal * 0.05 * varre * (1.0 - 0.5 * f);
    // blocos digitais esparsos, alinhados aos gabinetes, cintilando devagar
    vec2 gb = uv * uGab * 2.0; float hb = h21(floor(gb) + 13.0);
    c += cRoyal * step(0.968, hb) * (0.5 + 0.5 * sin(t * (0.5 + hb * 1.5) + hb * 50.0)) * 0.2 * (1.0 - 0.6 * f);
    return c;
  }

  vec3 formacao(vec2 uv, float t) {
    float f = uForma;
    vec3 c = fundoForma(uv, t, f);
    if (uLogoOk < 0.5) return c;
    vec2 lu = (uv - uLogoRect.xy) / uLogoRect.zw + 0.5;
    if (lu.x < 0.0 || lu.y < 0.0 || lu.x > 1.0 || lu.y > 1.0) return c;
    // contorno exato do arquivo original: limiar de 50% do alfa, com borda antisserrilhada
    float a = texture2D(uLogo, lu).a;
    float w = fwidth(a) * 0.75 + 0.015;
    float m = smoothstep(0.5 - w, 0.5 + w, a);
    // halo azul discreto ao redor da região em formação
    float halo = texture2D(uLogo, lu, 4.0).a;
    c += cEletrico * 0.22 * halo * smoothstep(0.3, 0.9, f) * (1.0 - m);
    // revelação bloco a bloco, na mesma ordem em que os fragmentos chegam
    vec2 cel = floor(lu * vec2(56.0, 28.0));
    float ordem = min(1.0, lu.x * 0.55 + lu.y * 0.15 + h21(cel) * 0.3);
    float rev = smoothstep(ordem * 0.45 + 0.4, ordem * 0.45 + 0.47, f);
    // onda luminosa atravessando a logo quando ela se completa
    float pos = (f - 0.84) / 0.16 * 1.5 - 0.25;
    float onda = exp(-pow((lu.x + (lu.y - 0.5) * 0.25 - pos) * 6.0, 2.0)) * step(0.84, f) * (1.0 - step(0.999, f));
    // estabilização: respiração muito leve (sem piscar)
    float resp = 1.0 + 0.035 * sin(t * 0.8) * smoothstep(0.9, 1.0, f);
    vec3 cl = mix(cBranco, cEletrico, 0.12) * (0.4 + 0.6 * onda) * resp;
    return mix(c, cl, m * rev);
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime;
    float v0 = floor(uVar), fr = fract(uVar);
    vec3 abs_;
    if (uModo > 0.5) abs_ = formacao(uv, t);
    else {
      abs_ = padrao(v0, uv, t);
      if (fr > 0.001) abs_ = mix(abs_, padrao(v0 + 1.0, uv, t), smoothstep(0.0, 1.0, fr));
    }

    vec3 cor = abs_;
    if (uFoto > 0.001) {
      vec2 fu = uv;
      if (uFotoAsp > uAsp) fu.x = (fu.x - 0.5) * uAsp / uFotoAsp + 0.5;
      else fu.y = (fu.y - 0.5) * uFotoAsp / uAsp + 0.5;
      vec3 foto = texture2D(uFotoTex, fu).rgb;
      foto = pow(foto, vec3(1.06)) * 1.12;           // contraste de painel
      cor = mix(abs_, foto, smoothstep(0.0, 1.0, uFoto));
    }

    // gabinetes: calibração levemente irregular + emendas
    vec2 gc = uv * uGab;
    vec2 cell = floor(gc);
    cor *= 0.975 + 0.05 * h21(cell);
    vec2 e = abs(fract(gc) - 0.5);
    // emendas: no máximo 30% de escurecimento, somem quando o gabinete fica pequeno na tela (> ~25 m)
    float fwg = max(fwidth(gc.x), fwidth(gc.y));
    float emenda = max(linha(0.5 - e.x, 0.0), linha(0.5 - e.y, 0.0)) * (1.0 - smoothstep(0.03, 0.08, fwg));
    cor = mix(cor, cor * 0.7, emenda);
    // pixels: só aparecem quando cada LED ocupa mais de ~1 px na tela
    vec2 pg = uv * uRes;
    // a máscara de pixels vira média ANTES do moiré: some quando cada LED ocupa menos de ~1,4 px de tela
    float fw = max(fwidth(pg.x), fwidth(pg.y));
    float vis = 1.0 - smoothstep(0.35, 0.7, fw);
    vec2 pf = abs(fract(pg) - 0.5);
    float msk = 1.0 - smoothstep(0.32, 0.5, max(pf.x, pf.y));
    cor *= mix(1.0, 0.25 + 0.95 * msk, vis * 0.85);

    cor = cor * uIntensidade * uLuz + vec3(0.0012, 0.0014, 0.002);   // nível de preto de LED
    gl_FragColor = vec4(cor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function materialLed({ largura, altura, intensidade = 1.7, varInicial = 0, modo = 0 }) {
  const c = (h) => new THREE.Color(h);
  const m = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uIntensidade: { value: intensidade }, uLuz: { value: 1 },
      uFoto: { value: 0 }, uFotoTex: { value: null }, uFotoAsp: { value: 1 },
      uModo: { value: modo || 0 }, uForma: { value: 0 }, uLogoOk: { value: 0 }, uLogo: { value: null }, uLogoRect: { value: new THREE.Vector4(0.5, 0.5, 0.5, 0.5) },
      uVar: { value: varInicial }, uAsp: { value: largura / altura },
      uGab: { value: new THREE.Vector2(Math.round(largura / 0.5), Math.round(altura / 0.5)) },
      uRes: { value: new THREE.Vector2(Math.round(largura / 0.0039), Math.round(altura / 0.0039)) },
      cNavy: { value: c(COR.blueDeep) }, cRoyal: { value: c(COR.blue) }, cEletrico: { value: c(COR.blue2) }, cBranco: { value: c(COR.text) }
    }])
  });
  return guardar(m);
}

/*
 * Programação do telão principal: abstrato → foto → abstrato → foto…
 * As fotos são carregadas uma de cada vez, só quando a próxima vai entrar.
 * aoMudarFoto(foto|null) avisa a interface (crédito do evento).
 */
export function programacao(material, fotos, aoMudarFoto) {
  const u = material.uniforms;
  const loader = new THREE.TextureLoader();
  const tmp = new THREE.Color(), corFoto = new THREE.Color(COR.blue);
  const cache = new Map();
  let idxFoto = 0, variante = 0, modo = 'abs', inicio = 0, alvoFoto = 0, alvoVar = 0, proxima = null, trocou = false;

  function carregar(i) {
    const f = fotos[i];
    if (!f) return Promise.resolve(null);
    if (cache.has(f.id)) return cache.get(f.id);
    const p = new Promise((ok) => {
      loader.load(f.src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; guardar(t);
        ok({ tex: t, foto: f });
      }, undefined, () => ok(null));
    });
    cache.set(f.id, p);
    return p;
  }
  if (fotos.length) proxima = carregar(0);

  function atualizar(t, dt) {
    const dur = modo === 'abs' ? LED.abstrato : LED.foto;
    if (t - inicio > dur) {
      inicio = t;
      if (modo === 'abs' && proxima) {
        const pr = proxima; proxima = null;
        pr.then((r) => {
          if (!r) { alvoVar = ++variante; return; }
          u.uFotoTex.value = r.tex; u.uFotoAsp.value = r.foto.w / r.foto.h;
          modo = 'foto'; inicio = t; alvoFoto = 1; trocou = false;
          if (r.foto.cor) corFoto.set(r.foto.cor);
          aoMudarFoto && aoMudarFoto(r.foto);
        });
      } else if (modo === 'foto') {
        modo = 'abs'; alvoFoto = 0;
        aoMudarFoto && aoMudarFoto(null);
        idxFoto = (idxFoto + 1) % fotos.length;
        proxima = carregar(idxFoto);
      } else {
        alvoVar = ++variante;
      }
    }
    // a variante troca "por baixo" quando a foto cobre o painel; sem foto, faz crossfade
    if (modo === 'foto' && !trocou && u.uFoto.value > 0.995) { trocou = true; u.uVar.value = alvoVar = ++variante; }
    const k = 1 - Math.exp(-dt * (3 / LED.fade));
    u.uFoto.value += (alvoFoto - u.uFoto.value) * k;
    if (u.uVar.value < alvoVar) u.uVar.value = Math.min(alvoVar, u.uVar.value + dt / LED.fade);
  }

  // cor média aproximada do conteúdo (ilumina a sala via RectAreaLight)
  const corAbs = new THREE.Color(COR.blue).lerp(new THREE.Color(COR.blue2), 0.35);
  function corMedia() {
    return tmp.copy(corAbs).lerp(corFoto, u.uFoto.value);
  }

  return { atualizar, corMedia };
}
