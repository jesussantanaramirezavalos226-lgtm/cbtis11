// ==================== EXTENSIÓN DE ESTADO, DIFICULTAD Y NUEVAS TRAMAS ====================
const DIFFICULTY = {
  enemyDmgMult: 1.48,     // Los enemigos pegan más duro
  enemySpdMult: 1.18,     // Enemigos más rápidos y agresivos
  qteWindow: 0.76,        // Menos tiempo para el Círculo Crítico (más retador)
  prefectoSuspRate: 1.35, // Moto Moto detecta más rápido
  bossHealCD: 45          // Cooldown del apoyo de Lesly
};

Object.assign(state, {
  storyAct: 1,
  labKey: false,
  rudolfInfected: true,     // Accidente activo en Lab 102 hasta derrotar a Hulk Rudolf
  hulkUnlocked: true,
  hulkDefeated: false,
  carQuestUnlocked: false,
  carChaseActive: false,
  carChaseDone: false,
  carCheckpoint: 0,
  carTimer: 65,
  inCar: false,
  // Trama de Alonso con las mujeres
  alonsoStage: 0,           // 0: inicio, 1: misión Lala, 2: aro encontrado, 3: entregado, 4: Chavas de 4to
  alonsoRingFound: false,
  alonsoGalantBuff: false,
  // Nuevos NPCs y extras
  leslyBuffCD: 0,
  cuvontesStep: 0,
  cuvontesDone: false,
  derekBugFixed: false,
  dogsPetted: new Set(),
  // Nuevos poderes desbloqueables
  gammaPower: false,        // Tecla Y: Salto Sísmico Gamma (al curar a Hulk Rudolf)
  shieldPower: false,       // Tecla N: Escudo Electromagnético (Izak)
  chainPower: false,        // Tecla M: Relámpago en Cadena (trama de Alonso)
  shieldAuraTimer: 0
});

// ==================== 2. SQUAD PROFILES & PORTRAITS ====================
const SQUAD = [
  {
    id: 0, name: "Jesús", title: "El Papi God", voicePitch: 300, voiceType: 'sine',
    hoodieColor: "#3a3d45", hoodUp: false, hasHoodie: true, hasGlasses: false,
    hairStyle: "messy", poloColor: "#26282e", pantsColor: 0x1b1d24, skinColor: "#d9a482",
    buildW: 1.04, backpackColor: 0x2b2d42, isPapiGod: true, hunch: 0
  },
  {
    id: 1, name: "Alonso", title: "PC Gamer (Escoliosis)", voicePitch: 375, voiceType: 'triangle',
    hoodieColor: "#171920", hoodUp: true, hasHoodie: true, hasGlasses: true,
    hairStyle: "curly", poloColor: "#7b1e32", pantsColor: 0x16181f, skinColor: "#dfab87",
    buildW: 0.98, backpackColor: 0x06d6a0, hunch: 0.25
  },
  {
    id: 2, name: "Frank", title: "Chill & Play 5", voicePitch: 430, voiceType: 'triangle',
    hoodieColor: "#d62828", hoodUp: false, hasHoodie: false, hasGlasses: true,
    hairStyle: "bangs", poloColor: "#d62828", pantsColor: 0x2f3542, skinColor: "#d69e7a",
    buildW: 1.12, backpackColor: 0x1d3557, hunch: 0
  },
  {
    id: 3, name: "Rudolf", title: "Contactos & Abrazos", voicePitch: 395, voiceType: 'square',
    hoodieColor: "#1d1f26", hoodUp: false, hasHoodie: true, hasGlasses: false,
    hairStyle: "bangs", poloColor: "#a4161a", pantsColor: 0x2b3a55, skinColor: "#e2b08d",
    buildW: 1.02, backpackColor: 0x3a86ff, hunch: 0
  }
];

function drawPortrait(cEl, p) {
  const ctx = cEl.getContext('2d'), w = cEl.width, h = cEl.height;
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, p.bgTop || '#3c2547'); g.addColorStop(1, p.bgBot || '#16131f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  if (p.isDog) {
    ctx.fillStyle = p.furColor || '#d4a373';
    ctx.beginPath(); ctx.arc(48, 54, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.earColor || '#8d5b3e';
    ctx.beginPath(); ctx.ellipse(27, 46, 8, 16, 0.3, 0, Math.PI * 2); ctx.ellipse(69, 46, 8, 16, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1715';
    ctx.beginPath(); ctx.arc(39, 50, 3.5, 0, Math.PI * 2); ctx.arc(57, 50, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(48, 60, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4d8d';
    ctx.beginPath(); ctx.arc(48, 70, 5, 0, Math.PI); ctx.fill();
    return;
  }
  if (p.isUfo) {
    ctx.fillStyle = '#06d6a0'; ctx.beginPath(); ctx.ellipse(48, 52, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(38, 48, 7, 10, -0.25, 0, Math.PI * 2); ctx.ellipse(58, 48, 7, 10, 0.25, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (p.longHair) {
    ctx.fillStyle = p.hairColor || '#2b1810';
    ctx.beginPath(); ctx.roundRect(22, 34, 52, 54, 16); ctx.fill();
  }
  ctx.fillStyle = p.isHulk ? '#2b9348' : (p.hasHoodie ? p.hoodieColor : (p.poloColor || '#d62828'));
  ctx.beginPath(); ctx.roundRect(14, 68, 68, 34, 18); ctx.fill();
  if (p.hasHoodie && p.hoodUp) { ctx.fillStyle = p.hoodieColor; ctx.beginPath(); ctx.arc(48, 46, 30, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = p.isHulk ? '#55a630' : (p.skinColor || '#dfab87');
  ctx.beginPath(); ctx.arc(48, 48, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hairColor || '#1b1715'; ctx.beginPath(); ctx.arc(48, 38, 22, Math.PI, Math.PI * 2); ctx.fill();
  if (p.hairStyle === 'messy' || p.hairStyle === 'curly') {
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(48 + i * 8, 33 + Math.abs(i) * 1.5, 7, 0, Math.PI * 2); ctx.fill(); }
  } else ctx.fillRect(28, 28, 40, 10);
  if (p.hasCap) {
    ctx.fillStyle = p.capColor || '#1d3557';
    ctx.beginPath(); ctx.arc(48, 34, 23, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(46, 31, 30, 6);
  }
  ctx.fillStyle = p.isHulk ? '#d9ed92' : '#1b1715';
  ctx.beginPath(); ctx.arc(39, 49, 3.2, 0, Math.PI * 2); ctx.arc(57, 49, 3.2, 0, Math.PI * 2); ctx.fill();
  if (p.hasGlasses) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2.8;
    ctx.strokeRect(30, 42, 16, 12); ctx.strokeRect(50, 42, 16, 12);
    ctx.beginPath(); ctx.moveTo(46, 48); ctx.lineTo(50, 48); ctx.stroke();
  }
  if (p.isBully || p.isHulk) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(31, 41); ctx.lineTo(45, 45); ctx.moveTo(65, 41); ctx.lineTo(51, 45); ctx.stroke();
  }
  ctx.strokeStyle = p.isHulk ? '#1b4332' : '#5c2b29'; ctx.lineWidth = 2.2; ctx.beginPath();
  if (p.isBully || p.isHulk) ctx.arc(48, 63, 7, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(48, 56, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (p.isPapiGod) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('✦', 72, 24); }
  if (p.isHeart) { ctx.fillStyle = '#ff4d8d'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('❤', 70, 24); }
}
document.querySelectorAll('canvas[data-pchar]').forEach(c => drawPortrait(c, SQUAD[parseInt(c.dataset.pchar, 10)]));

// ==================== 8. 3D CHARACTERS, HULK RUDOLF, DOGS & PARTICLES ====================
function makeFaceTex(p) {
  return makeTex(256, 256, (ctx) => {
    ctx.fillStyle = p.isHulk ? '#55a630' : (p.skinColor || '#dfab87');
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#1b1715';
    if (p.isBully || p.isHulk) {
      ctx.beginPath(); ctx.moveTo(52, 84); ctx.lineTo(106, 100); ctx.lineTo(106, 108); ctx.lineTo(52, 92); ctx.fill();
      ctx.beginPath(); ctx.moveTo(204, 84); ctx.lineTo(150, 100); ctx.lineTo(150, 108); ctx.lineTo(204, 92); ctx.fill();
    } else {
      ctx.fillRect(56, 92, 48, 8); ctx.fillRect(152, 92, 48, 8);
    }
    ctx.fillStyle = p.isHulk ? '#d9ed92' : '#fff';
    ctx.beginPath(); ctx.ellipse(80, 118, 16, 12, 0, 0, Math.PI * 2); ctx.ellipse(176, 118, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.isHulk ? '#1b4332' : '#1b1715';
    ctx.beginPath(); ctx.arc(80, 118, 8.5, 0, Math.PI * 2); ctx.arc(176, 118, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(83, 114, 2.5, 0, Math.PI * 2); ctx.arc(179, 114, 2.5, 0, Math.PI * 2); ctx.fill();
    if (p.isHeart) {
      ctx.fillStyle = 'rgba(255, 77, 141, 0.35)';
      ctx.beginPath(); ctx.arc(54, 150, 15, 0, Math.PI * 2); ctx.arc(202, 150, 15, 0, Math.PI * 2); ctx.fill();
    }
    if (p.hasGlasses) {
      ctx.strokeStyle = '#101014'; ctx.lineWidth = 8; ctx.strokeRect(48, 98, 64, 38); ctx.strokeRect(144, 98, 64, 38);
      ctx.beginPath(); ctx.moveTo(112, 114); ctx.lineTo(144, 114); ctx.stroke();
    }
    ctx.strokeStyle = p.isHulk ? '#1b4332' : '#5c2b29'; ctx.lineWidth = 5; ctx.beginPath();
    if (p.isBully || p.isHulk) ctx.arc(128, 190, 22, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(128, 174, 22, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  });
}

function makeTorsoTex(p) {
  return makeTex(256, 256, (ctx) => {
    if (p.isHulk) {
      ctx.fillStyle = '#38b000'; ctx.fillRect(0, 0, 256, 256);
      // Restos rasgados de la sudadera negra de Rudolf
      ctx.fillStyle = '#1d1f26';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(75, 0); ctx.lineTo(42, 68); ctx.lineTo(0, 44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(181, 0); ctx.lineTo(214, 68); ctx.lineTo(256, 44); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1b4332'; ctx.lineWidth = 6;
      ctx.strokeRect(32, 34, 82, 58); ctx.strokeRect(142, 34, 82, 58);
      ctx.strokeRect(64, 112, 128, 32); ctx.strokeRect(64, 152, 128, 32);
      return;
    }
    if (p.hasHoodie) {
      ctx.fillStyle = p.hoodieColor || '#191b22'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(106, 20); ctx.lineTo(104, 108); ctx.moveTo(150, 20); ctx.lineTo(152, 108); ctx.stroke();
      if (p.shirtText) {
        ctx.fillStyle = '#06d6a0'; ctx.font = 'bold 20px monospace'; ctx.fillText(p.shirtText, 24, 165);
      }
    } else {
      ctx.fillStyle = p.poloColor || '#d62828'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Fredoka, sans-serif'; ctx.fillText(p.shirtText || 'CBTIS 011', 26, 114);
    }
  });
}

function buildCharMesh(p) {
  const root = new THREE.Group();
  const bodyWrap = new THREE.Group(); root.add(bodyWrap);
  const wS = p.buildW || 1.0, sc = p.scale || 1.0; bodyWrap.scale.setScalar(sc);

  const shadowBlob = new THREE.Mesh(
    new THREE.CircleGeometry(0.45 * wS, 14),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
  );
  shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.y = 0.02; root.add(shadowBlob);

  const skinM = new THREE.MeshLambertMaterial({ color: p.isHulk ? 0x55a630 : (p.skinColor || 0xdfab87) });
  const hairM = new THREE.MeshLambertMaterial({ color: p.hairColor || 0x1b1715 });
  const pantsM = new THREE.MeshLambertMaterial({ color: p.isHulk ? 0x5a189a : (p.pantsColor || 0x1b1d24) });
  const shoeM = new THREE.MeshLambertMaterial({ color: p.isHulk ? 0x38b000 : 0xf8f9fa });
  const hM = new THREE.MeshLambertMaterial({ color: p.hoodieColor || 0x191b22 });
  const tM = new THREE.MeshLambertMaterial({ map: makeTorsoTex(p) });
  const fM = new THREE.MeshLambertMaterial({ map: makeFaceTex(p) });
  const sideM = p.isHulk ? skinM : (p.hasHoodie ? hM : new THREE.MeshLambertMaterial({ color: p.poloColor || 0xd62828 }));

  const upper = new THREE.Group(); upper.position.y = 0.78;
  if (p.hunch) upper.rotation.x = p.hunch;
  bodyWrap.add(upper);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68 * wS, 0.82, 0.38 * wS), [sideM, sideM, sideM, sideM, tM, sideM]);
  torso.position.y = 0.4; torso.castShadow = true; upper.add(torso);

  if (p.backpackColor) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.24), new THREE.MeshLambertMaterial({ color: p.backpackColor }));
    bp.position.set(0, 0.42, -0.28 * wS); bp.castShadow = true; upper.add(bp);
  }

  const headG = new THREE.Group(); headG.position.y = 1.1;
  const headB = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), [skinM, skinM, hairM, skinM, fM, hairM]);
  headB.castShadow = true; headG.add(headB);
  const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), hairM); hTop.position.set(0, 0.3, -0.02); headG.add(hTop);
  if (p.longHair) {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.22), hairM);
    backHair.position.set(0, -0.05, -0.24); headG.add(backHair);
  }
  if (p.hasCap) {
    const capM = new THREE.MeshLambertMaterial({ color: p.capColor || 0x1d3557 });
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), capM); capTop.position.set(0, 0.33, 0); headG.add(capTop);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.28), capM); visor.position.set(0, 0.24, 0.36); headG.add(visor);
  }
  if (p.hoodUp) {
    const hT = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), hM); hT.position.set(0, 0.34, -0.03); headG.add(hT);
    const hB = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.14), hM); hB.position.set(0, 0.04, -0.31); headG.add(hB);
  }
  if (p.hasBook) {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.42), new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
    bk.position.set(-0.46, 0.22, 0.24); upper.add(bk);
  }
  upper.add(headG);

  function mkArm(s) {
    const pv = new THREE.Group(); pv.position.set(s * (0.45 * wS), 0.74, 0);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.2 * (p.isHulk ? 1.38 : 1), 0.56, 0.2 * (p.isHulk ? 1.38 : 1)), sideM);
    a.position.y = -0.26; a.castShadow = true; pv.add(a);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.18 * (p.isHulk ? 1.45 : 1), 0.16, 0.18 * (p.isHulk ? 1.45 : 1)), skinM);
    hand.position.y = -0.56; pv.add(hand);
    upper.add(pv); return pv;
  }
  function mkLeg(s) {
    const pv = new THREE.Group(); pv.position.set(s * 0.18 * (p.isHulk ? 1.22 : 1), 0.78, 0);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.24 * (p.isHulk ? 1.28 : 1), 0.66, 0.24 * (p.isHulk ? 1.28 : 1)), pantsM);
    l.position.y = -0.33; l.castShadow = true; pv.add(l);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.34), shoeM); sh.position.set(0, -0.71, 0.04); pv.add(sh);
    bodyWrap.add(pv); return pv;
  }

  const rArm = mkArm(1);
  const batMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xd9e2ec, metalness: 0.8, roughness: 0.2 }));
  batMesh.position.set(0, -0.55, 0.35); batMesh.rotation.x = Math.PI / 3; batMesh.visible = false; rArm.add(batMesh);
  const gunMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.52), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  gunMesh.position.set(0, -0.5, 0.28); gunMesh.visible = false; rArm.add(gunMesh);

  return { root, bodyWrap, upper, headG, batMesh, gunMesh, leftArm: mkArm(-1), rightArm: rArm, leftLeg: mkLeg(-1), rightLeg: mkLeg(1), walkPhase: 0, baseScale: sc };
}

function buildDogMesh(furHex, earHex, scale = 1.0, collarHex = 0xe63946) {
  const g = new THREE.Group();
  const mFur = new THREE.MeshLambertMaterial({ color: furHex });
  const mEar = new THREE.MeshLambertMaterial({ color: earHex });
  const mCol = new THREE.MeshLambertMaterial({ color: collarHex });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.88), mFur);
  body.position.y = 0.44; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.42), mFur);
  head.position.set(0, 0.72, 0.44); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), mEar);
  snout.position.set(0, 0.65, 0.68); g.add(snout);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.14), mCol);
  collar.position.set(0, 0.56, 0.36); g.add(collar);
  [-0.17, 0.17].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), mEar);
    ear.position.set(ex, 0.82, 0.4); g.add(ear);
  });
  [[-0.15, 0.28], [0.15, 0.28], [-0.15, -0.28], [0.15, -0.28]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), mEar);
    leg.position.set(lx, 0.15, lz); g.add(leg);
  });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), mFur);
  tail.position.set(0, 0.66, -0.46); tail.rotation.x = -0.6; g.add(tail);
  g.scale.setScalar(scale);
  return { group: g, tail };
}

const particles = [], projectiles = [];
function spawnParticles(pos, count, color, speed = 4, up = 3.5, life = 0.65, size = 0.2) {
  const mat = new THREE.MeshBasicMaterial({ color });
  const geo = new THREE.OctahedronGeometry(size, 0);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat); m.position.copy(pos);
    const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random() * 0.7) * speed;
    scene.add(m);
    particles.push({ mesh: m, vel: new THREE.Vector3(Math.cos(a) * sp, (0.4 + Math.random() * 0.8) * up, Math.sin(a) * sp), life, maxLife: life });
  }
}

function spawnFloatingNum(worldPos, text, color = '#ffd166') {
  const v = worldPos.clone().project(camera); if (v.z > 1) return;
  const el = document.createElement('div');
  el.className = 'dmg-num'; el.textContent = text; el.style.color = color;
  el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
  document.getElementById('floating-layer').appendChild(el);
  setTimeout(() => el.remove(), 850);
}

// ==================== 10. AUTONOMOUS LIVING SQUAD AI ====================
function makeTag(parent, name, icon = "💬") {
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.54),
    new THREE.MeshBasicMaterial({ map: signTex(`${icon} ${name}`, "", "#16131f", "#ffd166", "#7b1e32"), transparent: true })
  );
  tag.position.set(0, 2.85, 0); parent.add(tag); return tag;
}

function spawnSquad(charId) {
  // Si Rudolf está convertido en Hulk en el Lab 102, no puedes cambiar a él todavía
  if (charId === 3 && state.rudolfInfected && !state.hulkDefeated) {
    showToast("☢️ ¡Rudolf se transformó en Hulk en el Lab 102! Derrótalo primero para recuperarlo.", "#55a630");
    return;
  }

  state.charId = charId;
  document.querySelectorAll('[data-switch]').forEach(b => b.classList.toggle('active', parseInt(b.dataset.switch, 10) === charId));
  if (player.mesh) scene.remove(player.mesh.root);
  player.mesh = buildCharMesh(SQUAD[charId]);
  player.mesh.root.position.copy(player.pos);
  scene.add(player.mesh.root);
  equipWeapon(state.curWeapon);

  squadAI.forEach(ai => { scene.remove(ai.mesh.root); ai.bubbleEl.remove(); });
  npcs = npcs.filter(n => !n.isSquadAI);
  squadAI = [];

  const startSpots = [
    new THREE.Vector3(2, 0.86, 30),
    new THREE.Vector3(-34, 0.16, -34),
    new THREE.Vector3(-28, 0, 24),
    new THREE.Vector3(-8, 0, 44)
  ];

  SQUAD.filter(s => s.id !== charId && !(s.id === 3 && state.rudolfInfected && !state.hulkDefeated)).forEach(p => {
    const m = buildCharMesh(p);
    m.root.position.copy(startSpots[p.id]);
    const tag = makeTag(m.root, p.name, "⭐");
    scene.add(m.root);

    const bEl = document.createElement('div');
    bEl.className = 'npc-bubble'; bEl.style.display = 'none';
    document.getElementById('floating-layer').appendChild(bEl);

    const ai = {
      isSquadAI: true, profile: p, name: p.name, role: p.title, mesh: m, tag,
      pos: startSpots[p.id].clone(), target: startSpots[p.id].clone(),
      state: 'wander', timer: 1 + Math.random() * 3, bubbleEl: bEl, bubbleTimer: 0,
      getDialogue: () => getSquadDialogue(p)
    };
    squadAI.push(ai);
    npcs.push(ai);
  });
  updateHUD();
}

function sayBubble(ai, text, dur = 3.5) {
  ai.bubbleEl.textContent = `${ai.name}: "${text}"`;
  ai.bubbleEl.style.display = 'block';
  ai.bubbleTimer = dur;
}

function getSquadDialogue(p) {
  if (p.id === 0) {
    const readyUfoPeace = state.storyClues.size >= 4 && state.bullyDefeated && state.superPower && state.rep >= 90;
    const readyUfoWar = state.hulkDefeated && state.weapons.filter(Boolean).length >= 3;
    const readyArson = state.pyroKit && state.pranksDone >= 5 && state.carChaseDone;
    const readyFestival = state.storyClues.size >= 4 && state.bullyDefeated && state.explosionDone && state.hulkDefeated && state.carChaseDone && state.hellQuestDone;

    return {
      text: readyFestival
        ? "¡LO LOGRAMOS COMPAS! Salvamos el Expediente Guinda, derrotamos a Fer, curamos a Rudolf de su mutación Hulk, escapamos en auto y conquistamos el Inframundo. ¡Hasta Lesly está súper orgullosa!"
        : `¡Qué onda compa! Aquí Jesús echando la buena vibra con Lesly cerca del Domo. Los Finales Épicos ya no se regalan, hay que sudarlos: Pistas ${state.storyClues.size}/4 • Fer: ${state.bullyDefeated ? '✅' : '❌'} • Hulk Rudolf: ${state.hulkDefeated ? '✅' : '❌'} • Fuga Auto: ${state.carChaseDone ? '✅' : '❌'} • Infierno: ${state.hellQuestDone ? '✅' : '❌'}.`,
      choices: [
        {
          label: readyUfoPeace ? "🛸 ¡Invocar OVNI en Paz! (Final 1 LISTO)" : "🔒 Final 1 OVNI Paz (Req: 4 Pistas + Fer + Núcleo + 90 Rep)",
          action: () => {
            if (readyUfoPeace) triggerUfoEnding(true);
            else showToast("🔒 Te falta reputación (90), las 4 pistas, vencer a Fer o el Núcleo Cósmico.", "#ef476f");
          }
        },
        {
          label: readyUfoWar ? "🔫 ¡Guerra contra los OVNIs! (Final 2 LISTO)" : "🔒 Final 2 Guerra OVNI (Req: Curar a Hulk Rudolf + 3 Armas)",
          action: () => {
            if (readyUfoWar) triggerUfoEnding(false);
            else showToast("🔒 Primero derrota y cura a Hulk Rudolf en el Lab 102 y ten 3 armas.", "#ef476f");
          }
        },
        {
          label: readyArson ? "🔥 ¡Quemar el Plantel! (Final 3 LISTO)" : "🔒 Final 3 Caos Total (Req: Pirotecnia + 5 Travesuras + Fuga Auto)",
          action: () => {
            if (readyArson) triggerArsonEnding();
            else showToast("🔒 Necesitas Pirotecnia ($300), las 5 travesuras de Román y completar la Fuga en Auto.", "#ef476f");
          }
        },
        {
          label: readyFestival ? "🎉 ¡Gran Festival de la Victoria! (Final 5 VERDADERO)" : "🔒 Final 5 Verdadero (Req: Completar toda la Saga del 011)",
          action: () => {
            if (readyFestival) triggerFestivalEnding();
            else showToast("🔒 Completa todos los actos de la Bitácora (J) para el Final Verdadero.", "#ef476f");
          }
        }
      ]
    };
  }
  if (p.id === 1) {
    return {
      text: state.alonsoGalantBuff
        ? "¡Qué onda bro! Ya no le tengo miedo a las mujeres, hasta me puse a platicar de postura ergonómica con Derek de Programación. ¡Prueba mi Relámpago en Cadena (M)!"
        : "Eh... ¡qué onda! Me urge ayudar a Rudolf en el Lab 102, pero también quiero demostrarle a Las Chavas de 4to y a Lala que puedo hablar sin salir corriendo. ¡Úsame con F2!",
      choices: [
        { label: "💘 ¿Cómo empiezo tu historia con las chavas?", reply: "Cámbiate a mí (F2) y habla primero con Andrea o con Lala Sánchez en el Jardín Redes Sociales." },
        { label: "💻 ¿Qué opinas de Derek de Programación?", reply: "¡Ese carnal tiene peor escoliosis que yo! Pero sabe hacks brutales, búscalo cerca de la Biblioteca." }
      ]
    };
  }
  if (p.id === 2) {
    return {
      text: state.carChaseDone
        ? "¡ESTUVO BRUTAL ESA PERSECUCIÓN! Manejaste como leyenda por toda la Alfredo Eguiarte y Plaza Dila. Al rato nos echamos unas retas en el Billar El 011 o en mi Play 5."
        : "¡Qué onda bro! Todo chill, aunque sí me sacó de onda ver a Rudolf todo verde y gigante atrás del Lab 102. Cuando lo curemos, agarramos el auto deportivo de afuera para sacar el disco duro de Izak.",
      choices: [
        { label: "🚗 ¿Dónde está el auto para la fuga?", reply: "Afuera de la entrada en Calle Alfredo Eguiarte; habla con Izak cuando derrotemos a Hulk Rudolf." },
        { label: "🎱 ¿Vamos al Billar El 011?", reply: "¡De una! Cruzando hacia Plaza Dila a la derecha está el Pool Club." }
      ]
    };
  }
  return {
    text: "¡NO MANCHES COMPAAA! Gracias por sacarme esos químicos gamma a trancazos... ¡sentí que podía abrazar un camión entero! 👀 Ya aprendí mi lección: nada de pociones del Lab 102 para buscar novia.",
    choices: [
      { label: "🤗 Devolver abrazo normal (sin radiación)", reply: "¡Jaja ya sin radiación, puro cariño de compas! 👀" },
      { label: "💥 ¿Qué fue exactamente lo que tomaste?", reply: "Mezclé una soda energética caducada con el matraz verde del Profe Benavides... ¡y pum, Hulk Rudolf!" }
    ]
  };
}

// ==================== 11. WORLD NPCS (LESLY, CUVONTES, DEREK, MATI, 4 PERROS, FER, HULK RUDOLF & CAST) ====================
let contactoPos = new THREE.Vector3(-24, 0, -84);
const hoopSpots = [new THREE.Vector3(-60, 0, 24), new THREE.Vector3(-42, 0, 24)];
let hoopCooldown = 0, shimuurTauntCooldown = 3.0, volleyCooldown = 0;
let hulkBoss = null, lalaRingItem = null, radioactiveBarrel = null;
const entranceDogs = [];

function addCastNPC(pos, profile, role, dialogueFn, icon = "💬") {
  const m = buildCharMesh(profile);
  m.root.position.copy(pos);
  const tag = makeTag(m.root, profile.name, icon);
  scene.add(m.root);
  npcs.push({ name: profile.name, role, profile, mesh: m, tag, pos: pos.clone(), getDialogue: dialogueFn });
  return m;
}

function buildPrankSpot(x, z, id, label, kind, opts = {}) {
  const g = new THREE.Group();
  if (kind === 'cushion') {
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.18, 10, 16), new THREE.MeshLambertMaterial({ color: 0xff4d8d }));
    cushion.rotation.x = Math.PI / 2; cushion.position.y = 0.55; g.add(cushion);
  } else if (kind === 'bell') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.4), new THREE.MeshLambertMaterial({ color: 0x343a40 }));
    base.position.y = 0.45; g.add(base);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
    bell.position.y = 1.0; g.add(bell);
  } else if (kind === 'balloons') {
    [[-0.25, 0], [0.25, 0], [0, 0.4]].forEach(([ox, oy]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: 0x4cc9f0 }));
      b.position.set(ox, 0.6 + oy, 0); g.add(b);
    });
  } else if (kind === 'locker') {
    const locker = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.5), new THREE.MeshLambertMaterial({ color: 0x4895ef }));
    locker.position.y = 0.65; g.add(locker);
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    sticker.position.set(0, 0.7, 0.26); g.add(sticker);
  } else {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), new THREE.MeshLambertMaterial({ color: 0x8d5b3e }));
    chair.position.y = 0.3; g.add(chair);
    const glue = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xf1faee }));
    glue.position.y = 0.65; g.add(glue);
  }
  g.position.set(x, 0, z); g.visible = false; scene.add(g);
  const tag = makeTag(g, label, "🎭");
  pranks.push({ id, pos: new THREE.Vector3(x, 0, z), mesh: g, tag, label, done: false, risky: !!opts.risky });
}

const PRANK_REWARDS = {
  cushion: { money: 40, rep: 6, msg: "💨 ¡PRRRT! El profe saltó del coraje. +$40 y +6 Rep" },
  bell: { money: 60, rep: 10, msg: "🔔 ¡El timbre sonó 10 veces seguidas! Salieron en bata del Lab. +$60 y +10 Rep", risky: true },
  balloons: { money: 50, rep: 8, msg: "💦 ¡Globazo directo! Alguien quedó empapado. +$50 y +8 Rep", risky: true },
  locker: { money: 45, rep: 7, msg: "🧻 ¡Confeti explotó del casillero! +$45 y +7 Rep" },
  shimuur_glue: { money: 55, rep: 12, msg: "😂 ¡Shimuur quedó pegado a la silla gritando! Venganza servida. +$55 y +12 Rep" }
};

const jaramilloProfile = {
  name: "Jaramillo", hoodieColor: "#9b5de5", hasHoodie: true, hoodUp: false,
  hairStyle: "bangs", pantsColor: 0x1b1d24, skinColor: "#dfab87", hasGlasses: true
};

const PHILO_RIDDLES = [
  { q: "Jaramillo pregunta: 'Si un árbol cae en el Jardín Redes Sociales y nadie lo publica... ¿hizo ruido?'",
    opts: [
      { t: "No, si no hay story, no existió", correct: true },
      { t: "Sí, el sonido no depende del Wi-Fi", correct: false },
      { t: "Depende de si Lala estaba grabando", correct: false }
    ] },
  { q: "'¿Fer golpea en las canchas porque existe el mal, o existe el mal porque Fer golpea?'",
    opts: [
      { t: "Ninguna, nomás le urge un psicólogo y disciplina", correct: true },
      { t: "Es el destino manifiesto del 6to grado", correct: false },
      { t: "Es una ilusión óptica del gimnasio", correct: false }
    ] },
  { q: "'Si me trafico tareas a mí mismo frente al espejo, ¿sigo siendo El Contacto?'",
    opts: [
      { t: "Sí, el capitalismo empieza por uno mismo", correct: true },
      { t: "No, eso ya es filosofía barata", correct: false },
      { t: "Pregúntale a Kant, yo nomás vendo", correct: false }
    ] }
];

function askPhilosophy(idx) {
  state.philoStep = idx;
  if (idx >= PHILO_RIDDLES.length) {
    if (!state.philoDone) {
      state.philoDone = true; state.money += 220; state.rep += 25; gainXP(90); updateHUD();
      unlockEgg('jaramillo', 'Discípulo de Jaramillo', '¡Resolviste los 3 acertijos existenciales! +$220 y +25 Reputación.');
    }
    openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile,
      "Ya no tengo más acertijos para ti, discípulo/a. Ve en paz, y recuerda: todo es relativo, menos Moto Moto viéndote con mercancía encima.",
      [{ label: "Gracias, Jaramillo", close: true }]);
    return;
  }
  const r = PHILO_RIDDLES[idx];
  openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile, r.q,
    r.opts.map(o => ({
      label: o.t,
      action: () => {
        if (o.correct) {
          audio.playCorrect(); state.money += 40; state.rep += 6; gainXP(25); updateHUD();
          showToast("🧠 ¡Correcto a su manera! +$40 y +6 Reputación", "#4cc9f0");
          askPhilosophy(idx + 1);
        } else {
          audio.playWrong();
          openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile,
            "Mmm, interesante... pero no. La filosofía es sufrimiento. Intenta de nuevo.",
            [{ label: "Otra vez", action: () => askPhilosophy(idx) }]);
        }
      }
    }))
  );
}

// Reto literario-filosófico de Cuvontes
const cuvontesProfile = {
  name: "Cuvontes", hoodieColor: "#344e41", hasHoodie: true, hoodUp: false,
  hairStyle: "messy", pantsColor: 0x2b2d42, skinColor: "#dfab87", hasGlasses: true, hasBook: true,
  bgTop: "#1b4332", bgBot: "#13111c"
};

const CUVONTES_QUOTES = [
  {
    q: "Cuvontes bosteza sin soltar su libro: 'Dime algo rápido que me da flojera hablar... ¿qué filósofo dijo que solo sabía que no sabía nada, como uno en examen de Cálculo?'",
    opts: [
      { t: "Sócrates", correct: true },
      { t: "El Profe Benavides", correct: false },
      { t: "Prefecto Moto Moto", correct: false }
    ]
  },
  {
    q: "'Mmm bien... *se acomoda con máxima flojera*. ¿Y cuál es el verdadero súper poder del que lee libros en vez de correr por el patio?'",
    opts: [
      { t: "La mente tranquila vence a la fuerza bruta (como a Hulk Rudolf)", correct: true },
      { t: "Dormirse en la banca sin que lo despierten", correct: false },
      { t: "Conseguir pizza gratis en Plaza Dila", correct: false }
    ]
  }
];

function askCuvontes(idx) {
  state.cuvontesStep = idx;
  if (idx >= CUVONTES_QUOTES.length) {
    if (!state.cuvontesDone) {
      state.cuvontesDone = true; state.money += 180; state.rep += 22; gainXP(85);
      state.maxHp += 20; state.hp = state.maxHp; updateHUD();
      unlockEgg('cuvontes', 'Sabiduría Perezosa de Cuvontes', '¡Cuvontes compartió su calma estoica contigo! +20 Vida Máx, +$180 y +22 Rep.');
    }
    openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile,
      "Qué buena plática... ahora sí ya me cansé de existir por hoy. Si peleas contra Fer o contra Rudolf convertido en Hulk, recuerda: esquiva con calma, no corras a lo loco.",
      [{ label: "Descansa, Cuvontes", close: true }]);
    return;
  }
  const q = CUVONTES_QUOTES[idx];
  openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile, q.q,
    q.opts.map(o => ({
      label: o.t,
      action: () => {
        if (o.correct) {
          audio.playCorrect(); state.rep += 5; updateHUD();
          askCuvontes(idx + 1);
        } else {
          audio.playWrong();
          openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile,
            "Nahhh... qué flojera corregirte, vuelve a leer y dime otra vez.",
            [{ label: "Va de nuevo", action: () => askCuvontes(idx) }]);
        }
      }
    }))
  );
}

function buildPhilosophyKiosk(x, z) {
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: 0x8d5b3e }));
  table.position.set(x, 0.45, z); table.castShadow = true; scene.add(table);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.3), new THREE.MeshLambertMaterial({ color: 0x9b5de5 }));
  cloth.position.set(x, 0.92, z); scene.add(cloth);
  [-0.9, 0.9].forEach(bx => {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.55), new THREE.MeshLambertMaterial({ color: bx > 0 ? 0xef476f : 0x06d6a0 }));
    book.position.set(x + bx, 1.08, z); scene.add(book);
  });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2), new THREE.MeshBasicMaterial({ map: signTex("EXPO DE FILOSOFÍA", "Jaramillo • Acertijos Existenciales", "#9b5de5") }));
  banner.position.set(x, 2.4, z - 1.05); scene.add(banner);
  [-2.0, 2.0].forEach(ox => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), new THREE.MeshLambertMaterial({ color: 0x343a40 }));
    pole.position.set(x + ox, 1.3, z - 1.05); scene.add(pole);
  });
}

function initWorldNPCs() {
  // ===== NUEVO PERSONAJE PRINCIPAL: LESLY (NOVIA DE JESÚS) =====
  const leslyProf = {
    name: "Lesly", poloColor: "#ff4d8d", hasHoodie: true, hoodieColor: "#c9184a", hoodUp: false,
    longHair: true, hairColor: "#24130c", skinColor: "#e2b08d", pantsColor: 0x1b1d24,
    isHeart: true, bgTop: "#590d22", bgBot: "#1b1727"
  };
  addCastNPC(new THREE.Vector3(8, 0, 26), leslyProf, "Novia de Jesús (El Papi God) 💖", () => {
    const introByChar = [
      "¡Mi amor! 💖 Qué bueno que viniste a verme, Jesús. Como tu novia oficial siempre te echo porras, pero prométeme que te vas a cuidar contra Fer y contra lo que pasó con Rudolf en el Lab 102.",
      "¡Hola Alonso! Soy Lesly, la novia de Jesús. ¡Qué milagro que no sales corriendo cuando te hablo! Oye, dile a mi novio que no se meta en tantos problemas hoy.",
      "¡Qué onda Frank! Soy Lesly, la novia de Jesús. Si al rato van a tu casa a jugar Play 5, nomás no se desvelen tanto porque mañana hay clases.",
      "¡Hola Rudolf! Soy Lesly, la novia de Jesús... ¡qué alivio que ya no estás verde y gigante! Porfa ya no abraces tan pegado a mi novio jaja 👀."
    ][state.charId];

    return {
      text: introByChar,
      choices: [
        {
          label: state.charId === 0 ? "💖 Recibir lonche y ánimo de Lesly (+Vida y +40 Escudo)" : "💖 Mandarle saludos de parte de Jesús (+35 Vida)",
          action: () => {
            if (state.leslyBuffCD > 0) {
              showToast(`💖 Lesly: "Espérame ${Math.ceil(state.leslyBuffCD)}s que te preparo otro lonche."`, "#ff4d8d");
              return;
            }
            state.leslyBuffCD = DIFFICULTY.bossHealCD;
            state.hp = Math.min(state.maxHp, state.hp + (state.charId === 0 ? 60 : 35));
            if (state.charId === 0) state.shield = Math.min(100, state.shield + 40);
            audio.playMoney();
            spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 14, 0xff4d8d, 4, 3, 0.65, 0.16);
            updateHUD();
            showToast(state.charId === 0 ? "💖 ¡Apoyo de Lesly! +60 HP y +40 Escudo para Jesús." : "💖 ¡Lesly te dio ánimo! +35 HP.", "#ff4d8d");
          },
          reply: state.charId === 0
            ? "¡Échale todas las ganas, mi Papi God! 💖 Aquí te espero bajo el Gran Domo."
            : "¡Suerte salvando el CBTIS 011!"
        },
        {
          label: "🧪 ¿Tú viste qué le pasó a Rudolf en el Lab 102?",
          reply: "Sí, lo vi entrar súper emocionado al Laboratorio 102 diciendo que iba a hacer una fórmula para conseguir novia... ¡y de repente salió una nube verde radioactiva y empezó a rugir como Hulk!"
        }
      ]
    };
  }, "💖");

  // ===== NUEVO PERSONAJE: CUVONTES (FLOJO, LECTOR Y FILÓSOFO) =====
  addCastNPC(new THREE.Vector3(44, 0, 14), cuvontesProfile, "El Flojo Filósofo • Amante de la Lectura", () => ({
    text: state.cuvontesDone
      ? "*Bosteza leyendo a Séneca*... ¿Todavía corriendo por toda la escuela? Qué agotador. Yo prefiero salvar el mundo sentado leyendo."
      : "*Bosteza sosteniendo dos libros gruesos*... Qué onda. Soy Cuvontes. Me da demasiada flojera pelear o correr, pero si respondes mis 2 preguntas filosóficas de lectura te comparto mi secreto de resistencia mental.",
    choices: state.cuvontesDone ? [
      { label: "📖 ¿Algún consejo de lectura?", reply: "Entra a la Biblioteca aquí atrás; hay un Libro Prohibido de Código escondido entre los estantes." }
    ] : [
      { label: "📚 ¡Acepto tu reto filosófico, Cuvontes!", action: () => askCuvontes(state.cuvontesStep) },
      { label: "Mejor te dejo leer tranquilo", reply: "Ufff, gracias... hablar gasta demasiada energía." }
    ]
  }), "📚");

  // ===== NUEVO PERSONAJE: DEREK DE PROGRAMACIÓN (TIPO RARO CON ESCOLIOSIS) =====
  const derekProf = {
    name: "Derek", hoodieColor: "#0d1b2a", hasHoodie: true, hoodUp: true, hasGlasses: true,
    hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x111111, backpackColor: 0x06d6a0,
    hunch: 0.30, shirtText: "</CODE>", bgTop: "#0d1b2a", bgBot: "#081c15"
  };
  addCastNPC(new THREE.Vector3(46, 0, -3), derekProf, "Programación • Tipo Raro con Escoliosis", () => ({
    text: state.charId === 1
      ? "01001000 01101111... ¡ALONSO! *cruje la espalda* Mi hermano de escoliosis en forma de S. Oye, llevo 14 horas compilando un código y ya veo los árboles en wireframe. ¿Me ayudas a testear mi parche?"
      : "*Se truena la columna torcida mientras teclea en el aire*... Soy Derek de Programación. No me mires raro, mi espalda está optimizada para mirar monitores a 144Hz. Detecté que el juego ahora está en Modo Difícil.",
    choices: [
      {
        label: state.derekBugFixed ? "💻 Ver estado del Overclock de Derek" : "💻 Instalar Overclock de Derek (+15% Crítico y Dash más rápido)",
        action: () => {
          if (!state.derekBugFixed) {
            state.derekBugFixed = true;
            state.money += 120; state.rep += 15; gainXP(60);
            audio.playCorrect(); updateHUD();
            unlockEgg('derek', 'Compilador de Escoliosis', '¡Derek instaló su Overclock! +15% daño en combate y Dash optimizado.');
          } else showToast("💻 El Overclock de Derek ya está corriendo a 0 bugs.", "#06d6a0");
        },
        reply: "¡Compilación exitosa sin warnings! Ahora pegas más duro contra Fer y contra Hulk Rudolf."
      },
      { label: "🦴 ¿Te duele la espalda Derek?", reply: "No es dolor, es una característica física no documentada." }
    ]
  }), "💻");

  // ===== NUEVO PERSONAJE EXTRA: MATI (EL SKATER & FOTÓGRAFO DEL 011) =====
  const matiProf = {
    name: "Mati", hoodieColor: "#ff9f1c", hasHoodie: true, hoodUp: false, hasCap: true, capColor: "#111111",
    hairStyle: "curly", skinColor: "#dfab87", pantsColor: 0x2b2d42, backpackColor: 0xef476f
  };
  addCastNPC(new THREE.Vector3(-18, 0, 62), matiProf, "Skater & Fotógrafo del Plantel", () => ({
    text: "¡Qué tranza, banda! Soy Mati. Ando sacando fotos perronas por los pasillos guindas y la Cafetería. Si ocupan acción pesada, afuera en la Alfredo Eguiarte hay un carro deportivo listo para escapar de Moto Moto.",
    choices: [
      { label: "🛹 ¿Qué zonas nuevas recomiendas explorar?", reply: "Date el rol al interior de la Cafetería aquí atrás, cruza a Plaza Dila y échate una mesa de Bola 8 en el Billar El 011." },
      { label: "📸 ¡Tómame una foto épica!", action: () => { state.rep += 4; audio.playClick(); updateHUD(); showToast("📸 Mati capturó tu mejor ángulo (+4 Rep). Usa tecla P para Modo Foto.", "#ff9f1c"); }, reply: "¡Ufff, quedó de portada de revista indie!" }
    ]
  }), "🛹");

  // ===== 4 NUEVOS PERROS EN LA ENTRADA DE LA ESCUELA (CALLE ALFREDO EGUIARTE) =====
  const dogSpecs = [
    { id: 'chilaquil', name: 'Chilaquil', pos: new THREE.Vector3(-7, 0, 96), fur: 0xd4a373, ear: 0x7f5539, col: 0xe63946, sc: 1.08,
      bio: 'El perrito gordito y consentido de la entrada. Siempre espera que alguien le invite un pedazo de torta de la Cafetería.' },
    { id: 'mazapan', name: 'Mazapán', pos: new THREE.Vector3(6, 0, 96), fur: 0xf8edeb, ear: 0xd5bdaf, col: 0x4cc9f0, sc: 0.88,
      bio: 'Súper hiperactivo, le ladra a los camiones de la Línea 4 y saluda a todos los que llegan tarde.' },
    { id: 'solovino', name: 'Solovino', pos: new THREE.Vector3(-10, 0, 90), fur: 0x2b2d42, ear: 0x8d5b3e, col: 0xffd166, sc: 1.12,
      bio: 'El fiel guardaespaldas de Don Chema en la caseta. Le cae gordo el Prefecto Moto Moto.' },
    { id: 'canela', name: 'Canela', pos: new THREE.Vector3(10, 0, 92), fur: 0xbc6c25, ear: 0x603808, col: 0xff4d8d, sc: 0.96,
      bio: 'La perrita más cariñosa del CBTIS 011; mueve la cola a mil por hora cuando ve a Jesús y Lesly.' }
  ];

  dogSpecs.forEach((ds, idx) => {
    const built = buildDogMesh(ds.fur, ds.ear, ds.sc, ds.col);
    built.group.position.copy(ds.pos);
    built.group.rotation.y = (idx % 2 === 0 ? 0.5 : -0.5);
    scene.add(built.group);
    const dTag = makeTag(built.group, ds.name, "🐶");
    dTag.position.y = 1.65;

    const dogObj = {
      id: ds.id, name: ds.name, mesh: built.group, tail: built.tail, tag: dTag,
      pos: ds.pos.clone(), basePos: ds.pos.clone(), phase: idx * 1.7
    };
    entranceDogs.push(dogObj);

    const dogProfile = { isDog: true, furColor: '#' + ds.fur.toString(16).padStart(6, '0'), earColor: '#' + ds.ear.toString(16).padStart(6, '0') };
    npcs.push({
      isSquadAI: false, name: ds.name, role: "Perrito de la Entrada • CBTIS 011",
      profile: dogProfile, mesh: null, tag: dTag, pos: ds.pos.clone(),
      getDialogue: () => ({
        text: `¡Guau guau! 🐾 (${ds.name}: ${ds.bio})`,
        choices: [
          {
            label: `🐾 Acariciar a ${ds.name} (+10 HP)`,
            action: () => {
              audio.playBark();
              state.hp = Math.min(state.maxHp, state.hp + 10);
              spawnParticles(ds.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 10, 0xff4d8d, 3, 3, 0.55, 0.14);
              if (!state.dogsPetted.has(ds.id)) {
                state.dogsPetted.add(ds.id);
                state.rep += 4; gainXP(15);
                showToast(`🐶 ¡Acariciaste a ${ds.name}! (${state.dogsPetted.size}/4 perros de la entrada)`, "#f4a261");
                if (state.dogsPetted.size >= 4) {
                  state.money += 120;
                  unlockEgg('jauria011', 'Jauría del CBTIS 011', '¡Te ganaste el cariño de los 4 perritos de la entrada! +$120.');
                }
              } else {
                showToast(`🐶 ${ds.name} mueve la colita feliz (+10 HP).`, "#f4a261");
              }
              updateHUD();
            },
            reply: `¡Guau! (${ds.name} te da la patita feliz).`
          },
          { label: "Seguir caminando", close: true }
        ]
      })
    });
  });

  // ===== 1. PERSONAJES DE LA TRAMA PRINCIPAL: ANDREA, KAREN, IZAK Y ROQUE ENROQUE =====
  const andreaProf = {
    name: "Andrea", poloColor: "#7b1e32", hasHoodie: false, longHair: true,
    hairColor: "#2b1810", skinColor: "#e2b08d", pantsColor: 0x1b1d24
  };
  addCastNPC(new THREE.Vector3(12, 0, 22), andreaProf, "Líder Estudiantil • Resistencia 011", () => {
    const whoGreeting = [
      "¡Jesús! Lesly me dijo que ya venías en camino. Qué bueno verte liderando, la banda confía en ti.",
      "¡Alonso! Qué milagro que saliste de tu cueva gamer, necesitamos tu cerebro hoy.",
      "¡Frank! Traes toda la buena vibra, justo lo que ocupa el equipo.",
      "¡Rudolf! Qué bueno que ya volviste a la normalidad después de lo del Lab 102 jaja."
    ][state.charId];

    const readyFinale = state.storyClues.size >= 4 && state.bullyDefeated && state.explosionDone && state.hulkDefeated && state.carChaseDone && state.hellQuestDone;

    return {
      text: readyFinale
        ? "¡HICIMOS HISTORIA EN EL CBTIS 011! Tenemos las 4 pruebas, las llaves de Fer, curamos a Rudolf de la mutación Hulk, completamos la persecución y recuperamos las Boletas del Inframundo. ¿Iniciamos el Gran Festival de la Victoria?"
        : `${whoGreeting} Alguien robó el Expediente Guinda de la Dirección para clausurar nuestra prepa, y además Rudolf tuvo un accidente químico en el Lab 102. Llevamos ${state.storyClues.size}/4 pistas iniciales.`,
      choices: readyFinale ? [
        { label: "🎉 ¡Sí! Iniciar Gran Festival de la Victoria (Final 5)", action: () => triggerFestivalEnding() },
        { label: "Seguir explorando Hermosillo", reply: "¡Aquí seguimos celebrando bajo el Gran Domo!" }
      ] : [
        {
          label: "🔎 Registrar Pista de Andrea (Plano de Seguridad de Dirección)",
          action: () => addStoryClue('andrea', 'Plano de Seguridad de Andrea'),
          reply: "¡Toma! Con este plano sabrás cómo moverte. Después ve a las canchas a enfrentar a Fer, que tiene la Llave Maestra."
        },
        state.charId === 1 ? {
          label: "💘 Pedirle consejo a Andrea sobre cómo hablar con las chavas",
          action: () => { if (state.alonsoStage === 0) state.alonsoStage = 1; },
          reply: "¡Ay Alonso! Solo sé tú mismo y échales la mano. Lala Sánchez anda buscando su Aro de Luz perdido cerca de Talleres; ¡encuéntralo y verás cómo cambian las cosas!"
        } : {
          label: "📋 ¿Cuál es el plan completo de la Resistencia?",
          reply: "1) Junta las 4 pistas. 2) Derrota a Fer en las canchas. 3) Salva el Lab 102 y cura a Hulk Rudolf. 4) Escapa en auto con el respaldo de Izak y recupera las Boletas del Infierno."
        }
      ]
    };
  }, "🌟");

  const karenProf = {
    name: "Karen", poloColor: "#ff4d8d", hasHoodie: false, longHair: true,
    hairColor: "#5c2b29", skinColor: "#dfab87", hasGlasses: true, pantsColor: 0x2b2d42
  };
  addCastNPC(new THREE.Vector3(-8, 0, 22), karenProf, "Justiciera & Testigo Clave", () => ({
    text: state.charId === 1
      ? "¡Mírenlo! Alonso atreviéndose a hablar con una mujer sin salir corriendo. ¡Así se hace! Vi a unos tipos sospechosos darle un maletín a Fer en las canchas y dejar un químico verde en el Lab 102 donde cayó Rudolf."
      : "¡A mí nadie me ve la cara! Estaba revisando los reportes cuando vi a unos encapuchados meter las calificaciones al Portal Infernal junto al Lab 102, ¡y le dieron la llave del archivo a Fer!",
    choices: [
      {
        label: "🔎 Registrar Testimonio de Karen",
        action: () => addStoryClue('karen', 'Testimonio Ocular de Karen'),
        reply: "¡Anotado! Si necesitas que exija una explicación en la Dirección, cuenta conmigo."
      },
      { label: "🔥 ¿Qué opinas de Fer y de Hulk Rudolf?", reply: "Fer está más fuerte que antes, y Rudolf transformado en Hulk puede aplastar el patio entero. ¡Ve bien armado y con escudo!" }
    ]
  }), "🔥");

  const izakProf = {
    name: "Izak", hoodieColor: "#1d3557", hasHoodie: true, hoodUp: false, hasCap: true, capColor: "#e63946",
    hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x16181f, backpackColor: 0xffd166
  };
  addCastNPC(new THREE.Vector3(38, 0, 6), izakProf, "Estratega Digital & Hacker del 011", () => ({
    text: state.hulkDefeated && !state.carChaseDone
      ? "¡BRO, QUÉ LOCURA CURAR A HULK RUDOLF! Ya descargué todo el respaldo del Expediente Guinda en un disco duro, pero Moto Moto y los patrulleros rodearon la entrada. ¡Súbete al Auto Deportivo afuera de Alfredo Eguiarte y haz la fuga por los 6 puntos de control!"
      : "¡Qué onda bro! Conecté mi laptop al repetidor de la Biblioteca junto con Derek y descifré la clave del sabotaje. Además te regalo mi módulo de Escudo Electromagnético (tecla N) para aguantar el Modo Difícil.",
    choices: [
      {
        label: "🔎 Obtener Clave Cifrada de Izak + Escudo (Tecla N)",
        action: () => {
          addStoryClue('izak', 'Clave Cifrada de Izak');
          if (!state.shieldPower) {
            state.shieldPower = true;
            updateHUD();
            showToast("🛡️ ¡Poder desbloqueado: Escudo Electromagnético (Tecla N)!", "#4cc9f0");
          }
        },
        reply: "¡Listo! Presiona N en combate para activar una barrera que absorbe daño."
      },
      state.hulkDefeated ? {
        label: "🚗 ¡Iniciar Misión de Persecución en Auto ahora!",
        action: () => startCarChaseMission()
      } : {
        label: "💻 Pedir consejo táctico de Izak",
        reply: "El QTE crítico (Q) ahora dura menos tiempo, así que mantén los reflejos afilados y usa el Escudo (N) antes de que Hulk Rudolf salte."
      }
    ]
  }), "🎧");

  const roqueProf = {
    name: "Roque Enroque", poloColor: "#2a9d8f", hasHoodie: false, hasGlasses: true,
    hairStyle: "bangs", skinColor: "#e2b08d", pantsColor: 0x1b1d24, shirtText: "AJEDREZ"
  };
  addCastNPC(new THREE.Vector3(20, 0, -4), roqueProf, "Gran Maestro del Ajedrez", () => ({
    text: "¡Jaque al aburrimiento! Soy Roque Enroque. Todo en el CBTIS 011 es como una partida de ajedrez: si haces un buen enroque, proteges al rey y contraatacas por el flanco.",
    choices: [
      {
        label: "♟️ Resolver Acertijo de Enroque (+$120 y Pista)",
        action: () => {
          if (!state.roqueChessSolved) {
            state.roqueChessSolved = true; state.money += 120;
            addStoryClue('roque', 'Estrategia Maestra de Roque Enroque');
          } else showToast("♟️ Ya completaste la jugada maestra con Roque Enroque.", "#4cc9f0");
        },
        reply: "¡Brillante jugada! Enroque corto: pones a salvo tu mercancía y dejas expuesta la defensa de Moto Moto."
      },
      { label: "♟️ ¿Cómo vencer a Fer y a Hulk Rudolf?", reply: "No ataques sin ritmo: esquiva sus embestidas con Shift y castiga en cuanto aparezca el Círculo Crítico (Q)." }
    ]
  }), "♟️");

  // Guardia Chill de Cojones en la Caseta de Entrada: Don Chema
  const chemaProf = { name: "Guardia Don Chema", poloColor: "#2b9348", hasCap: true, capColor: "#1b4332", shirtText: "SEGURIDAD" };
  addCastNPC(new THREE.Vector3(-12, 0, 94), chemaProf, "Guardia de la Puerta (Chill de Cojones)", () => ({
    text: "Qué onda mijo, pásale tranquilo... aquí todo chill de cojones. Ya viste a Chilaquil, Mazapán, Solovino y Canela cuidando la puerta conmigo, ¡dales una caricia! Y afuera en la calle está el carro deportivo por si ocupas salir rápido.",
    choices: [
      { label: "😎 ¡Gracias Don Chema, usted y sus perros son ley!", reply: "Ándale pues, ahí me guardas una rebanada de pepperoni de Plaza Dila." },
      { label: "🚗 ¿Puedo usar el auto deportivo de afuera?", reply: "Simón mijo, nomás no atropelles a mis perritos ni choques la caseta jaja." }
    ]
  }), "😎");

  // El Contacto (Mercado Negro en Zona Norte)
  const conP = { name: "El Contacto", hoodieColor: "#111", hoodUp: true, hasHoodie: true, hasGlasses: true };
  const conM = buildCharMesh(conP); conM.root.position.copy(contactoPos); scene.add(conM.root);
  npcs.push({
    name: "El Contacto", role: "Mercado Negro • Zona Norte", profile: conP, mesh: conM, tag: makeTag(conM.root, "El Contacto", "🕶️"), pos: contactoPos,
    getDialogue: () => ({
      text: "Psst... Traigo Tareas Resueltas, Exámenes de Cálculo y Dulces Enchilados Prohibidos. Compra barato aquí ($60) y véndelos a los alumnos marcados en verde ($145+).",
      choices: [
        {
          label: "📦 Comprar 1 Paquete Clandestino ($60)",
          action: () => {
            if (state.money >= 60) { state.money -= 60; state.cargo++; audio.playMoney(); updateHUD(); showToast("📦 ¡Mercancía adquirida! Véndela en los puntos verdes.", "#4cc9f0"); }
            else showToast("❌ No te alcanza ($60).", "#ef476f");
          }
        },
        {
          label: "📦 Comprar Lote de 3 Paquetes ($150)",
          action: () => {
            if (state.money >= 150) { state.money -= 150; state.cargo += 3; audio.playMoney(); updateHUD(); showToast("📦 ¡3 paquetes listos para traficar!", "#4cc9f0"); }
            else showToast("❌ No te alcanza ($150).", "#ef476f");
          }
        },
        { label: "Luego regreso", reply: "Tranquilo, que no te vea Moto Moto porque anda más estricto que nunca." }
      ]
    })
  });

  // 3 Vendedores Ocultos por el plantel
  addCastNPC(new THREE.Vector3(52, 0, 36), {
    name: "El Alquimista del Patio", hoodieColor: "#3a0ca3", hasHoodie: true, hoodUp: true, hasGlasses: true
  }, "Vendedor Oculto • Detrás Edificio Amarillo", () => ({
    text: "Shhh... encontré un reloj cuántico entre los generadores. Con él puedes congelar el tiempo con la tecla Z para frenar a Fer, a Hulk Rudolf y al Prefecto.",
    choices: [
      {
        label: "⏳ Comprar Poder Crono-Z ($180)",
        action: () => {
          if (state.chronoUnlocked) { showToast("⏳ Ya tienes el poder Crono-Z.", "#4cc9f0"); return; }
          if (state.money >= 180) {
            state.money -= 180; state.chronoUnlocked = true; updateHUD();
            unlockEgg('chrono', 'Maestro del Tiempo', '¡Desbloqueaste Crono-Congelación con tecla Z!');
          } else showToast("❌ Te faltan $180.", "#ef476f");
        }
      },
      { label: "Luego vuelvo", reply: "Aquí sigo escondido detrás del mural." }
    ]
  }), "🔮");

  addCastNPC(new THREE.Vector3(-82, 0, -48), {
    name: "Don Chuy de los Tacos", poloColor: "#f77f00", hasCap: true, capColor: "#d62828", shirtText: "TACOS"
  }, "Vendedor Oculto • Esquina Noroeste", () => ({
    text: "¡Pásele güero! Traigo tacos de carne asada y dogos estilo Hermosillo con todo. Te curan al 100% y te dan +50 de Escudo.",
    choices: [
      {
        label: "🌮 Comprar Orden Especial ($55)",
        action: () => {
          if (state.money >= 55) {
            state.money -= 55; state.hp = state.maxHp; state.shield = Math.min(100, state.shield + 50);
            audio.playMoney(); updateHUD();
            showToast("🌮 ¡Tacos de Hermosillo! Vida 100% y +50 Escudo.", "#06d6a0");
          } else showToast("❌ Te faltan $55.", "#ef476f");
        }
      },
      { label: "Ahorita paso", reply: "¡Aquí andamos con las brasas listas!" }
    ]
  }), "🌮");

  addCastNPC(new THREE.Vector3(78, 0, -78), {
    name: "Sastre Clandestino", hoodieColor: "#2b2d42", hasHoodie: true, hasGlasses: true
  }, "Vendedor Oculto • Detrás de Talleres", () => ({
    text: "Te modifico la mochila con doble fondo invisible: el Prefecto Moto Moto tardará la mitad en sospechar cuando cargues mercancía.",
    choices: [
      {
        label: "🎒 Comprar Mochila Doble Fondo ($140)",
        action: () => {
          if (state.doubleBag) { showToast("🎒 Ya tienes la Mochila Doble Fondo.", "#4cc9f0"); return; }
          if (state.money >= 140) {
            state.money -= 140; state.doubleBag = true; audio.playMoney(); updateHUD();
            showToast("🎒 ¡Mochila Doble Fondo equipada! Sigilo mejorado.", "#06d6a0");
          } else showToast("❌ Te faltan $140.", "#ef476f");
        }
      },
      { label: "Cerrar", reply: "Nadie sabrá qué traes adentro." }
    ]
  }), "🧵");

  // 5 Compradores de mercancía
  [
    new THREE.Vector3(-12, 0, 62), new THREE.Vector3(22, 0, 52),
    new THREE.Vector3(-38, 0.16, -22), new THREE.Vector3(38, 4.34, 30), new THREE.Vector3(14, 0, -22)
  ].forEach((bp, idx) => {
    const bm = buildCharMesh({ poloColor: "#d62828", hasHoodie: false });
    bm.root.position.copy(bp); scene.add(bm.root);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 20), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(bp.x, bp.y + 0.15, bp.z); scene.add(ring);
    buyers.push({ pos: bp, mesh: bm, ring, tag: makeTag(bm.root, `Cliente #${idx + 1}`, "💵") });
  });

  // ===== LAS CHAVAS DE 4TO + ARCO DE HISTORIA DE ALONSO CON LAS MUJERES =====
  const chavaP = { name: "Las Chavas de 4to", poloColor: "#d62828", hasHoodie: false, longHair: true, hairColor: "#3d1e10" };
  const c1 = buildCharMesh(chavaP); c1.root.position.set(6, 0.16, -24); scene.add(c1.root);
  npcs.push({
    name: "Las Chavas de 4to", role: "Jardín Redes Sociales", profile: chavaP, mesh: c1, tag: makeTag(c1.root, "Chavas de 4to", "💅"), pos: new THREE.Vector3(6, 0.16, -24),
    getDialogue: () => {
      if (state.charId === 1) {
        if (state.alonsoStage >= 3) {
          return {
            text: state.alonsoGalantBuff
              ? "¡Alonso! Ya vimos el video donde ayudaste a Lala y salvaste el plantel. La neta nos caes súper bien, cuando quieras nos enseñas a jugar en PC."
              : "¡Oye Alonso! Vimos la story de Lala Sánchez donde le recuperaste su Aro de Luz. ¡Qué detallazo! Nunca pensamos que fueras tan buena onda.",
            choices: [
              {
                label: "😎 ¡Gracias! Cuando quieran armamos partida (Completar Trama Alonso)",
                action: () => {
                  if (!state.alonsoGalantBuff) {
                    state.alonsoGalantBuff = true;
                    state.alonsoStage = 4;
                    state.chainPower = true;
                    state.money += 300; state.rep += 40; gainXP(140);
                    audio.playFanfare(); updateHUD();
                    showToast("💘⚡ ¡Alonso superó su miedo! Ganó Galán Gamer (+35% tráfico) y Relámpago en Cadena (Tecla M)!", "#ff4d8d");
                  }
                },
                reply: "¡Trato hecho Alonso! Nos vemos al rato en la Cafetería."
              }
            ]
          };
        }
        return {
          text: "¡Hola Alonso! ¿Por qué siempre sales corriendo cuando pasamos? Si nos ayudas con Lala Sánchez, igual y platicamos bien.",
          choices: [{ label: "😳 ¡Eh... sí, ahorita vuelvo!", reply: "¡No te pongas rojo jajaja!" }]
        };
      }
      return {
        text: "¡Holaaa! ¿Vieron al Gallito Supremo aquí atrás? Y oigan, Alonso siempre huye cuando nos ve, ¿qué onda con él?",
        choices: [{ label: "¡Saludos!", reply: "¡Nos vemos en el receso!" }]
      };
    }
  });

  // Lala Sánchez (Trama de Alonso)
  addCastNPC(new THREE.Vector3(14, 0, -18), {
    name: "Lala Sánchez", hoodieColor: "#ff4d8d", hasHoodie: false, poloColor: "#ff4d8d",
    longHair: true, pantsColor: 0x16181f, skinColor: "#e2b08d", hairColor: "#6a1b4d"
  }, "Influencer Oficial del 011", () => {
    if (state.charId === 1) {
      if (state.alonsoRingFound && state.alonsoStage < 3) {
        return {
          text: "¡NO PUEDE SER ALONSO! ¡Encontraste mi Aro de Luz profesional cerca de Talleres! Me salvaste el directo de hoy, eres un héroe.",
          choices: [
            {
              label: "✨ Entregar Aro de Luz a Lala Sánchez",
              action: () => {
                state.alonsoStage = 3;
                state.money += 180; state.rep += 25; gainXP(90);
                audio.playFanfare(); updateHUD();
                showToast("📸 ¡Lala etiquetó a Alonso como héroe! Ve a hablar con Las Chavas de 4to.", "#ff4d8d");
              },
              reply: "¡Ya subí una story etiquetándote! Las Chavas de 4to me están preguntando por ti ahorita mismo."
            }
          ]
        };
      }
      if (state.alonsoStage < 2) {
        return {
          text: "¡Ayuda porfa! Estaba grabando cerca de los Talleres de Especialidad (Noreste) cuando se me cayó mi Aro de Luz hacia el Parque Ecológico. ¿Me ayudas a buscarlo, Alonso?",
          choices: [
            {
              label: "💪 ¡Yo lo busco por ti, Lala! (Iniciar Misión de Alonso)",
              action: () => {
                state.alonsoStage = 1;
                if (lalaRingItem) lalaRingItem.mesh.visible = true;
                showToast("💡 Busca el Aro de Luz brillante en el Parque Ecológico Este (62, -36).", "#ffd166");
              },
              reply: "¡Mil gracias Alonso! Sabía que eras súper lindo."
            },
            { label: "Ahorita vuelvo", reply: "¡Porfa no tardes que ocupo grabar!" }
          ]
        };
      }
    }
    return {
      text: "Holaaa familia 📸 grabando contenido para mis stories en el Jardín. ¿Sales en la foto o le bajas al brillo de tu cara?",
      choices: [
        { label: "🤗 ¡Pose para la story!", action: () => { state.rep += 5; gainXP(20); updateHUD(); audio.playMoney(); showToast("📸 ¡Saliste en la story de Lala! +5 Reputación", "#ff4d8d"); }, reply: "¡Quedó buenísima! Les subo esto con el filtro CBTIS. 🔥" },
        { label: "Ando ocupado, luego checo tus redes", reply: "Uy ok, like y sígueme de todas formas." }
      ]
    };
  }, "📸");

  // Objeto coleccionable: Aro de Luz de Lala (en Parque Ecológico Este)
  const ringG = new THREE.Group();
  const rLight = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  rLight.position.y = 1.1; ringG.add(rLight);
  const rStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.0, 6), new THREE.MeshLambertMaterial({ color: 0x212529 }));
  rStand.position.y = 0.5; ringG.add(rStand);
  ringG.position.set(62, 0.14, -36);
  ringG.visible = false;
  scene.add(ringG);
  lalaRingItem = { mesh: ringG, tag: makeTag(ringG, "Aro de Luz de Lala", "💡"), pos: new THREE.Vector3(62, 0.14, -36) };

  // Prefecto Muy Estricto: MOTO MOTO
  const pProf = { name: "Prefecto Moto Moto", poloColor: "#1d3557", shirtText: "MOTO MOTO", buildW: 1.28, scale: 1.15 };
  const pM = buildCharMesh(pProf);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.8, 12.6, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xef476f, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.4, 6.3); pM.root.add(cone);
  scene.add(pM.root);
  prefecto = {
    mesh: pM, pos: new THREE.Vector3(0, 0, 48), rotY: 0, susp: 0,
    wps: [new THREE.Vector3(-22, 0, 56), new THREE.Vector3(24, 0, 56), new THREE.Vector3(24, 0, 2), new THREE.Vector3(-22, 0, 2)],
    wpIdx: 0
  };
  pM.root.position.copy(prefecto.pos);

  // ===== EL BULLY: FER (MODO DIFÍCIL — 520 HP) =====
  const bProf = { name: "Fer", isBully: true, hasHoodie: true, hoodieColor: "#3b0d11", buildW: 1.26, scale: 1.22 };
  const bM = buildCharMesh(bProf);
  const bPos = new THREE.Vector3(-42, 0, 24); bM.root.position.copy(bPos);
  const bTag = makeTag(bM.root, "Fer (El Bully)", "🥊"); scene.add(bM.root);
  bully = { mesh: bM, tag: bTag, pos: bPos, active: false, enraged: false, hp: 520, maxHp: 520, timer: 1.3 };
  npcs.push({
    name: "Fer", role: "El Bully de 6to • Canchas", profile: bProf, mesh: bM, tag: bTag, pos: bPos, isBullyNpc: true,
    getDialogue: () => ({
      text: state.bullyDefeated
        ? "Ya estuvo compa, mis respetos... te entregué la Llave Maestra del archivo. Corre al Lab 102, ¡tu compa Rudolf se tomó un químico verde y se volvió un monstruo gigante!"
        : "¡Órale! Soy Fer y aquí en las canchas se paga piso. Hoy vengo entrenado en serio: me pagaron para guardar la llave del Expediente Guinda y nadie de tu banda me la quita.",
      choices: [
        { label: "🥊 ¡Órale Fer, pelea 1v1 (Modo Difícil • 520 HP)!", action: () => startBullyFight() },
        { label: "Mejor me preparo en la tienda", reply: "¡Jaja puro miedo con la banda del 011!" }
      ]
    })
  });

  // ===== ACCIDENTE DEL LAB 102: HULK RUDOLF (MODO DIFÍCIL — 740 HP) =====
  const barrelG = new THREE.Group();
  const barCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 12), new THREE.MeshLambertMaterial({ color: 0x38b000 }));
  barCyl.position.y = 0.6; barrelG.add(barCyl);
  const barGlow = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 8, 18), new THREE.MeshBasicMaterial({ color: 0xd9ed92 }));
  barGlow.rotation.x = Math.PI / 2; barGlow.position.y = 1.25; barrelG.add(barGlow);
  barrelG.position.set(-48, 0, -40);
  scene.add(barrelG);
  radioactiveBarrel = { mesh: barrelG, pos: new THREE.Vector3(-48, 0, -40) };

  const hProf = {
    name: "Hulk Rudolf", isHulk: true, hairColor: "#1b4332",
    buildW: 1.52, scale: 1.74, bgTop: "#1b4332", bgBot: "#081c15"
  };
  const hM = buildCharMesh(hProf);
  const hPos = new THREE.Vector3(-56, 0, -42);
  hM.root.position.copy(hPos);
  const hTag = makeTag(hM.root, "Hulk Rudolf (Lab 102)", "☢️");
  scene.add(hM.root);
  hulkBoss = { mesh: hM, tag: hTag, pos: hPos, active: false, enraged: false, hp: 740, maxHp: 740, timer: 1.35 };
  npcs.push({
    name: "Hulk Rudolf", role: "Accidente Gamma • Lab 102", profile: hProf, mesh: hM, tag: hTag, pos: hPos, isHulkNpc: true,
    getDialogue: () => ({
      text: state.hulkDefeated
        ? "(El efecto gamma ya desapareció y Rudolf regresó con la banda bajo el Domo)."
        : "¡GRRRRRR! ¡SOY RUDOLF GAMMA! ¡SOLO QUERÍA UNA POCIÓN PARA CONSEGUIR NOVIA EN EL LAB 102 Y AHORA HULK RUDOLF APLASTAR TODO EL PLANTEL... Y DAR ABRAZO RADIOACTIVO DEMASIADO FUERTE! 👀💚",
      choices: [
        { label: "☢️ ¡Enfrentar y curar a Hulk Rudolf (Jefe • 740 HP)!", action: () => startHulkFight() },
        { label: "Retroceder y comprar armas/escudo", reply: "¡HULK RUDOLF NO ESPERAR MUCHO! ¡GRRRR!" }
      ]
    })
  });

  // Otros NPCs del plantel
  addCastNPC(new THREE.Vector3(-44, 0, -10), {
    name: "Octavio", hoodieColor: "#1d3557", hasHoodie: false, hasGlasses: true,
    hairStyle: "bangs", poloColor: "#2a9d8f", pantsColor: 0x343a40, skinColor: "#e2b08d"
  }, "El Cerebrito • Aula 101", () => ({
    text: "Shhh, repasando para Cálculo. Analicé el derrame del Lab 102: ¡Rudolf se tomó un compuesto gamma experimental y mutó en un Hulk Verde gigante justo aquí atrás!",
    choices: [
      { label: "🤓 ¿Cómo podemos curar a Hulk Rudolf?", reply: "Tienes que agotarlo en combate usando el Escudo de Izak (N), armas a distancia y golpes críticos (Q) hasta que expulse la radiación." },
      { label: "¿No te da miedo Fer?", reply: "A Fer le hago sus tareas de Física para que me deje en paz." }
    ]
  }), "🤓");

  const shimuurProfile = {
    name: "Shimuur", isBully: true, hoodieColor: "#2b2320", hasHoodie: true, hoodUp: false,
    hairStyle: "messy", pantsColor: 0x111111, skinColor: "#c98f66", buildW: 1.1
  };
  addCastNPC(new THREE.Vector3(-46, 0, 58), shimuurProfile, "Jugador de Voleibol & Rival de Alonso", () => ({
    text: state.charId === 1
      ? (state.alonsoQuestDone
          ? "Ya estuvo Alonso, mis respetos por ganarme el duelo gamer... y hasta andas platicando con Las Chavas de 4to."
          : "Ahí está mi lonchero de Alonso... ¿qué haces viendo nuestro partido de voleibol? ¡A que no me ganas un duelo de reflejos!")
      : "¿Qué miras? Estamos echando reta de voleibol con Bush, su novia Isy y Mateo.",
    choices: state.charId === 1 ? [
      {
        label: "💻 ¡Acepto el duelo gamer contra Shimuur! (Misión de Alonso)",
        action: () => {
          if (!state.alonsoQuestDone) {
            state.alonsoQuestDone = true; state.money += 220; state.rep += 30; gainXP(95); updateHUD();
            audio.playFanfare();
            showToast("🏆 ¡Alonso venció su miedo y humilló a Shimuur! +$220 y +30 Rep", "#06d6a0");
          } else showToast("😎 Ya le ganaste el respeto a Shimuur.", "#4cc9f0");
        }
      },
      { label: "😤 Aguantar la burla", action: () => { state.rep += 2; updateHUD(); }, reply: "Jaja, así me gusta, bien calladito." }
    ] : [
      { label: "Buen partido, Shimuur", reply: "Obvio, aquí puro remate pesado." }
    ]
  }), "😠");

  addCastNPC(new THREE.Vector3(-42, 0, 40), {
    name: "Gera", hoodieColor: "#1d3557", hasHoodie: false, poloColor: "#f77f00",
    hairStyle: "curly", pantsColor: 0x2b2d42, skinColor: "#c98f66", buildW: 1.08
  }, "Leyenda de las Canchas", () => ({
    text: "¡Qué onda! Fer anda durísimo hoy en las canchas, no te confíes sin escudo ni armas. También puedes tirar a la canasta o jugar voleibol con Bush e Isy.",
    choices: [
      { label: "🏀 ¡Va, voy a tirar!", reply: "¡Esoooo! Ojo con el rebote, a veces pega en el fierro." },
      { label: "🏐 ¡Vamos al voleibol!", reply: "¡Dale! Bush e Isy traen buen equipo." }
    ]
  }), "🏀");

  addCastNPC(new THREE.Vector3(-10, 0, 55), {
    name: "Chaira Moreno", hoodieColor: "#3a86ff", hasHoodie: false, poloColor: "#3a86ff",
    longHair: true, pantsColor: 0x2f3542, skinColor: "#dfab87"
  }, "El Chisme Oficial del Plantel", () => ({
    text: "¿Ya supiste los chismes nuevos? 1) Rudolf explotó el Lab 102 y se volvió un Hulk Verde gigante. 2) Lesly anda buscando a Jesús bajo el Domo. 3) Cuvontes sigue echado con sus libros y Derek anda hackeando con escoliosis.",
    choices: [
      { label: "¿Qué más sabes, Chaira?", reply: "Que cada edificio de la escuela, la Cafetería, Plaza Dila y hasta el Billar tienen un secreto oculto adentro." },
      { label: "Gracias por el chisme", reply: "Para eso estoy. Ando enterada de todo en este plantel." }
    ]
  }), "🗣️");

  addCastNPC(new THREE.Vector3(14, 0, 55), {
    name: "Román", hoodieColor: "#2b9348", hasHoodie: true, hoodUp: true, poloColor: "#2b9348",
    hairStyle: "messy", pantsColor: 0x1b1d24, skinColor: "#c98f66"
  }, "Líder de Los Traviesos", () => ({
    text: state.travesurasUnlocked
      ? `Ya eres de Los Traviesos. Llevas ${state.pranksDone}/${state.pranksTotal} travesuras. ¡Busca los iconos 🎭 por el plantel y presiona E, pero cuidado con Moto Moto!`
      : "Psst, oye... ¿se te antoja un poco de caos sano? Formamos un club secreto: Los Traviesos. Si te unes, te marco dónde hacer travesuras por todo el plantel.",
    choices: state.travesurasUnlocked ? [
      { label: "¡Sigo en la travesura!", reply: "Así me gusta, puro desmadre controlado." }
    ] : [
      {
        label: "😈 ¡Me uno a Los Traviesos!",
        action: () => {
          state.travesurasUnlocked = true;
          pranks.forEach(p => { p.mesh.visible = true; });
          updateHUD(); audio.playPrank();
          showToast("🎭 ¡Te uniste a Los Traviesos! Busca los iconos 🎭 por el plantel (E para la travesura).", "#2b9348");
        }
      },
      { label: "Paso, ando ocupado", reply: "Tú te lo pierdes, aquí ando por si cambias de opinión." }
    ]
  }), "😈");

  addCastNPC(new THREE.Vector3(74, 0, 47), jaramilloProfile, "Expo de Filosofía", () => ({
    text: state.philoDone
      ? "Ya alcanzaste la iluminación conmigo, discípulo/a. Si quieres más filosofía, platícale a Cuvontes cerca de la Biblioteca."
      : "Bienvenido/a a mi Expo de Filosofía. Te haré 3 acertijos existenciales sobre la vida en el CBTIS 011. ¿List@?",
    choices: state.philoDone ? [{ label: "Hasta luego, Jaramillo", reply: "Ve en paz y cuestiónalo todo." }] : [
      { label: "🧠 ¡Hazme tus acertijos!", action: () => askPhilosophy(state.philoStep) },
      { label: "Ahorita no tengo la mente filosófica", reply: "Vuelve cuando tu alma esté lista." }
    ]
  }), "🧠");

  addCastNPC(new THREE.Vector3(-32, 0, -30), {
    name: "Profe Benavides", poloColor: "#1d3557", hasHoodie: false, hairStyle: "bangs", skinColor: "#dfab87", shirtText: "MAESTRO"
  }, "Profesor de Cálculo y Lab 102", () => ({
    text: state.hulkDefeated
      ? "¡Qué hazaña! Lograron estabilizar a Rudolf y salvar el Laboratorio 102. Ahora corran con Izak para sacar el respaldo del Expediente en auto antes de que Moto Moto cierre las calles."
      : "¡EMERGENCIA EN EL LAB 102! Rudolf entró sin bata, tiró los reactivos gamma y se transformó en un Hulk Verde gigante detrás del laboratorio. ¡Derrótalo para revertir la mutación!",
    choices: [{ label: "🧪 ¡Vamos a salvar a Rudolf, profe!", reply: "Lleva escudo y buenas armas, en esta dificultad golpea fuertísimo." }]
  }), "📚");

  addCastNPC(new THREE.Vector3(6, 0, 74), {
    name: "Profa. Elodia", poloColor: "#a4161a", hasHoodie: false, longHair: true, skinColor: "#e2b08d", shirtText: "MAESTRA"
  }, "Prefecta Honoraria de Pasillos", () => ({
    text: "Caminen, no corran por los pasillos. Si participan en la Operación Mochila ayudándonos a revisar, la Dirección les da estímulo económico.",
    choices: [{ label: "Sí, profa", reply: "Así me gusta. Puro orden en el CBTIS 011." }]
  }), "📖");

  // NPC del Inframundo: Don Satán de Cálculo
  addCastNPC(new THREE.Vector3(244, 0.34, 22), {
    name: "Don Satán de Cálculo", isBully: true, hasHoodie: true, hoodieColor: "#3b0008",
    skinColor: "#e63946", hairColor: "#111", hasGlasses: true, scale: 1.15
  }, "Rector del Inframundo", () => ({
    text: state.hellQuestDone
      ? "¡Increíble mortal! Venciste al Demonio del Extraordinario y recuperaste las 3 Boletas del Expediente Guinda. Puedes volver al CBTIS 011 por el portal azul."
      : "¡MUAJAJA! Bienvenido al Inframundo del 011. Si quieres salvar las calificaciones de todo el plantel, recoge las 3 Boletas Perdidas sobre los puentes de obsidiana y derrota al Demonio del Extraordinario.",
    choices: [
      { label: "🔥 ¡Acepto el reto del Infierno!", reply: "¡Cuida tus pasos sobre la lava y derrota a mis Diablillos primero!" },
      { label: "🌀 Regresar al CBTIS 011", action: () => exitHell() }
    ]
  }), "😈");

  buildPrankSpot(-40, -21, 'cushion', 'Cojín chistoso en Aula 101', 'cushion', { risky: false });
  buildPrankSpot(2, 24, 'bell', 'Hackear el timbre del Domo', 'bell', { risky: true });
  buildPrankSpot(0, 56, 'balloons', 'Emboscada de globos de agua', 'balloons', { risky: true });
  buildPrankSpot(20, 72, 'locker', 'Trampa en los casilleros', 'locker', { risky: false });
  buildPrankSpot(-34, -6, 'shimuur_glue', 'Pegamento en la silla de Shimuur', 'chair', { risky: false });

  buildPhilosophyKiosk(74, 46);
  const bannerRoman = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: signTex("LOS TRAVIESOS", "Club Secreto • Pregúntale a Román", "#2b9348") }));
  bannerRoman.position.set(14, 2.0, 57); scene.add(bannerRoman);

  // Botarga del Ajolote Rosa (Carrera por la Paz — 10 Aros)
  const axProf = { name: "Ajolote Rosa", hoodieColor: "#ff70a6", hasHoodie: true, hoodUp: true, skinColor: "#ff9ebb", scale: 1.12 };
  addCastNPC(new THREE.Vector3(-51, 0, 8), axProf, "Mascota Oficial • Carrera por la Paz", () => ({
    text: state.raceDone
      ? "¡Qué velocidad compa! Ya tienes el récord oficial de la Carrera por la Paz del CBTIS 011. ¿Quieres volver a correr el circuito?"
      : "¡Holaaa! Soy la botarga del Ajolote Rosa. ¿Te animas a correr la CARRERA POR LA PAZ? Son 10 aros brillantes por todo el plantel en 55 segundos.",
    choices: [
      { label: "🏁 ¡Iniciar Carrera por la Paz! (10 Aros)", action: () => startPeaceRace() },
      { label: "Ahorita caliento motores", reply: "¡Aquí te espero junto a las canchas!" }
    ]
  }), "🦎");
}