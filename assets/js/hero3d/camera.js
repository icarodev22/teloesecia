/*
 * CÂMERA — dolly pela sala, da entrada até a frente do palco.
 * A rolagem define o alvo do percurso; a câmera o alcança com amortecimento exponencial
 * (para quando a rolagem para, volta quando a rolagem volta, sem saltos).
 */
import * as THREE from 'three';
import { CAMERA, TEMPO } from './config.js';

const suave = (x) => x * x * (3 - 2 * x);   // aceleração e desaceleração nas pontas

/*
 * Dois percursos: 'desktop' (quadro largo) e 'mobile' (quadro alto). O percurso é escolhido pelo
 * FORMATO do quadro, não pela largura da tela: um celular deitado usa o percurso largo, uma janela
 * estreita de desktop usa o alto. Ao girar o aparelho, troca de percurso mantendo o progresso.
 */
const LIMITE_LARGO = 1.15;   // largura/altura do quadro a partir da qual vale o percurso largo
function percurso(cfg) {
  return {
    cfg,
    pos: new THREE.CatmullRomCurve3(cfg.pos.map((p) => new THREE.Vector3(...p)), false, 'centripetal'),
    alvo: new THREE.CatmullRomCurve3(cfg.alvo.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
  };
}

export function criarCamera(mobile) {
  const percursos = { desktop: percurso(CAMERA.desktop), mobile: percurso(CAMERA.mobile) };
  let atual = mobile ? percursos.mobile : percursos.desktop;
  let cfg = atual.cfg, curvaPos = atual.pos, curvaAlvo = atual.alvo;
  const cam = new THREE.PerspectiveCamera(cfg.fov, 1, 0.1, 80);
  const pos = new THREE.Vector3(), alvo = new THREE.Vector3();
  const estado = { atual: 0, alvo: 0, recuo: 0, olharX: 0, olharY: 0, olharAlvoX: 0, olharAlvoY: 0 };

  // progresso da rolagem do Hero (0–1) → progresso do percurso (0–1)
  function definirRolagem(p) {
    estado.alvo = THREE.MathUtils.clamp((p - TEMPO.cameraInicio) / (TEMPO.cameraFim - TEMPO.cameraInicio), 0, 1);
  }
  function definirOlhar(nx, ny) { estado.olharAlvoX = nx; estado.olharAlvoY = ny; }

  function atualizar(dt, imediato) {
    const k = imediato ? 1 : 1 - Math.exp(-dt * CAMERA.amortecimento);
    estado.atual += (estado.alvo - estado.atual) * k;
    if (Math.abs(estado.alvo - estado.atual) < 1e-5) estado.atual = estado.alvo;
    const ko = imediato ? 1 : 1 - Math.exp(-dt * 2.4);
    estado.olharX += (estado.olharAlvoX - estado.olharX) * ko;
    estado.olharY += (estado.olharAlvoY - estado.olharY) * ko;

    const u = suave(estado.atual);
    curvaPos.getPointAt(u, pos);
    curvaAlvo.getPointAt(u, alvo);
    pos.z += estado.recuo;                     // aproximação discreta da abertura
    alvo.x += estado.olharX * cfg.olhar.x;
    alvo.y += estado.olharY * cfg.olhar.y;
    cam.position.copy(pos);
    cam.lookAt(alvo);
    return estado.atual;
  }

  function redimensionar(w, h) {
    cam.aspect = w / h;
    atual = cam.aspect >= LIMITE_LARGO ? percursos.desktop : percursos.mobile;
    cfg = atual.cfg; curvaPos = atual.pos; curvaAlvo = atual.alvo;
    // quadro largo mas pouco largo (1,15–1,2): abre um pouco o campo de visão para manter o painel em quadro
    let fov = cfg.fov;
    if (atual === percursos.desktop && cam.aspect < 1.2) fov += (1.2 - cam.aspect) * 18;
    // celulares estreitos (320–375 px em pé): mantém o mesmo campo horizontal de um quadro 0,75,
    // para o telão não ser cortado nas laterais
    else if (atual !== percursos.desktop && cam.aspect < 0.75) {
      const k = Math.PI / 180;
      fov = Math.min(78, 2 * Math.atan(Math.tan(fov * k / 2) * 0.75 / cam.aspect) / k);
    }
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }

  return { cam, estado, definirRolagem, definirOlhar, atualizar, redimensionar, get largo() { return atual === percursos.desktop; } };
}
