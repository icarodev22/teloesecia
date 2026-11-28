/*
 * Materiais compartilhados (PBR) e registro de recursos para descarte.
 * Toda geometria, material e textura criada pela sala passa por "guardar",
 * e "descartar" libera tudo da GPU quando o Hero 3D é desmontado.
 */
import * as THREE from 'three';
import { COR } from './config.js';
import { texGrade, texHalo, texLavagem, texGranulado, texLaminado, texEscovado, texGradeRelevo, texPalco } from './texturas.js';

const recursos = new Set();

/*
 * Correção no LTC das luzes de área (r170): quando a direção de visão coincide com a normal,
 * normalize(V - N·dot(V,N)) vira NaN, e o pixel sai preto (ou espalha blocos pretos nos mipmaps
 * do reflexo do piso). Usa uma tangente qualquer nesse caso. Só troca uma linha do chunk.
 */
{
  const ch = 'lights_physical_pars_fragment', alvo = 'T1 = normalize( V - N * dot( V, N ) );';
  if (THREE.ShaderChunk[ch].includes(alvo)) {
    THREE.ShaderChunk[ch] = THREE.ShaderChunk[ch].replace(alvo,
      'vec3 tLtc = V - N * dot( V, N ); if ( dot( tLtc, tLtc ) < 1e-8 ) tLtc = abs( N.y ) < 0.99 ? cross( N, vec3( 0.0, 1.0, 0.0 ) ) : cross( N, vec3( 1.0, 0.0, 0.0 ) ); T1 = normalize( tLtc );');
  }
}
/* anisotropia máxima do hardware (preenchida pelo main.js antes de criar a cena) */
export const ANISO = { max: 8 };
// window.__tcTex: gancho do main.js para decodificar fora da thread principal e enviar à GPU antes do uso
export function guardar(r) { if (r) { recursos.add(r); if (r.isTexture && window.__tcTex) window.__tcTex(r); } return r; }
export function descartar() {
  recursos.forEach((r) => { try { r.dispose(); } catch (e) { /* já liberado */ } });
  recursos.clear();
}

/*
 * Antialiasing especular (geometria fina e curva: tubos de treliça, bordas metálicas).
 * Aumenta a rugosidade onde a normal muda mais rápido que um pixel (variação medida com dFdx/dFdy),
 * eliminando o brilho que cintila durante o movimento da câmera. Compatível com o r170 (onBeforeCompile).
 */
export function aaEspecular(m) {
  m.onBeforeCompile = (sh) => {
    // no r170 a normal só existe depois de normal_fragment_maps; a rugosidade ainda não foi usada pela luz ali
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 aaDx = dFdx(normal), aaDy = dFdy(normal);
      float aaVar = 0.25 * (dot(aaDx, aaDx) + dot(aaDy, aaDy));
      roughnessFactor = sqrt(clamp(roughnessFactor * roughnessFactor + min(2.0 * aaVar, 0.2), 0.0, 1.0));`);
  };
  m.customProgramCacheKey = () => 'aaEspecular';
  return m;
}

export function criarMateriais() {
  const std = (o) => guardar(aaEspecular(new THREE.MeshStandardMaterial(o)));
  const halo = guardar(texHalo());
  const lavagem = guardar(texLavagem());
  const grade = guardar(texGrade());
  grade.repeat.set(3, 1); grade.anisotropy = ANISO.max;
  // microdetalhe (mapas de dados, sem sRGB): só onde muda a leitura da superfície
  // um único granulado: a pintura texturizada e a poliuréia diferem pela intensidade (normalScale)
  const granGrosso = guardar(texGranulado(9, true)), granFino = granGrosso;
  const laminado = guardar(texLaminado()), escovado = guardar(texEscovado()), gradeRel = guardar(texGradeRelevo());
  gradeRel.repeat.set(3, 1); escovado.repeat.set(1, 6);
  const juntas = guardar(texPalco()); juntas.repeat.set(10, 6.8);     // praticáveis 2 × 1 m no palco de 20 × 6,8 m
  const N = (v) => new THREE.Vector2(v, v);

  return {
    // arquitetura
    parede: std({ color: 0x121b33, roughness: 0.86, metalness: 0 }),
    paredeFundo: std({ color: 0x070a12, roughness: 0.9, metalness: 0 }),
    ripa: std({ color: 0x182544, roughness: 0.66, metalness: 0.05 }),
    pilastra: std({ color: 0x080b13, roughness: 0.55, metalness: 0.2 }),
    teto: std({ color: 0x05070c, roughness: 0.95 }),
    // arquitetura construída (arquitetura.js): valores de superfícies reais, paleta navy/grafite
    fundoAcustico: std({ color: 0x05070c, roughness: 0.95, metalness: 0 }),            // fundo das frestas
    tecido: std({ color: 0x1c2640, roughness: 0.92, metalness: 0 }),                   // painel acústico em tecido navy
    tecidoGrafite: std({ color: 0x181a20, roughness: 0.9, metalness: 0 }),             // painel da logo
    lambri: std({ color: 0x16181e, roughness: 0.48, metalness: 0.12 }),                // laminado grafite (faixa inferior)
    estrutura: std({ color: 0x0f1218, roughness: 0.72, metalness: 0 }),                // colunas, sancas, pórtico (pintura fosca)
    ripaAlta: std({ color: 0x141c33, roughness: 0.7, metalness: 0 }),
    laje: std({ color: 0x1d212a, roughness: 0.92, metalness: 0 }),
    gesso: std({ color: 0x15181f, roughness: 0.88, metalness: 0 }),
    vigaAco: std({ color: 0x2a2f38, roughness: 0.5, metalness: 0.5 }),                // aço estrutural pintado
    duto: std({ color: 0x1a1d23, roughness: 0.42, metalness: 0.6 }),                  // duto metálico pintado acetinado
    requadro: std({ color: 0x23272f, roughness: 0.3, metalness: 0.85 }),              // alumínio escuro do vão do LED
    // palco e acabamentos
    palcoTopo: std({ color: 0x17191f, roughness: 0.42, roughnessMap: juntas, metalness: 0.1 }),
    palcoBorda: std({ color: 0x2a2e36, roughness: 0.32, metalness: 0.9 }),               // perfil de alumínio preto do palco
    palcoFace: std({ color: 0x040507, roughness: 0.95, metalness: 0 }),   // saia de palco (tecido)
    preto: std({ color: 0x0b0d11, roughness: 0.5, metalness: 0.35 }),
    pretoFosco: std({ color: 0x0d0f13, roughness: 0.8, metalness: 0.1 }),
    moldura: std({ color: 0x0a0b0e, roughness: 0.35, metalness: 0.6 }),
    // estruturas metálicas (alumínio anodizado escuro)
    trelica: std({ color: 0xb4bcc9, roughness: 0.3, roughnessMap: escovado, metalness: 0.95 }),   // alumínio escovado
    aco: std({ color: 0x23262d, roughness: 0.45, metalness: 0.6 }),                                // aço pintado
    // equipamentos
    corpoLuz: std({ color: 0x15171c, roughness: 0.6, metalness: 0.3, normalMap: granFino, normalScale: N(0.15) }),   // pintura texturizada
    plasticoTec: std({ color: 0x0f1115, roughness: 0.45, metalness: 0.05 }),                                          // plástico técnico (painéis, tampas)
    caixa: std({ color: 0x121419, roughness: 0.75, metalness: 0.05, normalMap: granGrosso, normalScale: N(0.22) }),   // poliuréia preta fosca
    gradeCaixa: std({ map: grade, color: 0xffffff, roughness: 0.5, metalness: 0.55, normalMap: gradeRel, normalScale: N(0.5) }),
    cadeira: std({ color: 0x1c2846, roughness: 0.74, metalness: 0.05 }),
    caseCorpo: std({ color: 0x15171c, roughness: 0.6, metalness: 0.1, normalMap: laminado, normalScale: N(0.18) }),   // laminado ABS
    aluminio: std({ color: 0xaeb5c2, roughness: 0.3, metalness: 0.95 }),
    borracha: std({ color: 0x0a0b0d, roughness: 0.9, metalness: 0 }),
    cadeiraPe: std({ color: 0x1c1f26, roughness: 0.35, metalness: 0.9 }),
    vidro: std({ color: 0x0b1a40, roughness: 0.08, metalness: 0.2, emissive: COR.blueDeep, emissiveIntensity: 0.6 }),
    // emissivos (luz de verdade vem das lâmpadas; estes são as fontes visíveis)
    fitaAzul: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(COR.blue2).multiplyScalar(2.2) })),
    fitaAzulSuave: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(COR.blue).multiplyScalar(1.1) })),
    fitaBranca: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(COR.text).multiplyScalar(1.6) })),
    fitaTeto: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xcfdcff).multiplyScalar(0.45) })),
    lente: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe8ff).multiplyScalar(2.4) })),
    // lente de vidro: superfície polida (reflete o ambiente) com a emissão por trás
    // rugosidade mínima 0,14: abaixo disso o brilho especular dos spots estoura o buffer HalfFloat do bloom
    lenteVidro: std({ color: 0x05070c, roughness: 0.14, metalness: 0, emissive: 0xdfe8ff, emissiveIntensity: 2.0 }),
    lenteVidroAzul: std({ color: 0x05070c, roughness: 0.14, metalness: 0, emissive: COR.blue2, emissiveIntensity: 2.4 }),
    lenteApagada: std({ color: 0x0a0d14, roughness: 0.14, metalness: 0.1, emissive: 0x9fb4e6, emissiveIntensity: 0.35 }),
    lenteAzul: guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color(COR.blue2).multiplyScalar(0.9) })),
    // aditivos: halos e lavagens de luz
    halo: guardar(new THREE.MeshBasicMaterial({ map: halo, color: 0xcfdcff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
    haloAzul: guardar(new THREE.MeshBasicMaterial({ map: halo, color: COR.blue2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
    lavagemAzul: guardar(new THREE.MeshBasicMaterial({ map: lavagem, color: new THREE.Color(COR.blue).multiplyScalar(0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
    lavagemBranca: guardar(new THREE.MeshBasicMaterial({ map: lavagem, color: new THREE.Color(0xbfd0ff).multiplyScalar(0.22), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  };
}

/* Fábrica de geometrias reaproveitadas */
export function caixa(w, h, d) { return guardar(new THREE.BoxGeometry(w, h, d)); }
export function cilindro(rt, rb, h, seg, aberto) { return guardar(new THREE.CylinderGeometry(rt, rb, h, seg || 16, 1, !!aberto)); }
export function plano(w, h) { return guardar(new THREE.PlaneGeometry(w, h)); }
