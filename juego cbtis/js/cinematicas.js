// ==================== 1. EXTENSIONES DE AUDIO Y EFECTOS DE PANTALLA PARA CINEMÁTICAS ====================
(function initCinematicExtras() {
  // Efectos de sonido dedicados a cinemáticas (sin modificar audio.js)
  if (typeof audio !== 'undefined') {
    if (!audio.playFirework) {
      audio.playFirework = function () {
        this.tone(280, 920, 0.24, 'sine', 0.04);
        this.tone(180, 48, 0.42, 'sawtooth', 0.08, 0.22);
        [784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, f * 0.88, 0.22, 'triangle', 0.045, 0.24 + i * 0.03));
      };
    }
    if (!audio.playGammaRoar) {
      audio.playGammaRoar = function () {
        this.tone(130, 42, 0.78, 'sawtooth', 0.13);
        this.tone(92, 34, 0.85, 'square', 0.09, 0.06);
        this.tone(260, 110, 0.5, 'sawtooth', 0.06, 0.12);
      };
    }
    if (!audio.playSiren) {
      audio.playSiren = function () {
        this.tone(620, 920, 0.28, 'sawtooth', 0.042);
        this.tone(920, 600, 0.28, 'sawtooth', 0.042, 0.29);
      };
    }
    if (!audio.playEngineRev) {
      audio.playEngineRev = function () {
        this.tone(70, 185, 0.36, 'sawtooth', 0.08);
        this.tone(185, 120, 0.22, 'sawtooth', 0.06, 0.36);
        this.tone(120, 260, 0.42, 'sawtooth', 0.09, 0.56);
      };
    }
    if (!audio.playHeartbeat) {
      audio.playHeartbeat = function () {
        this.tone(72, 38, 0.14, 'sine', 0.11);
        this.tone(64, 34, 0.16, 'sine', 0.09, 0.18);
      };
    }
  }

  // Capa de flash de pantalla + viñeta dramática + etiqueta de capítulo inyectadas por JS
  const container = document.getElementById('game-container') || document.body;
  if (!document.getElementById('cine-flash')) {
    const flash = document.createElement('div');
    flash.id = 'cine-flash';
    Object.assign(flash.style, {
      position: 'absolute', inset: '0', zIndex: '58', pointerEvents: 'none',
      opacity: '0', transition: 'opacity 0.12s linear', background: '#ffffff'
    });
    container.appendChild(flash);
  }
  if (!document.getElementById('cine-vignette')) {
    const vig = document.createElement('div');
    vig.id = 'cine-vignette';
    Object.assign(vig.style, {
      position: 'absolute', inset: '0', zIndex: '57', pointerEvents: 'none',
      opacity: '0', transition: 'opacity 0.45s ease',
      background: 'radial-gradient(circle, rgba(0,0,0,0) 46%, rgba(8,5,14,0.72) 100%)'
    });
    container.appendChild(vig);
  }
  if (!document.getElementById('cine-tag-badge')) {
    const tag = document.createElement('div');
    tag.id = 'cine-tag-badge';
    Object.assign(tag.style, {
      position: 'absolute', top: '12.5vh', left: '50%', transform: 'translateX(-50%)',
      zIndex: '66', pointerEvents: 'none', display: 'none',
      background: 'rgba(123,30,50,0.9)', color: '#ffd166',
      border: '1.5px solid rgba(255,209,102,0.75)', borderRadius: '50px',
      padding: '3px 16px', fontFamily: "'Fredoka', sans-serif", fontSize: '0.72rem',
      letterSpacing: '1.5px', textTransform: 'uppercase', boxShadow: '0 4px 16px rgba(0,0,0,0.6)'
    });
    container.appendChild(tag);
  }
})();

// ==================== 2. DIRECTOR CINEMATOGRÁFICO (PROPS, CÁMARA, FLASHES, CUES) ====================
const cine = {
  active: false,
  type: null,
  t: 0,
  dur: 0,
  onEnd: null,
  savedFov: 60,
  cuesFired: new Set(),
  tempObjects: [],
  flashAlpha: 0,
  flashColor: '#ffffff'
};

function cineFlash(color = '#ffffff', alpha = 0.85) {
  cine.flashColor = color;
  cine.flashAlpha = Math.max(cine.flashAlpha, alpha);
  const el = document.getElementById('cine-flash');
  if (el) {
    el.style.background = color;
    el.style.opacity = String(cine.flashAlpha);
  }
}

function addCineProp(obj) {
  scene.add(obj);
  cine.tempObjects.push(obj);
  return obj;
}

function clearCineProps() {
  cine.tempObjects.forEach(o => {
    scene.remove(o);
  });
  cine.tempObjects = [];
}

function cineCue(id, atTime, fn) {
  if (cine.t >= atTime && !cine.cuesFired.has(id)) {
    cine.cuesFired.add(id);
    fn();
  }
}

function cineEase(u) {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function cineLerp(a, b, u) {
  return a + (b - a) * Math.max(0, Math.min(1, u));
}

function cineSetCam(x, y, z, lx, ly, lz, fov = 60, roll = 0) {
  const shk = shakeTimer > 0 ? (Math.random() - 0.5) * 0.38 : 0;
  camera.position.set(x + shk, y + shk * 0.6, z + shk);
  camera.lookAt(lx, ly, lz);
  if (roll !== 0) camera.rotation.z += roll;
  if (Math.abs(camera.fov - fov) > 0.15) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

function spawnCineRing(x, y, z, color = 0x38b000, maxScale = 12, speed = 16) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.16, 10, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y, z);
  ring.userData = { isExpandingRing: true, maxScale, speed };
  return addCineProp(ring);
}

function spawnCineFireworkBurst(x, y, z) {
  const cols = [0xffd166, 0xff4d8d, 0x06d6a0, 0x4cc9f0, 0xf77f00, 0x9b5de5];
  const col = cols[Math.floor(Math.random() * cols.length)];
  spawnParticles(new THREE.Vector3(x, y, z), 26, col, 9.5, 7.5, 1.15, 0.28);
  if (audio.playFirework) audio.playFirework();
}

function spawnCineBillRain(cx, cy, cz, count = 4) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x06d6a0, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.45, 0.22);
  for (let i = 0; i < count; i++) {
    const bill = new THREE.Mesh(geo, mat);
    bill.position.set(cx + (Math.random() - 0.5) * 14, cy + 4 + Math.random() * 5, cz + (Math.random() - 0.5) * 14);
    bill.userData = { isBill: true, vy: -2.2 - Math.random() * 1.4, spin: (Math.random() - 0.5) * 6 };
    addCineProp(bill);
  }
}

function setCineSubtitle(text) {
  const sub = document.getElementById('cine-sub');
  if (sub && sub.textContent !== text) sub.textContent = text;
}

function startCinematic(type, dur, title, onEnd, badgeText = 'ESCENA CINEMATOGRÁFICA') {
  if (cine.active) clearCineProps();
  cine.active = true;
  cine.type = type;
  cine.t = 0;
  cine.dur = dur;
  cine.onEnd = onEnd;
  cine.cuesFired.clear();
  cine.savedFov = camera.fov || 60;
  cine.flashAlpha = 0;

  document.body.classList.add('cinematic-mode');
  document.getElementById('cine-title').textContent = title;
  const badge = document.getElementById('cine-tag-badge');
  if (badge) { badge.textContent = badgeText; badge.style.display = 'block'; }
  const vig = document.getElementById('cine-vignette');
  if (vig) vig.style.opacity = '1';

  closeDialogue();

  // Configuración inicial de props por escena
  if (type === 'hulk_accident') {
    const gLight = new THREE.PointLight(0x38b000, 3.2, 32);
    gLight.position.set(-52, 3.2, -41);
    addCineProp(gLight);
    if (hulkBoss && hulkBoss.mesh) {
      hulkBoss.mesh.root.visible = true;
      hulkBoss.mesh.bodyWrap.scale.setScalar(1.0);
    }
  } else if (type === 'car_chase_intro') {
    const rLight = new THREE.PointLight(0xe63946, 3.5, 28);
    rLight.position.set(-14, 3.0, 108);
    rLight.userData = { isSirenRed: true };
    const bLight = new THREE.PointLight(0x3a86ff, 3.5, 28);
    bLight.position.set(14, 3.0, 108);
    bLight.userData = { isSirenBlue: true };
    addCineProp(rLight); addCineProp(bLight);
  } else if (type === 'alonso_hero') {
    const pLight = new THREE.PointLight(0xff4d8d, 2.5, 24);
    pLight.position.set(10, 4.0, -21);
    addCineProp(pLight);
  } else if (type === 'lesly_moment') {
    const hLight = new THREE.PointLight(0xff4d8d, 2.6, 18);
    hLight.position.set(8, 3.2, 26);
    addCineProp(hLight);
  } else if (type === 'ufo_peace') {
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.4 + i * 0.85, 0.11, 8, 28),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x06d6a0 : 0x4cc9f0, transparent: true, opacity: 0.78 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(2, 1.5 + i * 5.2, 14);
      ring.userData = { isBeamRing: true, idx: i };
      addCineProp(ring);
    }
  } else if (type === 'capo') {
    const spot = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 5.5, 24, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    spot.position.set(player.pos.x, player.pos.y + 12, player.pos.z);
    addCineProp(spot);
  }
}

function endCinematic() {
  if (!cine.active) return;
  const callback = cine.onEnd;
  const finishedType = cine.type;
  cine.active = false;
  cine.onEnd = null;
  cine.type = null;

  clearCineProps();
  camera.fov = cine.savedFov || 60;
  camera.rotation.z = 0;
  camera.updateProjectionMatrix();

  // Restaurar escala de Hulk Rudolf si se saltó su cinemática de accidente
  if (finishedType === 'hulk_accident' && hulkBoss && hulkBoss.mesh) {
    hulkBoss.mesh.bodyWrap.scale.setScalar(1.74);
  }

  document.body.classList.remove('cinematic-mode');
  const badge = document.getElementById('cine-tag-badge');
  if (badge) badge.style.display = 'none';
  const vig = document.getElementById('cine-vignette');
  if (vig) vig.style.opacity = '0';
  const flash = document.getElementById('cine-flash');
  if (flash) flash.style.opacity = '0';

  if (callback) callback();
}

// ==================== 3. DISPARADORES DE EVENTOS Y LOS 5 FINALES ====================
function triggerLabExplosion() {
  if (state.explosionDone || state.explosionActive || state.inHell) return;
  state.explosionActive = true; state.explosionTimer = 60; state.rescuedCount = 0;
  audio.playExplosion(); audio.setMode('fire');
  [[-38, -36], [-42, -40], [-37, -41]].forEach(([fx, fz]) => spawnVolumetricFire(fx, 0.16, fz, 1.18));
  [[-43, -35], [-43, -41], [-36, -42]].forEach(([vx, vz], idx) => {
    const vm = buildCharMesh({ poloColor: idx === 2 ? '#1d3557' : '#d62828' });
    vm.root.position.set(vx, 0.16, vz);
    const tag = makeTag(vm.root, idx === 2 ? "Profe Atrapado" : `Alumno #${idx + 1}`, "🆘");
    scene.add(vm.root);
    victims.push({ mesh: vm, tag, pos: new THREE.Vector3(vx, 0.16, vz), rescued: false, following: false });
  });

  startCinematic('explosion', 5.4, '💥 ¡SABOTAJE EN EL LAB 102!', () => {
    document.getElementById('emergency-hud').classList.add('active');
    updateHUD();
    showToast("🔥 ¡Entra al Lab 102, presiona E junto a los 3 atrapados y llévalos al Gran Domo!", "#ff5400");
  }, 'ACTO III • EMERGENCIA EN VIVO');
}

function playIntroCinematic() {
  startCinematic('intro', 9.0, 'CBTIS 011: CAOS Y LEYENDAS', () => {
    showToast("⭐ Habla con Lesly, Andrea, Karen, Izak y Roque Enroque. ¡Cuidado con Fer y el accidente de Rudolf!", "#7b1e32");
  }, 'HERMOSILLO, SONORA • PRÓLOGO');
}

function playFerVictoryCinematic() {
  startCinematic('fer_victory', 4.8, '🔑 LLAVE MAESTRA RECUPERADA', () => {
    showToast("☢️ ¡Corre al Lab 102! Rudolf tuvo un accidente químico y mutó en Hulk Rudolf.", "#55a630");
  }, 'ACTO II • COMPLETADO');
}

function playHulkAccidentCinematic(onAfter) {
  audio.setMode('boss');
  startCinematic('hulk_accident', 6.8, '☢️ ACCIDENTE GAMMA: ¡HULK RUDOLF!', onAfter, 'ACTO III • JEFE MUTANTE (MODO DIFÍCIL)');
}

function playHulkCuredCinematic(onAfter) {
  audio.playFanfare();
  startCinematic('hulk_cured', 5.5, '💚 ¡RUDOLF HA VUELTO A LA NORMALIDAD!', onAfter, 'ACTO III • SUPERADO');
}

function playCarChaseIntroCinematic(onAfter) {
  audio.setMode('alert');
  startCinematic('car_chase_intro', 6.4, '🚗 ¡PERSECUCIÓN EN ALFREDO EGUIARTE!', onAfter, 'ACTO IV • FUGA EN AUTO');
}

function playCarChaseWinCinematic(onAfter) {
  audio.setMode('victory');
  audio.playFanfare();
  startCinematic('car_chase_win', 5.5, '🏁 ¡FUGA COMPLETADA POR HERMOSILLO!', onAfter, 'ACTO IV • COMPLETADO');
}

function playAlonsoHeroCinematic(onAfter) {
  audio.playFanfare();
  startCinematic('alonso_hero', 5.6, '💘⚡ ALONSO: OPERACIÓN CORAZÓN GAMER', onAfter, 'TRAMA PERSONAL • ALONSO');
}

function playHellEnterCinematic(onAfter) {
  audio.playPortal();
  startCinematic('hell_enter', 4.8, '🔥 EL INFRAMUNDO DEL CBTIS 011', onAfter, 'DIMENSIÓN INFERNAL');
}

function playLeslyMomentCinematic(onAfter) {
  startCinematic('lesly_moment', 4.0, '💖 JESÚS Y LESLY • PAREJA DEL 011', onAfter, 'MOMENTO ESPECIAL');
}

function triggerUfoEnding(peaceful) {
  if (state.inHell) exitHell();
  setWeather(2); skyUniforms.aurora.value = 1.0;
  ufoBoss.visible = true; ufoBoss.position.set(2, 26, 14);
  if (peaceful) {
    ufoBeam.visible = true; audio.setMode('victory'); audio.playFanfare();
    startCinematic('ufo_peace', 8.5, '🛸 FINAL 1: AMIGOS DE LOS OVNIS', () => showEnding(1), 'FINAL 1 / 5 • PACÍFICO');
  } else {
    ufoBeam.visible = false; audio.setMode('ufo');
    state.ufoPhase = 1; state.ufoDronesSpawned = false;
    ufoDrones.forEach(d => scene.remove(d.mesh)); ufoDrones = [];
    if (ufoShieldMesh) ufoShieldMesh.visible = false;
    startCinematic('ufo_war', 5.4, '👽 ¡GUERRA CONTRA LOS OVNIS!', () => {
      state.ufoActive = true; state.ufoHp = state.ufoMaxHp = 620; qte.cooldown = 2.0;
      document.getElementById('boss-hud').classList.add('active');
      document.getElementById('boss-title').textContent = '🛸 PLATILLO JEFE ALIENÍGENA (DIFÍCIL)';
      updateBossBar(state.ufoHp, state.ufoMaxHp);
      showToast("🔫 ¡Usa armas (3-5), Rayo X, Escudo N, Relámpago M y QTE (Q) para derribar al OVNI!", "#4cc9f0");
    }, 'FINAL 2 / 5 • BATALLA FINAL');
  }
}

function triggerArsonEnding() {
  if (!state.pyroKit) {
    showToast("🧨 ¡Necesitas comprar Pirotecnia Clandestina ($300) en la Tienda (B) primero!", "#ef476f");
    return;
  }
  if (state.inHell) exitHell();
  setWeather(1); audio.playExplosion(); audio.setMode('fire');
  [[-40, -22], [38, 34], [2, 14], [60, 6], [-22, 47], [22, -88]].forEach(([fx, fz]) => spawnVolumetricFire(fx, 2.5, fz, 3.6));
  startCinematic('arson', 8.4, '🔥 FINAL 3: ¡SE QUEMA EL CBTIS 011!', () => showEnding(3), 'FINAL 3 / 5 • CAOS TOTAL');
}

function triggerCapoEnding() {
  if (state.capoShown) return;
  state.capoShown = true;
  audio.setMode('victory'); audio.playFanfare();
  startCinematic('capo', 7.0, '💵 FINAL 4: REYES DEL CONTRABANDO', () => showEnding(4), 'FINAL 4 / 5 • IMPERIO');
}

function triggerFestivalEnding() {
  if (state.inHell) exitHell();
  setWeather(2); skyUniforms.aurora.value = 1.0;
  audio.setMode('victory'); audio.playFanfare();
  startCinematic('festival', 9.0, '🎉 FINAL 5: LEYENDAS ETERNAS DEL 011', () => showEnding(5), 'FINAL VERDADERO • 5 / 5');
}

// Registro persistente de finales desbloqueados en localStorage
function saveUnlockedEnding(id) {
  try {
    const raw = localStorage.getItem('cbtis011_endings_v2');
    const arr = raw ? JSON.parse(raw) : [];
    if (!arr.includes(id)) {
      arr.push(id);
      localStorage.setItem('cbtis011_endings_v2', JSON.stringify(arr));
    }
    return arr;
  } catch (e) {
    return [id];
  }
}

function showEnding(id) {
  const unlockedList = saveUnlockedEnding(id);
  const data = {
    1: {
      badge: `FINAL 1 / 5 — PACÍFICO (${unlockedList.length}/5 DESBLOQUEADOS)`,
      title: '🛸 Amigos de los OVNIs',
      desc: 'Tras ganarse el respeto del plantel y absorber el Núcleo Cósmico, Jesús (con Lesly a su lado), Alonso, Frank y Rudolf hicieron amistad con la flota intergaláctica sobre el Gran Domo. Ahora viajan por la galaxia con burritos de machaca infinitos.'
    },
    2: {
      badge: `FINAL 2 / 5 — COMBATE ALIEN (${unlockedList.length}/5 DESBLOQUEADOS)`,
      title: '👽 Defensores del CBTIS 011',
      desc: '¡Sobrevivieron a Hulk Rudolf y derribaron al Platillo Jefe Alienígena en Modo Difícil en pleno cielo de Hermosillo usando reflejos críticos, poderes y armas caseras! Todo el plantel y Plaza Dila los ovacionan.'
    },
    3: {
      badge: `FINAL 3 / 5 — CAOS TOTAL (${unlockedList.length}/5 DESBLOQUEADOS)`,
      title: '🔥 ¡Se Quemó la Escuela!',
      desc: 'Tras completar todas las travesuras, escapar en auto y encender la pirotecnia clandestina, el CBTIS 011 arde en llamas épicas mientras los 4 compas caminan en cámara lenta hacia Alfredo Eguiarte sin mirar atrás.'
    },
    4: {
      badge: `FINAL 4 / 5 — IMPERIO (${unlockedList.length}/5 DESBLOQUEADOS)`,
      title: '💵 Reyes del Contrabando del 011',
      desc: 'Con más de $1,200 en la bolsa, Fer derrotado y burlando al estricto Prefecto Moto Moto, dominan todo el mercado clandestino de tareas, exámenes y sodas desde Zona Norte hasta el Billar El 011.'
    },
    5: {
      badge: `FINAL VERDADERO 5 / 5 — SAGA COMPLETA (${unlockedList.length}/5 DESBLOQUEADOS)`,
      title: '🎉 Leyendas Eternas del CBTIS 011',
      desc: 'Completaron toda la saga: las 4 pistas de Andrea, Karen, Izak y Roque Enroque; vencieron a Fer; rescataron el Lab 102 y curaron a Hulk Rudolf; escaparon en auto por Hermosillo y recuperaron las Boletas del Inframundo. Bajo la aurora boreal, Jesús, Lesly, Alonso, Frank, Rudolf, Cuvontes, Derek y toda la escuela celebran.'
    }
  }[id];

  document.getElementById('end-badge').textContent = data.badge;
  document.getElementById('end-title').textContent = data.title;
  document.getElementById('end-desc').textContent = data.desc;
  document.getElementById('end-stats').innerHTML = `
    💵 Dinero final: <b>$${state.money}</b> • Nivel: <b>Nv.${state.level}</b> • Reputación: <b>${state.rep}</b><br>
    📖 Trama: Pistas <b>${state.storyClues.size}/4</b> • Fer: <b>${state.bullyDefeated ? '✅' : '❌'}</b> • Hulk Rudolf: <b>${state.hulkDefeated ? '✅' : '❌'}</b> • Fuga Auto: <b>${state.carChaseDone ? '✅' : '❌'}</b> • Infierno: <b>${state.hellQuestDone ? '✅' : '❌'}</b><br>
    💘 Alonso Galán: <b>${state.alonsoGalantBuff ? '✅' : '❌'}</b> • 🐶 Perritos: <b>${state.dogsPetted ? state.dogsPetted.size : 0}/4</b> • 🥚 Secretos: <b>${state.eggs.size}</b> • 🏁 Finales: <b>${unlockedList.sort().join(', ')}</b>
  `;
  document.getElementById('ending-modal').classList.add('open');
}

// ==================== 4. BUCLE DIRECTOR DE TODAS LAS CINEMÁTICAS ====================
function updateCinematic(dt) {
  cine.t += dt;
  const u = Math.min(1, cine.t / Math.max(0.1, cine.dur));

  // Decaimiento del flash de pantalla
  if (cine.flashAlpha > 0) {
    cine.flashAlpha = Math.max(0, cine.flashAlpha - dt * 1.9);
    const fl = document.getElementById('cine-flash');
    if (fl) fl.style.opacity = String(cine.flashAlpha);
  }

  // Animación de props temporales creados por el Director
  for (let i = cine.tempObjects.length - 1; i >= 0; i--) {
    const obj = cine.tempObjects[i];
    if (obj.userData.isExpandingRing) {
      obj.scale.addScalar(obj.userData.speed * dt);
      obj.material.opacity = Math.max(0, 1 - obj.scale.x / obj.userData.maxScale);
      if (obj.scale.x >= obj.userData.maxScale) {
        scene.remove(obj); cine.tempObjects.splice(i, 1);
      }
    } else if (obj.userData.isBill) {
      obj.position.y += obj.userData.vy * dt;
      obj.rotation.x += obj.userData.spin * dt;
      obj.rotation.y += obj.userData.spin * 0.7 * dt;
      if (obj.position.y < 0.2) { scene.remove(obj); cine.tempObjects.splice(i, 1); }
    } else if (obj.userData.isBeamRing) {
      obj.position.y += dt * 4.5;
      if (obj.position.y > 23) obj.position.y = 1.2;
      obj.rotation.z += dt * 2.5;
    } else if (obj.userData.isSirenRed) {
      obj.intensity = Math.sin(cine.t * 16) > 0 ? 4.2 : 0.2;
    } else if (obj.userData.isSirenBlue) {
      obj.intensity = Math.sin(cine.t * 16) <= 0 ? 4.2 : 0.2;
    }
  }

  // ---------- 1. INTRO MULTICÁMARA ----------
  if (cine.type === 'intro') {
    if (cine.t < 2.4) {
      const k = cineEase(cine.t / 2.4);
      cineSetCam(cineLerp(-32, 22, k), cineLerp(10, 6.5, k), cineLerp(136, 108, k), 0, 3.2, 100, cineLerp(58, 52, k));
      setCineSubtitle("Hermosillo, Sonora... Plaza Dila, el Billar El 011 y Calle Alfredo Eguiarte despiertan frente a nuestra prepa.");
    } else if (cine.t < 4.8) {
      const k = cineEase((cine.t - 2.4) / 2.4);
      cineSetCam(cineLerp(16, -14, k), cineLerp(4.2, 5.5, k), cineLerp(96, 86, k), -4, 1.5, 93, 50);
      setCineSubtitle("Don Chema y los perritos de la entrada saludan a todos... pero adentro algo muy raro está pasando.");
    } else if (cine.t < 7.0) {
      const k = cineEase((cine.t - 4.8) / 2.2);
      cineSetCam(cineLerp(-24, -46, k), cineLerp(8, 5.5, k), cineLerp(-14, -36, k), -48, 2.2, -40, 56);
      cineCue('intro_gamma', 5.2, () => {
        spawnCineRing(-56, 0.4, -42, 0x38b000, 10, 11);
        if (audio.playGammaRoar) audio.playGammaRoar();
      });
      setCineSubtitle("Robaron el Expediente Guinda, Fer tomó las canchas... ¡y hubo un accidente gamma con Rudolf en el Lab 102!");
    } else {
      const k = cineEase((cine.t - 7.0) / 2.0);
      cineSetCam(cineLerp(22, 2, k), cineLerp(14, 5.2, k), cineLerp(44, 34, k), 4, 2.2, 20, cineLerp(62, 54, k));
      setCineSubtitle("Jesús, Lesly, Alonso, Frank y toda la banda del CBTIS 011: es hora de salvar la escuela.");
    }
  }

  // ---------- 2. JEFE FER (EL BULLY DE 6TO) ----------
  else if (cine.type === 'boss') {
    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      cineSetCam(-42 + Math.sin(k * 2.2) * 10, cineLerp(6.2, 2.6, k), 20 + Math.cos(k * 2.2) * 10, -42, 1.8, 20, cineLerp(62, 46, k), 0.05);
      setCineSubtitle("Fer cierra el paso en las canchas de básquetbol con la Llave Maestra del Expediente Guinda...");
    } else {
      const k = cineEase((cine.t - 2.2) / 2.8);
      cineCue('fer_roar', 2.4, () => {
        shakeTimer = 0.45;
        cineFlash('#e63946', 0.45);
        audio.playShockwave();
        spawnCineRing(-42, 0.3, 20, 0xe63946, 11, 14);
        spawnParticles(new THREE.Vector3(-42, 1.5, 20), 22, 0xff5400, 7, 5, 0.8, 0.24);
      });
      cineSetCam(-42 + Math.sin(cine.t * 2.5) * 4.2, 2.1, 20 + 5.8 - k * 1.4, -42, 2.1, 20, 42, -0.04);
      setCineSubtitle("¡MODO DIFÍCIL! Fer golpea duro: esquiva con Shift, usa Escudo (N) y remata en el Círculo Crítico (Q).");
    }
  }

  // ---------- 3. VICTORIA CONTRA FER ----------
  else if (cine.type === 'fer_victory') {
    if (cine.t < 2.4) {
      cineCue('fer_key_flash', 0.3, () => { cineFlash('#ffd166', 0.5); audio.playFanfare(); });
      cineSetCam(-42 + Math.cos(cine.t * 1.8) * 7, 3.0, 20 + Math.sin(cine.t * 1.8) * 7, -42, 1.6, 20, 48);
      setCineSubtitle("¡Fer reconoce la derrota y entrega la Llave Maestra! 'Aguas compa... algo explotó detrás del Lab 102.'");
    } else {
      const k = cineEase((cine.t - 2.4) / 2.4);
      cineSetCam(cineLerp(-42, -38, k), cineLerp(5, 11, k), cineLerp(10, -24, k), -54, 3.0, -42, 55);
      spawnParticles(new THREE.Vector3(-54, 2.5, -42), 3, 0x38b000, 5, 7, 0.8, 0.28);
      setCineSubtitle("Una columna de humo verde radiactivo sube desde el Laboratorio 102... ¡Rudolf está ahí adentro!");
    }
  }

  // ---------- 4. SABOTAJE Y EXPLOSIÓN LAB 102 ----------
  else if (cine.type === 'explosion') {
    cineCue('exp_boom1', 0.2, () => {
      shakeTimer = 0.7; cineFlash('#ff9f1c', 0.85); audio.playExplosion();
      spawnCineRing(-40, 0.6, -38, 0xff5400, 16, 18);
    });
    cineCue('exp_boom2', 2.4, () => {
      shakeTimer = 0.5; cineFlash('#ff5400', 0.55); audio.playExplosion();
      spawnCineRing(-40, 1.2, -38, 0xffd166, 14, 15);
    });
    if (cine.t < 2.7) {
      cineSetCam(-26 + Math.sin(cine.t * 1.8) * 6, 8.5, -24 + Math.cos(cine.t * 1.8) * 6, -40, 2.2, -38, 58, 0.06);
      setCineSubtitle("¡BOOOOM! ¡Las calderas del Laboratorio 102 acaban de explotar por el sabotaje!");
    } else {
      const k = cineEase((cine.t - 2.7) / 2.7);
      cineSetCam(cineLerp(-30, -33, k), cineLerp(4.2, 2.8, k), cineLerp(-38, -36, k), -41, 1.4, -39, 46);
      setCineSubtitle("¡Hay 3 personas atrapadas entre las llamas! Rescátalas con E y llévalas a salvo bajo el Gran Domo.");
    }
    spawnParticles(new THREE.Vector3(-40 + (Math.random() - 0.5) * 6, 2.8, -38 + (Math.random() - 0.5) * 5), 5, 0xff5400, 7, 8, 0.85, 0.34);
  }

  // ---------- 5. ACCIDENTE GAMMA: RUDOLF SE CONVIERTE EN HULK RUDOLF ----------
  else if (cine.type === 'hulk_accident') {
    const bx = -56, bz = -42;
    if (cine.t < 2.0) {
      const k = cineEase(cine.t / 2.0);
      cineCue('hulk_hb', 0.4, () => { if (audio.playHeartbeat) audio.playHeartbeat(); });
      cineSetCam(cineLerp(-43, -46, k), cineLerp(3.0, 2.0, k), cineLerp(-37, -39, k), -48, 1.0, -40, cineLerp(56, 40, k));
      spawnParticles(new THREE.Vector3(-48, 1.2, -40), 3, 0x38b000, 3, 5, 0.65, 0.18);
      setCineSubtitle("Rudolf: 'Nomás le echo un chorrito de esta soda verde del Lab 102 para conseguir novia... ¿qué podría salir mal?'");
    } else if (cine.t < 4.4) {
      const k = cineEase((cine.t - 2.0) / 2.4);
      cineCue('hulk_burst', 2.05, () => {
        shakeTimer = 0.85; cineFlash('#38b000', 0.9);
        if (audio.playGammaRoar) audio.playGammaRoar();
        spawnCineRing(bx, 0.5, bz, 0x38b000, 18, 16);
        spawnCineRing(bx, 2.0, bz, 0xd9ed92, 14, 14);
      });
      if (hulkBoss && hulkBoss.mesh) {
        hulkBoss.mesh.bodyWrap.scale.setScalar(cineLerp(1.0, 1.74, k));
        hulkBoss.mesh.leftArm.rotation.x = -2.4 * Math.sin(k * Math.PI);
        hulkBoss.mesh.rightArm.rotation.x = -2.4 * Math.sin(k * Math.PI);
      }
      cineSetCam(bx + Math.sin(k * 3.1) * 9, cineLerp(2.0, 5.2, k), bz + Math.cos(k * 3.1) * 9, bx, 2.8, bz, cineLerp(44, 62, k), -0.07);
      spawnParticles(new THREE.Vector3(bx, 2.2, bz), 6, 0x70e000, 8, 7, 0.85, 0.28);
      setCineSubtitle("¡RADIACIÓN GAMMA FUERA DE CONTROL! ¡Rudolf muta en el colosal HULK RUDOLF!");
    } else {
      const k = cineEase((cine.t - 4.4) / 2.4);
      cineCue('hulk_slam', 4.6, () => {
        shakeTimer = 0.7; cineFlash('#d9ed92', 0.55); audio.playShockwave();
        spawnCineRing(bx, 0.35, bz, 0x70e000, 20, 20);
      });
      cineSetCam(bx + 7.5 - k * 2, 1.9 + k * 1.4, bz + 8.5, bx, 3.4, bz, 44);
      setCineSubtitle("¡HULK RUDOLF APLASTAR!... ¡Derrótalo en combate (740 HP) para quitarle la radiación y recuperar a tu compa!");
    }
  }

  // ---------- 6. CURACIÓN DE HULK RUDOLF ----------
  else if (cine.type === 'hulk_cured') {
    const bx = hulkBoss ? hulkBoss.pos.x : -56, bz = hulkBoss ? hulkBoss.pos.z : -42;
    cineCue('hulk_cure_flash', 0.3, () => {
      cineFlash('#06d6a0', 0.85); audio.playPortal();
      spawnCineRing(bx, 1.0, bz, 0x4cc9f0, 15, 13);
    });
    const k = cineEase(u);
    if (hulkBoss && hulkBoss.mesh && k < 0.65) {
      hulkBoss.mesh.bodyWrap.scale.setScalar(cineLerp(1.74, 0.95, k / 0.65));
    }
    cineSetCam(bx + Math.sin(cine.t * 1.6) * 9, 3.4 + Math.sin(cine.t) * 0.8, bz + Math.cos(cine.t * 1.6) * 9, bx, 1.8, bz, 50);
    spawnParticles(new THREE.Vector3(bx, 1.8, bz), 5, k < 0.5 ? 0x38b000 : 0x4cc9f0, 6, 6, 0.8, 0.2);
    if (u < 0.55) setCineSubtitle("¡La energía gamma se disipa por completo! Rudolf vuelve a su tamaño normal...");
    else setCineSubtitle("Rudolf: '¡Gracias compas! Ya puedo volver al equipo (F4) y les comparto mi Salto Sísmico Gamma (Tecla Y)!'");
  }

  // ---------- 7. PERSECUCIÓN EN AUTO — INTRO ----------
  else if (cine.type === 'car_chase_intro') {
    cineCue('car_rev1', 0.3, () => { if (audio.playEngineRev) audio.playEngineRev(); });
    cineCue('car_siren1', 1.8, () => { if (audio.playSiren) audio.playSiren(); cineFlash('#e63946', 0.32); });
    cineCue('car_siren2', 3.6, () => { if (audio.playSiren) audio.playSiren(); cineFlash('#3a86ff', 0.32); });
    cineCue('car_rev2', 5.0, () => { if (audio.playEngineRev) audio.playEngineRev(); shakeTimer = 0.35; });

    if (cine.t < 2.6) {
      const k = cineEase(cine.t / 2.6);
      cineSetCam(cineLerp(-18, 6, k), 1.6, cineLerp(116, 114, k), -4, 1.1, 108, 46, 0.04);
      setCineSubtitle("Izak conectó el disco duro del Expediente Guinda al carro deportivo afuera de Calle Alfredo Eguiarte.");
    } else if (cine.t < 4.6) {
      const k = cineEase((cine.t - 2.6) / 2.0);
      cineSetCam(cineLerp(24, -22, k), 6.2, 118, 0, 1.4, 108, 56);
      setCineSubtitle("¡ALERTA ROJA! ¡Moto Moto mandó patrullas para bloquear Plaza Dila y el Billar El 011!");
    } else {
      const k = cineEase((cine.t - 4.6) / 1.8);
      cineSetCam(cineLerp(-6, -12, k), cineLerp(2.4, 3.8, k), cineLerp(112, 116, k), 10, 1.2, 109, 64);
      setCineSubtitle("¡PISALE A FONDO! Usa WASD para conducir, Shift para Nitro y cruza los 6 puntos antes de que te choquen.");
    }
  }

  // ---------- 8. PERSECUCIÓN EN AUTO — VICTORIA ----------
  else if (cine.type === 'car_chase_win') {
    cineCue('car_win_fw', 0.6, () => spawnCineFireworkBurst(20, 16, 128));
    cineCue('car_win_fw2', 2.4, () => spawnCineFireworkBurst(52, 18, 132));
    cineSetCam(player.pos.x + Math.sin(cine.t * 1.4) * 12, 4.4, player.pos.z + Math.cos(cine.t * 1.4) * 12, player.pos.x, 1.4, player.pos.z, 52);
    setCineSubtitle("¡ESQUIVARON TODAS LAS PATRULLAS! El respaldo del Expediente Guinda ya está a salvo en la nube de Izak.");
  }

  // ---------- 9. ALONSO VALIENTE (TRAMA CON LAS MUJERES) ----------
  else if (cine.type === 'alonso_hero') {
    cineCue('alonso_spark', 0.4, () => { cineFlash('#ff4d8d', 0.45); spawnCineRing(8, 0.4, -22, 0xff4d8d, 10, 10); });
    cineCue('alonso_bolt', 2.8, () => { cineFlash('#4cc9f0', 0.5); audio.playBlaster(); spawnCineRing(8, 1.2, -22, 0x4cc9f0, 12, 13); });
    cineSetCam(8 + Math.sin(cine.t * 1.3) * 9, 3.2 + Math.sin(cine.t) * 0.6, -21 + Math.cos(cine.t * 1.3) * 9, 8, 1.6, -22, 48);
    spawnParticles(new THREE.Vector3(8, 2.2, -22), 4, cine.t < 2.8 ? 0xff4d8d : 0x4cc9f0, 5, 4, 0.75, 0.18);
    if (cine.t < 2.8) setCineSubtitle("Lala Sánchez y Las Chavas de 4to ovacionan a Alonso... ¡por fin habló sin salir corriendo!");
    else setCineSubtitle("⚡ ¡EVOLUCIÓN DE ALONSO! Desbloqueaste Galán Gamer (+35% tráfico) y Relámpago en Cadena (Tecla M).");
  }

  // ---------- 10. DESCENSO AL INFRAMUNDO ----------
  else if (cine.type === 'hell_enter') {
    cineCue('hell_boom', 0.3, () => { cineFlash('#ff5400', 0.7); shakeTimer = 0.45; });
    if (cine.t < 2.4) {
      const k = cineEase(cine.t / 2.4);
      cineSetCam(240 + Math.sin(k * 2.4) * 26, cineLerp(18, 7, k), 12 + Math.cos(k * 2.4) * 26, 240, 1.2, 6, 62);
      setCineSubtitle("¡BIENVENIDOS AL INFRAMUNDO DEL 011! Un mar de lava ardiente rodea las boletas perdidas del semestre.");
    } else {
      const k = cineEase((cine.t - 2.4) / 2.4);
      cineSetCam(cineLerp(248, 232, k), cineLerp(7, 4.5, k), cineLerp(-14, -22, k), 240, 2.4, -31, 48);
      setCineSubtitle("Al fondo espera el Demonio del Extraordinario... recupera las 3 boletas y derrótalo para ganar el Aura Infernal.");
    }
  }

  // ---------- 11. MOMENTO JESÚS Y LESLY ----------
  else if (cine.type === 'lesly_moment') {
    cineSetCam(8 + Math.sin(cine.t * 1.5) * 5.8, 2.4, 26 + Math.cos(cine.t * 1.5) * 5.8, 8, 1.5, 26, 44);
    spawnParticles(new THREE.Vector3(8, 2.0, 26), 3, 0xff4d8d, 3, 3.5, 0.7, 0.15);
    setCineSubtitle("💖 Lesly: '¡Échale ganas mi Papi God! Contigo y con toda la banda, el CBTIS 011 está en buenas manos.'");
  }

  // ---------- 12. LOS TRAVIESOS LEGENDARIOS ----------
  else if (cine.type === 'travesura_master') {
    cineCue('trav_fw', 1.2, () => spawnCineFireworkBurst(player.pos.x, player.pos.y + 9, player.pos.z));
    cineSetCam(player.pos.x + Math.sin(cine.t * 2.2) * 8.5, player.pos.y + 4.2, player.pos.z + Math.cos(cine.t * 2.2) * 8.5, player.pos.x, player.pos.y + 1.5, player.pos.z, 52);
    const cols = [0xff4d8d, 0xffd166, 0x06d6a0, 0x4cc9f0];
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), 5, cols[Math.floor(cine.t * 10) % cols.length], 6, 6, 0.9, 0.22);
    setCineSubtitle("🎭 ¡CAOS LEGENDARIO! Completaron las 5 travesuras de Los Traviesos sin que Moto Moto los detuviera.");
  }

  // ---------- 13. FINAL 1: OVNI EN PAZ ----------
  else if (cine.type === 'ufo_peace') {
    ufoBoss.rotation.y += dt * 2.2;
    ufoBoss.position.y = cineLerp(28, 19.5, cineEase(Math.min(1, cine.t / 3.2)));
    if (cine.t < 4.0) {
      const k = cineEase(cine.t / 4.0);
      cineSetCam(2 + Math.sin(k * 2.2) * 32, cineLerp(7, 15, k), 14 + Math.cos(k * 2.2) * 32, 2, 16, 14, 58);
      setCineSubtitle("La nave nodriza desciende bajo la aurora boreal sobre el Gran Domo del CBTIS 011...");
    } else {
      cineCue('ufo_p_beam', 4.1, () => { cineFlash('#06d6a0', 0.6); audio.playPortal(); });
      cineSetCam(2 + Math.sin(cine.t * 0.9) * 20, 10 + (cine.t - 4.0) * 1.5, 14 + Math.cos(cine.t * 0.9) * 20, 2, 12, 14, 50);
      spawnParticles(new THREE.Vector3(2, 6, 14), 5, 0x06d6a0, 5, 9, 0.85, 0.22);
      setCineSubtitle("El rayo tractor envuelve a Jesús, Lesly, Alonso, Frank y Rudolf... ¡Despegando hacia las estrellas!");
    }
  }

  // ---------- 14. FINAL 2 INTRO: GUERRA CONTRA LOS OVNIS ----------
  else if (cine.type === 'ufo_war') {
    ufoBoss.rotation.y += dt * 3.8;
    ufoBoss.position.y = cineLerp(30, 22, cineEase(u));
    cineCue('ufo_w_fl1', 0.4, () => { cineFlash('#ff4d8d', 0.55); shakeTimer = 0.5; audio.playBlaster(); });
    cineCue('ufo_w_fl2', 2.8, () => { cineFlash('#4cc9f0', 0.5); shakeTimer = 0.5; audio.playExplosion(); spawnCineRing(2, 0.5, 14, 0xff4d8d, 18, 18); });
    cineSetCam(2 + Math.sin(cine.t * 1.4) * 26, 10.5, 14 + Math.cos(cine.t * 1.4) * 26, 2, 20, 14, 56, 0.05);
    setCineSubtitle("¡CÓDIGO ROJO! El Platillo Jefe Alienígena entra en modo combate sobre el Gran Domo. ¡Defiendan Hermosillo!");
  }

  // ---------- 15. FINAL 3: ¡SE QUEMA LA ESCUELA! ----------
  else if (cine.type === 'arson') {
    shakeTimer = 0.18;
    cineCue('ars_b1', 0.3, () => { cineFlash('#ff5400', 0.75); audio.playExplosion(); });
    cineCue('ars_b2', 3.4, () => { cineFlash('#ffd166', 0.55); audio.playExplosion(); });
    cineCue('ars_b3', 6.0, () => { cineFlash('#ff5400', 0.5); audio.playExplosion(); });
    if (cine.t < 4.0) {
      const k = cineEase(cine.t / 4.0);
      cineSetCam(cineLerp(-24, 24, k), cineLerp(16, 10, k), cineLerp(48, 72, k), 0, 6, 12, 62);
      setCineSubtitle("¡La pirotecnia clandestina estalla por todo el campus en una cadena imparable!");
    } else {
      const k = cineEase((cine.t - 4.0) / 4.4);
      cineSetCam(Math.sin(cine.t * 0.6) * 14, 4.2, 90 + k * 14, 0, 6, 25, 48, -0.03);
      setCineSubtitle("Como película de acción: la banda camina en cámara lenta hacia Alfredo Eguiarte sin mirar atrás.");
    }
    spawnParticles(new THREE.Vector3((Math.random() - 0.5) * 46, 6, 16 + (Math.random() - 0.5) * 30), 6, 0xff5400, 8, 9, 0.9, 0.42);
  }

  // ---------- 16. FINAL 4: REYES DEL CONTRABANDO ----------
  else if (cine.type === 'capo') {
    cineCue('capo_fl', 0.3, () => { cineFlash('#ffd166', 0.55); });
    if (Math.random() < 0.45) spawnCineBillRain(player.pos.x, player.pos.y, player.pos.z, 3);
    cineSetCam(player.pos.x + Math.sin(cine.t * 1.45) * 8.2, player.pos.y + 3.6, player.pos.z + Math.cos(cine.t * 1.45) * 8.2, player.pos.x, player.pos.y + 1.5, player.pos.z, 48);
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 3.2, 0)), 4, 0xffd166, 5, 4, 0.8, 0.22);
    setCineSubtitle("💵 ¡Lluvia de billetes en el CBTIS 011! Derrotaron a Fer y dominan todo el negocio estudiantil de Hermosillo.");
  }

  // ---------- 17. FINAL 5 VERDADERO: GRAN FESTIVAL DE LA VICTORIA ----------
  else if (cine.type === 'festival') {
    if (Math.random() < 0.16) {
      spawnCineFireworkBurst(2 + (Math.random() - 0.5) * 34, 15 + Math.random() * 10, 14 + (Math.random() - 0.5) * 30);
    }
    if (cine.t < 4.5) {
      const k = cineEase(cine.t / 4.5);
      cineSetCam(2 + Math.sin(k * 2.5) * 28, cineLerp(14, 9, k), 14 + Math.cos(k * 2.5) * 28, 2, 9, 14, 58);
      setCineSubtitle("🎆 ¡El Expediente Guinda está a salvo! Fuegos artificiales iluminan todo Hermosillo bajo la aurora boreal.");
    } else {
      const k = cineEase((cine.t - 4.5) / 4.5);
      cineSetCam(2 + Math.sin(cine.t * 0.85) * 18, cineLerp(9, 18, k), 14 + Math.cos(cine.t * 0.85) * 18, 2, 4, 14, 52);
      setCineSubtitle("🎉 Jesús, Lesly, Alonso, Frank, Rudolf, Andrea, Karen, Izak, Roque Enroque, Cuvontes y Derek: ¡LEYENDAS DEL 011!");
    }
  }

  if (cine.t >= cine.dur) endCinematic();
}

// ==================== 5. SISTEMA DE DIÁLOGOS MEJORADO (CON SKIP DE TIPEO Y PERFIL PERSISTENTE) ====================
const dlgBox = document.getElementById('dialogue-box');
let isDialogueOpen = false, typeTimer = null, currentChoices = [];
let currentSpeakerName = '', currentSpeakerRole = '', currentSpeakerProfile = null;
let currentFullText = '', isTypingDialogue = false;

function renderDialogueChoices(choices, name, role, profile) {
  const chEl = document.getElementById('dlg-choices');
  chEl.innerHTML = '';
  const list = choices && choices.length ? choices : [{ label: 'Cerrar (E)', close: true }];
  currentChoices = list;
  list.forEach((c, idx) => {
    const b = document.createElement('button');
    b.className = 'choice-btn' + (idx === 0 ? ' accent' : '');
    b.textContent = `${idx + 1}. ${c.label}`;
    b.onclick = () => selectChoice(idx, name, role, profile);
    chEl.appendChild(b);
  });
}

function finishTypingDialogue() {
  if (!isTypingDialogue) return false;
  clearInterval(typeTimer);
  isTypingDialogue = false;
  const dtEl = document.getElementById('dlg-text');
  dtEl.textContent = currentFullText;
  renderDialogueChoices(dlgBox._pendingChoices, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
  return true;
}

function openDialogue(name, role, profile, text, choices = []) {
  isDialogueOpen = true;
  dlgBox.style.display = 'flex';
  currentSpeakerName = name;
  currentSpeakerRole = role || 'CBTIS 011';
  currentSpeakerProfile = profile || currentSpeakerProfile || SQUAD[0];
  currentFullText = text || '';
  dlgBox._pendingChoices = choices;

  document.getElementById('dlg-name').textContent = currentSpeakerName;
  document.getElementById('dlg-role').textContent = currentSpeakerRole;
  drawPortrait(document.getElementById('dlg-portrait-canvas'), currentSpeakerProfile);

  const dtEl = document.getElementById('dlg-text'), chEl = document.getElementById('dlg-choices');
  clearInterval(typeTimer);
  dtEl.textContent = '';
  chEl.innerHTML = '';
  currentChoices = [];
  isTypingDialogue = true;

  let i = 0;
  typeTimer = setInterval(() => {
    if (i < currentFullText.length) {
      dtEl.textContent += currentFullText[i];
      if (i % 3 === 0 && currentFullText[i] !== ' ') {
        audio.playVoice(currentSpeakerProfile?.voicePitch || 380, currentSpeakerProfile?.voiceType || 'triangle');
      }
      i++;
    } else {
      finishTypingDialogue();
    }
  }, 13);
}

// Clic en el texto acelera el tipeo al instante
const dlgTextEl = document.getElementById('dlg-text');
if (dlgTextEl) {
  dlgTextEl.addEventListener('click', () => finishTypingDialogue());
}

function selectChoice(idx, name, role, profile) {
  if (isTypingDialogue) { finishTypingDialogue(); return; }
  const c = currentChoices[idx];
  if (!c) return;
  const prof = profile || currentSpeakerProfile;
  const spName = name || currentSpeakerName;
  const spRole = role || currentSpeakerRole;
  audio.playClick();
  if (c.action) {
    closeDialogue();
    c.action();
  } else if (c.reply) {
    openDialogue(spName, spRole, prof, c.reply, [{ label: '¡Sale! (E)', close: true }]);
  } else {
    closeDialogue();
  }
}

function closeDialogue() {
  clearInterval(typeTimer);
  isTypingDialogue = false;
  isDialogueOpen = false;
  dlgBox.style.display = 'none';
}