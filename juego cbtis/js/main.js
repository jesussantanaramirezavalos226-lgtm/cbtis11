// ==================== 9. EXTENSIONES DE ESTADO, HELPERS Y ARMAS ====================
Object.assign(state, {
  carHp: 100,
  carNitro: 100,
  skateboardOwned: false,
  skateboardOn: false,
  gammaCD: 0,
  shieldCD: 0,
  chainCD: 0,
  benavidesEscapeDone: false,
  antennaDecoded: false,
  poolWins: 0,
  capoShown: false,
  alonsoCineShown: false,
  leslyCineShown: false
});

let playerCar = null, patrolCars = [], chaseRingMesh = null;
const CHASE_POINTS = [
  new THREE.Vector3(46, 0, 108),
  new THREE.Vector3(64, 0, 123),
  new THREE.Vector3(12, 0, 123),
  new THREE.Vector3(-48, 0, 123),
  new THREE.Vector3(-76, 0, 108),
  new THREE.Vector3(0, 0, 108)
];
let skateboardMesh = null, shieldSphereMesh = null;
let carHudEl = null, teacherChaseHudEl = null;
const benavidesChase = { active: false, timer: 35.0, throwCD: 1.2, mesh: null, pos: new THREE.Vector3(-32, 0, -30) };
let gammaMinions = [], hulkSlamZone = null;

function getDmgMult() {
  return (1 + (state.level - 1) * 0.12) * (state.hellAura ? 1.25 : 1.0) * (state.derekBugFixed ? 1.15 : 1.0);
}

function gainXP(amount) {
  state.xp += amount;
  let leveled = false;
  while (state.xp >= state.level * 100) {
    state.xp -= state.level * 100;
    state.level++;
    state.maxHp += 15;
    state.hp = state.maxHp;
    leveled = true;
  }
  if (leveled) {
    player.celebrateTimer = 0.9;
    audio.playFanfare();
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 22, 0xffd166, 6, 6, 0.85, 0.22);
    showToast(`🌟 ¡SUBISTE A NIVEL ${state.level}! +15 Vida Máx y +12% Daño`, "#ffd166");
  }
  updateHUD();
}

function addCombo() {
  state.combo++;
  state.comboTimer = 3.2;
  document.getElementById('combo-val').textContent = state.combo;
  document.getElementById('combo-pill').classList.add('active');
}

function addStoryClue(id, label) {
  if (state.storyClues.has(id)) return;
  state.storyClues.add(id);
  state.rep += 12;
  gainXP(35);
  audio.playCorrect();
  showToast(`🔎 Pista de la Trama (${state.storyClues.size}/4): ${label}`, "#4cc9f0");
  updateHUD();
}

function detectZone(x, y, z) {
  if (state.inHell || x > 160) return '🔥 El Inframundo del 011';
  if (x > 36 && z > 126) return '🎱 Billar El 011 (Pool Club)';
  if (z > 118) return '🛍️ Plaza Dila Hermosillo';
  if (z > 102) return '🚗 Calle Alfredo Eguiarte';
  if (z > 84) return 'Entrada Alfredo Eguiarte';
  if (z > 64 && Math.abs(x) < 54) return 'Pasillos Guindas';
  if (x > 24 && x < 54 && z > 24 && z < 44) return y > 7 ? 'Azotea Edificio 2 Pisos' : 'Edificio de 2 Pisos';
  if (x < -30 && x > -50 && z < -15 && z > -29) return 'Aula 101';
  if (x < -30 && x > -50 && z < -31 && z > -45) return 'Laboratorio 102';
  if (x < -38 && x > -64 && z > 43 && z < 61) return 'Cancha de Voleibol';
  if (x < -32 && z > 6 && z < 42) return 'Canchas de Básquetbol';
  if (x > -31 && x < -13 && z > 42 && z < 53) return '🍔 Cafetería CBTIS 011';
  if (x > -14 && x < 24 && z > -36 && z < -12) return 'Jardín Redes Sociales';
  if (x > 46 && z < 16 && z > -30) return 'Dirección y Biblioteca';
  if (x > 64 && z > 36 && z < 56) return 'Expo de Filosofía';
  if (z < -68) return 'Zona Norte (Mercado Negro)';
  if (Math.abs(x - 2) < 22 && Math.abs(z - 14) < 18) return 'Gran Domo Central';
  return 'Patio CBTIS 011';
}

function getActiveObjective() {
  if (state.inHell) {
    const soul = hellSouls.find(s => !s.collected);
    if (soul) return { pos: soul.pos, color: 0x06d6a0 };
    const imp = hellImps.find(i => i.alive);
    if (imp) return { pos: imp.pos, color: 0xff5400 };
    if (hellDemon && hellDemon.alive) return { pos: hellDemon.pos, color: 0xef476f };
    return { pos: new THREE.Vector3(240, 0.34, 25), color: 0x4cc9f0 };
  }
  if (state.carChaseActive && chaseRingMesh) return { pos: chaseRingMesh.position, color: 0x4cc9f0 };
  if (state.explosionActive) {
    const v = victims.find(x => !x.rescued && !x.following);
    if (v) return { pos: v.pos, color: 0xff5400 };
    return { pos: new THREE.Vector3(2, 0, 14), color: 0x06d6a0 };
  }
  if (state.storyClues.size < 4) {
    const targets = [
      { id: 'andrea', pos: new THREE.Vector3(12, 0, 22) },
      { id: 'karen', pos: new THREE.Vector3(-8, 0, 22) },
      { id: 'izak', pos: new THREE.Vector3(38, 0, 6) },
      { id: 'roque', pos: new THREE.Vector3(20, 0, -4) }
    ];
    const next = targets.find(t => !state.storyClues.has(t.id));
    if (next) return { pos: next.pos, color: 0x4cc9f0 };
  }
  if (!state.bullyDefeated && bully) return { pos: bully.pos, color: 0xef476f };
  if (!state.hulkDefeated && hulkBoss) return { pos: hulkBoss.pos, color: 0x70e000 };
  if (!state.carChaseDone && playerCar) return { pos: playerCar.pos, color: 0x4cc9f0 };
  if (!state.hellQuestDone && hellPortalCampus) return { pos: hellPortalCampus.position, color: 0xff5400 };
  if (state.cargo > 0 && buyers.length) {
    let best = buyers[0], minD = Infinity;
    buyers.forEach(b => { const d = player.pos.distanceTo(b.pos); if (d < minD) { minD = d; best = b; } });
    return { pos: best.pos, color: 0x06d6a0 };
  }
  const jesus = squadAI.find(a => a.profile.id === 0);
  if (jesus) return { pos: jesus.pos, color: 0xffd166 };
  return { pos: new THREE.Vector3(2, 0.86, 30), color: 0xffd166 };
}

function equipWeapon(idx) {
  if (!state.weapons[idx]) { showToast("🔒 Arma bloqueada. Cómprala en la Tienda (B)!", "#ef476f"); return; }
  state.curWeapon = idx;
  document.querySelectorAll('.wep-slot').forEach((s, i) => s.classList.toggle('selected', i === idx));
  if (player.mesh) {
    player.mesh.batMesh.visible = (idx === 1);
    player.mesh.gunMesh.visible = (idx >= 2);
    if (idx === 2) player.mesh.gunMesh.material.color.setHex(0xf4a261);
    if (idx === 3) player.mesh.gunMesh.material.color.setHex(0xe63946);
    if (idx === 4) player.mesh.gunMesh.material.color.setHex(0x4cc9f0);
  }
}

function unlockWeapon(idx, name) {
  state.weapons[idx] = true;
  const slot = document.querySelector(`.wep-slot[data-wep="${idx}"]`);
  if (slot) slot.classList.remove('locked');
  equipWeapon(idx);
  showToast(`⚔️ ¡Arma desbloqueada: ${name}!`, "#ffd166");
}

function updateHUD() {
  document.getElementById('hud-money').textContent = state.money;
  document.getElementById('hud-lvl').textContent = `Nv.${state.level}`;
  document.getElementById('hud-cargo').textContent = state.cargo;
  document.getElementById('hud-eggs').textContent = `${state.eggs.size}/25`;
  document.getElementById('hud-baskets').textContent = state.baskets;
  document.getElementById('hud-volley').textContent = state.volleyHits;
  document.getElementById('hud-pranks-chip').style.display = state.travesurasUnlocked ? 'inline-flex' : 'none';
  document.getElementById('hud-pranks').textContent = `${state.pranksDone}/${state.pranksTotal}`;
  document.getElementById('hud-rep').textContent = `Rep: ${state.rep}`;
  document.getElementById('hp-fill').style.width = `${Math.max(0, (state.hp / state.maxHp) * 100)}%`;
  document.getElementById('shield-fill').style.width = `${state.shield}%`;
  document.getElementById('dash-fill').style.width = `${player.dashEnergy}%`;
  document.getElementById('hud-power-badge').style.display = state.superPower ? 'inline-flex' : 'none';
  document.getElementById('hud-hell-badge').style.display = state.hellAura ? 'inline-flex' : 'none';
  document.getElementById('hud-chrono-badge').style.display = state.chronoUnlocked ? 'inline-flex' : 'none';

  const qChap = document.getElementById('quest-chapter');
  const qt = document.getElementById('quest-title'), qd = document.getElementById('quest-desc');
  if (state.inHell) {
    qChap.textContent = "ACTO V • EL PACTO DEL INFRAMUNDO";
    qt.textContent = "🔥 Misión: El Inframundo del 011";
    qd.textContent = `Boletas: ${state.hellSoulsFound}/3 • Diablillos: ${state.hellImpsDefeated}/3 • Demonio: ${hellDemon && hellDemon.alive ? 'Vivo' : 'Derrotado'}`;
  } else if (state.carChaseActive) {
    qChap.textContent = "ACTO IV • PERSECUCIÓN EN AUTO";
    qt.textContent = "🚨 ¡Fuga por Alfredo Eguiarte y Plaza Dila!";
    qd.textContent = `Puntos cruzados: ${state.carCheckpoint}/${CHASE_POINTS.length} • Tiempo: ${state.carTimer.toFixed(1)}s`;
  } else if (state.raceActive) {
    qChap.textContent = "MINIJUEGO • CARRERA POR LA PAZ";
    qt.textContent = "🏁 ¡Cruza los 10 Aros Rosas!";
    qd.textContent = `Progreso: ${state.raceIdx}/10 aros • Tiempo restante: ${state.raceTimer.toFixed(1)}s`;
  } else if (state.explosionActive) {
    qChap.textContent = "ACTO III • SABOTAJE EN EL LAB 102";
    qt.textContent = "🔥 ¡EMERGENCIA EN LAB 102!";
    qd.textContent = `Rescata a los 3 atrapados (${state.rescuedCount}/3) y llévalos bajo el Gran Domo.`;
  } else if (state.storyClues.size < 4) {
    qChap.textContent = `ACTO I • EL EXPEDIENTE GUINDA (${state.storyClues.size}/4 PISTAS)`;
    qt.textContent = "🔎 Reúne a la Resistencia Estudiantil";
    qd.textContent = "Habla con Andrea, Karen, Izak y Roque Enroque (y saluda a Lesly bajo el Domo).";
  } else if (!state.bullyDefeated) {
    qChap.textContent = "ACTO II • CONFRONTACIÓN EN LAS CANCHAS";
    qt.textContent = "🥊 Derrota a Fer (El Bully — 520 HP)";
    qd.textContent = "Fer guarda la Llave Maestra en las canchas. Usa Escudo (N), Dash (Shift) y QTE (Q).";
  } else if (!state.hulkDefeated) {
    qChap.textContent = "ACTO III • ACCIDENTE GAMMA EN LAB 102";
    qt.textContent = "☢️ Detén y cura a Hulk Rudolf (740 HP)";
    qd.textContent = "Rudolf mutó detrás del Lab 102. Derrótalo para curarlo y ganar Salto Gamma (Y).";
  } else if (!state.carChaseDone) {
    qChap.textContent = "ACTO IV • FUGA DEL EXPEDIENTE GUINDA";
    qt.textContent = "🏎️ Conduce el Auto Deportivo y escapa de Moto Moto";
    qd.textContent = "Sube al auto en Calle Alfredo Eguiarte (E) y cruza los 6 puntos de control.";
  } else if (!state.hellQuestDone) {
    qChap.textContent = "ACTO V • EL PACTO DEL INFRAMUNDO";
    qt.textContent = "🔥 Recupera las 3 Boletas del Infierno";
    qd.textContent = "Cruza el Portal Infernal junto al Lab 102 y derrota al Demonio del Extraordinario.";
  } else {
    qChap.textContent = "ACTO VI • EL DESTINO DEL CBTIS 011";
    qt.textContent = "🎬 Elige el Final de la Historia";
    qd.textContent = "Habla con Andrea o Jesús en el Gran Domo para celebrar el Final Verdadero.";
  }
}

function unlockEgg(id, title, desc) {
  if (state.eggs.has(id)) return false;
  state.eggs.add(id); audio.playFanfare();
  showToast(`🥚 SECRETO ${state.eggs.size}/25: ${title} — ${desc}`, "#ff4d8d");
  updateHUD();
  return true;
}

// ==================== 12. INFRAMUNDO, VOLEIBOL, OPERACIÓN MOCHILA Y ESCAPA DEL MAESTRO ====================
function enterHell() {
  if (state.inCar) exitCar();
  state.inHell = true; state.hellQuestStarted = true;
  player.pos.set(240, 0.5, 22); player.velX = 0; player.velZ = 0; player.velY = 0; player.rotY = Math.PI;
  skyUniforms.topColor.value.setHex(0x1f0004); skyUniforms.bottomColor.value.setHex(0xc1121f);
  scene.fog = new THREE.FogExp2(0x3b0910, 0.006);
  sunLight.color.setHex(0xff5400); sunLight.intensity = 1.05;
  hemiLight.color.setHex(0xff758f); hemiLight.groundColor.setHex(0x2b0508);
  weatherMat.opacity = 0;
  audio.setMode('hell'); updateHUD();
  if (typeof playHellEnterCinematic === 'function') {
    playHellEnterCinematic(() => showToast("🔥 ¡Recolecta las 3 Boletas Perdidas y vence al Demonio del Extraordinario!", "#ff5400"));
  } else {
    audio.playPortal();
    showToast("🔥 ¡Entraste al Inframundo del 011!", "#ff5400");
  }
}

function exitHell() {
  state.inHell = false;
  player.pos.set(-25, 0, -45); player.velX = 0; player.velZ = 0; player.velY = 0;
  setWeather(weatherMode); audio.playPortal(); audio.setMode('chill'); updateHUD();
  showToast("🌀 Regresaste sano y salvo al CBTIS 011.", "#4cc9f0");
}

function checkHellCompletion() {
  if (!state.hellQuestDone && state.hellSoulsFound >= 3 && hellDemon && !hellDemon.alive) {
    state.hellQuestDone = true; state.hellAura = true;
    state.money += 500; state.rep += 50; gainXP(200);
    unlockEgg('hell', 'Conquistador del Inframundo', '¡Recuperaste las 3 boletas y venciste al Demonio! +$500 y Aura Infernal (+25% Daño + Tecla V).');
    updateHUD();
  }
}

function damageHellImp(idx, dmg) {
  const imp = hellImps[idx];
  if (!imp || !imp.alive) return;
  imp.hp -= dmg;
  spawnFloatingNum(imp.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), `-${dmg}`, '#ff9f1c');
  if (imp.hp <= 0) {
    imp.alive = false; imp.mesh.root.visible = false;
    state.hellImpsDefeated++; state.money += 55; gainXP(40); audio.playExplosion();
    spawnParticles(imp.pos.clone().add(new THREE.Vector3(0, 1, 0)), 16, 0xff5400, 5, 4, 0.6, 0.2);
    showToast(`👿 ¡Diablillo derrotado (${state.hellImpsDefeated}/3)! +$55`, "#ff9f1c");
    updateHUD();
  }
}

function damageHellDemon(dmg) {
  if (!hellDemon || !hellDemon.alive) return;
  hellDemon.hp -= dmg;
  spawnFloatingNum(hellDemon.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), `-${dmg}`, '#ff4d8d');
  if (hellDemon.hp <= 0) {
    hellDemon.alive = false; hellDemon.mesh.root.visible = false; audio.playFanfare();
    spawnParticles(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 28, 0xffd166, 7, 6, 0.85, 0.25);
    showToast("👹 ¡DERROTASTE AL DEMONIO DEL EXTRAORDINARIO!", "#ffd166");
    updateHUD(); checkHellCompletion();
  }
}

function spikeVolleyball() {
  if (!volleyState || volleyCooldown > 0) {
    showToast("🏐 Espera un instante para volver a rematar.", "#f4a261");
    return;
  }
  volleyCooldown = 1.8; player.velY = 7.4; player.onGround = false; player.atkTimer = 0.24;
  audio.playVolley(); state.volleyHits++; state.money += 20; state.rep += 3; gainXP(20);
  volleyState.fromIdx = 0; volleyState.toIdx = 2 + Math.floor(Math.random() * 2);
  volleyState.t = 0; volleyState.arcH = 4.2;
  spawnParticles(volleyState.ball.position.clone(), 14, 0xffd166, 5, 4, 0.55, 0.18);
  spawnFloatingNum(volleyState.ball.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "¡REMATE CON BUSH E ISY! +$20", "#ffd166");
  showToast(`🏐 ¡Remate de voleibol! Van ${state.volleyHits} remates (+$20)`, "#f4a261");
  updateHUD();
}

function startBackpackOp(mode) {
  state.backpackOpActive = true; state.backpackOpMode = mode; state.backpackOpTimer = 45.0; state.backpackInspected = 0;
  suspectQueue.forEach(s => scene.remove(s.mesh.root)); suspectQueue = [];
  if (mode === 'inspect') {
    for (let i = 0; i < 4; i++) {
      const sp = buildCharMesh({ poloColor: i % 2 ? "#d62828" : "#1d3557", backpackColor: i % 2 ? 0xff4d8d : 0x4cc9f0 });
      const pos = new THREE.Vector3(-4 + i * 2.6, 0, 76); sp.root.position.copy(pos);
      const tag = makeTag(sp.root, `Mochila #${i + 1}`, "🎒"); scene.add(sp.root);
      suspectQueue.push({ mesh: sp, tag, pos, checked: false, hasContraband: i === 1 || i === 3 });
    }
    document.getElementById('bp-op-title').textContent = "🎒 OPERACIÓN MOCHILA — COMITÉ ESTUDIANTIL";
    document.getElementById('bp-op-desc').textContent = "Acércate a las 4 mochilas en fila y presiona E para revisarlas (0/4).";
  } else {
    document.getElementById('bp-op-title').textContent = "🕶️ OPERACIÓN MOCHILA — EVASIÓN SIGILOSA";
    document.getElementById('bp-op-desc').textContent = "Cruza el arco detector con tu mercancía sin que Moto Moto te atrape (35s).";
    audio.setMode('stealth');
  }
  document.getElementById('backpack-op-hud').classList.add('active');
}

function startTeacherChaseMission() {
  if (state.inHell) exitHell();
  if (state.inCar) exitCar();
  benavidesChase.active = true; benavidesChase.timer = 35.0; benavidesChase.throwCD = 1.2;
  const bNpc = npcs.find(n => n.name === "Profe Benavides");
  benavidesChase.mesh = bNpc ? bNpc.mesh : null;
  benavidesChase.pos.set(-32, 0, -30);
  if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'flex';
  audio.setMode('alert');
  showToast("📚 ¡PROFE BENAVIDES SACA EXAMEN SORPRESA! ¡Corre y esquiva sus exámenes 35 segundos!", "#ffd166");
}

// ==================== SISTEMA DE AUTO MANEJABLE Y PERSECUCIÓN POLICIAL ====================
function enterCar() {
  if (!playerCar || state.inHell) return;
  state.inCar = true; state.skateboardOn = false;
  if (skateboardMesh) skateboardMesh.visible = false;
  if (player.mesh) player.mesh.root.visible = false;
  player.pos.copy(playerCar.pos);
  if (carHudEl) carHudEl.style.display = 'flex';
  if (audio.playEngineRev) audio.playEngineRev();
  showToast("🏎️ ¡Al volante! WASD conducir • Shift Nitro • E bajar.", "#4cc9f0");
}

function exitCar() {
  if (!state.inCar) return;
  state.inCar = false; playerCar.speed = 0;
  if (player.mesh) player.mesh.root.visible = !state.firstPerson;
  player.pos.set(playerCar.pos.x, 0, playerCar.pos.z - 2.6);
  if (carHudEl) carHudEl.style.display = 'none';
  if (state.carChaseActive) failCarChase("Abandonaste el auto en medio de la persecución.");
}

function startCarChaseMission() {
  if (state.inHell) exitHell();
  playerCar.pos.set(-4, 0, 108); playerCar.rotY = Math.PI / 2; playerCar.speed = 0;
  playerCar.mesh.position.copy(playerCar.pos); playerCar.mesh.rotation.y = playerCar.rotY;
  state.carHp = 100; state.carNitro = 100; state.carCheckpoint = 0; state.carTimer = 65.0;

  playCarChaseIntroCinematic(() => {
    enterCar();
    state.carChaseActive = true;
    patrolCars[0].pos.set(-36, 0, 113); patrolCars[0].mesh.visible = true; patrolCars[0].ramCD = 1.5;
    patrolCars[1].pos.set(42, 0, 114); patrolCars[1].mesh.visible = true; patrolCars[1].ramCD = 1.5;
    chaseRingMesh.position.copy(CHASE_POINTS[0]).add(new THREE.Vector3(0, 2.2, 0));
    chaseRingMesh.visible = true;
    const ci = document.getElementById('car-chase-info');
    if (ci) { ci.style.display = 'block'; ci.textContent = `🚨 Puntos: 0/${CHASE_POINTS.length} • Tiempo: 65.0s`; }
    audio.setMode('alert'); updateHUD();
    showToast("🚨 ¡A FONDO! Cruza los 6 aros cian y esquiva a las 2 patrullas de Moto Moto.", "#ef476f");
  });
}

function failCarChase(reason) {
  state.carChaseActive = false; chaseRingMesh.visible = false;
  patrolCars.forEach(p => p.mesh.visible = false);
  const ci = document.getElementById('car-chase-info');
  if (ci) ci.style.display = 'none';
  audio.setMode('chill');
  showToast(`🚨 Persecución fallida: ${reason} ¡Vuelve a intentarlo con el auto!`, "#ef476f");
  updateHUD();
}

function winCarChase() {
  state.carChaseActive = false; state.carChaseDone = true; chaseRingMesh.visible = false;
  patrolCars.forEach(p => p.mesh.visible = false);
  const ci = document.getElementById('car-chase-info');
  if (ci) ci.style.display = 'none';
  state.money += 500; state.rep += 55; gainXP(200);
  unlockEgg('drift_king', 'Piloto de Hermosillo', '¡Completaste la Persecución en Auto por Alfredo Eguiarte y Plaza Dila! +$500 y +55 Rep.');
  updateHUD();
  playCarChaseWinCinematic(() => {
    audio.setMode('chill');
    showToast("🏆 ¡Acto IV Completado! Ahora cruza el Portal al Infierno junto al Lab 102.", "#06d6a0");
  });
}

// ==================== MINIJUEGO INTERACTIVO DE BILLAR 8-BALL (CANVAS 2D) ====================
const pool = { open: false, modal: null, canvas: null, ctx: null, balls: [], cueAngle: 0, power: 0, dragging: false, dragStart: null, dragNow: null, pottedCount: 0, shotsLeft: 7 };

function initPoolModal() {
  if (pool.modal) return;
  const ov = document.createElement('div');
  ov.className = 'modal-overlay'; ov.id = 'pool-modal';
  ov.innerHTML = `
    <div class="modal-box" style="max-width:640px;text-align:center;">
      <h3>🎱 Billar El 011 — Mesa Profesional Bola 8</h3>
      <p id="pool-hud-txt" style="font-size:0.78rem;color:#ffd166;margin-bottom:8px;">Arrastra desde la bola blanca para apuntar y soltar el tiro • Tiros: 7</p>
      <canvas id="pool-canvas" width="560" height="300" style="width:100%;max-width:560px;border-radius:14px;border:5px solid #5c3a21;background:#127347;cursor:crosshair;touch-action:none;"></canvas>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
        <span style="font-size:0.72rem;color:#cbd5e1;">Mete 3+ bolas o la Bola 8 negra al final para ganar $140 + 18 Rep</span>
        <div style="display:flex;gap:8px;">
          <button class="choice-btn" id="btn-pool-reset">Reiniciar Mesa</button>
          <button class="choice-btn accent" id="btn-pool-close">Salir</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('game-container').appendChild(ov);
  pool.modal = ov; pool.canvas = document.getElementById('pool-canvas'); pool.ctx = pool.canvas.getContext('2d');

  document.getElementById('btn-pool-close').onclick = () => { pool.open = false; pool.modal.classList.remove('open'); };
  document.getElementById('btn-pool-reset').onclick = resetPoolRack;

  const getPos = e => {
    const r = pool.canvas.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    return { x: (cx / r.width) * 560, y: (cy / r.height) * 300 };
  };
  pool.canvas.addEventListener('pointerdown', e => {
    const moving = pool.balls.some(b => !b.potted && Math.hypot(b.vx, b.vy) > 0.25);
    if (moving || pool.shotsLeft <= 0) return;
    pool.dragging = true; pool.dragStart = getPos(e); pool.dragNow = pool.dragStart;
  });
  pool.canvas.addEventListener('pointermove', e => { if (pool.dragging) pool.dragNow = getPos(e); });
  pool.canvas.addEventListener('pointerup', () => {
    if (!pool.dragging) return;
    pool.dragging = false;
    const cue = pool.balls[0];
    if (!cue || cue.potted) return;
    const dx = pool.dragStart.x - pool.dragNow.x, dy = pool.dragStart.y - pool.dragNow.y;
    const dist = Math.min(130, Math.hypot(dx, dy));
    if (dist > 8) {
      const ang = Math.atan2(dy, dx), spd = (dist / 130) * 14.5;
      cue.vx = Math.cos(ang) * spd; cue.vy = Math.sin(ang) * spd;
      pool.shotsLeft--;
      audio.playClick();
    }
  });
}

function resetPoolRack() {
  pool.pottedCount = 0; pool.shotsLeft = 7;
  const cols = ['#ffffff', '#ffd166', '#3a86ff', '#e63946', '#9b5de5', '#f77f00', '#111111'];
  pool.balls = [{ x: 145, y: 150, vx: 0, vy: 0, color: cols[0], isCue: true, isEight: false, potted: false }];
  let idx = 1;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c <= r; c++) {
      pool.balls.push({
        x: 380 + r * 21, y: 150 + (c - r / 2) * 23, vx: 0, vy: 0,
        color: cols[idx], isCue: false, isEight: idx === 6, potted: false
      });
      idx++;
    }
  }
}

function openPoolMinigame() {
  initPoolModal();
  resetPoolRack();
  pool.open = true;
  pool.modal.classList.add('open');
  requestAnimationFrame(stepPoolMinigame);
}

function stepPoolMinigame() {
  if (!pool.open) return;
  const ctx = pool.ctx, W = 560, H = 300, R = 10.5;
  const pockets = [[16, 16], [W / 2, 12], [W - 16, 16], [16, H - 16], [W / 2, H - 12], [W - 16, H - 16]];

  ctx.fillStyle = '#127347'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(145, 16); ctx.lineTo(145, H - 16); ctx.stroke();

  pockets.forEach(([px, py]) => {
    ctx.fillStyle = '#09090d'; ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
  });

  // Física de bolas y colisiones
  for (let i = 0; i < pool.balls.length; i++) {
    const b = pool.balls[i];
    if (b.potted) continue;
    b.x += b.vx; b.y += b.vy;
    b.vx *= 0.982; b.vy *= 0.982;
    if (Math.hypot(b.vx, b.vy) < 0.08) { b.vx = 0; b.vy = 0; }
    if (b.x < 18 + R) { b.x = 18 + R; b.vx *= -0.88; }
    if (b.x > W - 18 - R) { b.x = W - 18 - R; b.vx *= -0.88; }
    if (b.y < 18 + R) { b.y = 18 + R; b.vy *= -0.88; }
    if (b.y > H - 18 - R) { b.y = H - 18 - R; b.vy *= -0.88; }

    for (const [px, py] of pockets) {
      if (Math.hypot(b.x - px, b.y - py) < 17) {
        if (b.isCue) { b.x = 145; b.y = 150; b.vx = 0; b.vy = 0; audio.playWrong(); }
        else { b.potted = true; pool.pottedCount++; audio.playMoney(); }
      }
    }
  }
  for (let i = 0; i < pool.balls.length; i++) {
    for (let j = i + 1; j < pool.balls.length; j++) {
      const a = pool.balls[i], b = pool.balls[j];
      if (a.potted || b.potted) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < R * 2) {
        const nx = dx / d, ny = dy / d, ov = (R * 2 - d) * 0.5;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (p > 0) { a.vx -= p * nx; a.vy -= p * ny; b.vx += p * nx; b.vy += p * ny; }
      }
    }
  }

  pool.balls.forEach(b => {
    if (b.potted) return;
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.stroke();
    if (b.isEight) { ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('8', b.x, b.y + 3.5); }
  });

  const cue = pool.balls[0];
  if (pool.dragging && cue && !cue.potted) {
    const dx = pool.dragStart.x - pool.dragNow.x, dy = pool.dragStart.y - pool.dragNow.y;
    const ang = Math.atan2(dy, dx), len = Math.min(130, Math.hypot(dx, dy));
    ctx.strokeStyle = '#ffd166'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(cue.x + Math.cos(ang) * (40 + len), cue.y + Math.sin(ang) * (40 + len)); ctx.stroke();
    ctx.setLineDash([]);
  }

  const anyMoving = pool.balls.some(b => !b.potted && Math.hypot(b.vx, b.vy) > 0.1);
  document.getElementById('pool-hud-txt').textContent = `Bolas embocadas: ${pool.pottedCount}/6 • Tiros restantes: ${pool.shotsLeft} • Victorias: ${state.poolWins}`;

  if (!anyMoving && (pool.pottedCount >= 3 || pool.shotsLeft <= 0)) {
    if (pool.pottedCount >= 3) {
      state.poolWins++; state.money += 140; state.rep += 18; gainXP(65); updateHUD();
      audio.playFanfare();
      showToast(`🎱 ¡GANASTE EN BILLAR EL 011! +$140 y +18 Rep (Victorias: ${state.poolWins})`, "#06d6a0");
      checkCapoEnding();
    } else {
      showToast("🎱 Se acabaron los tiros. ¡Dale a Reiniciar Mesa para volver a intentar!", "#ef476f");
    }
    pool.shotsLeft = 7; pool.pottedCount = 0; resetPoolRack();
  }
  requestAnimationFrame(stepPoolMinigame);
}

// ==================== INICIALIZADOR DE AUTOS, PATINETA, ESCUDO Y HOOKS ====================
function buildSportCar3D(bodyHex, isPolice = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 4.7), new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.55, roughness: 0.3 }));
  body.position.y = 0.65; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 2.3), new THREE.MeshLambertMaterial({ color: 0x1b1d24 }));
  cabin.position.set(0, 1.32, -0.2); g.add(cabin);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.45), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
  spoiler.position.set(0, 1.25, -2.15); g.add(spoiler);
  const wheels = [];
  [[-1.12, 1.45], [1.12, 1.45], [-1.12, -1.45], [1.12, -1.45]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), new THREE.MeshLambertMaterial({ color: 0x111111 }));
    w.rotation.z = Math.PI / 2; w.position.set(wx, 0.42, wz); g.add(w); wheels.push(w);
  });
  let redBar = null, blueBar = null;
  if (isPolice) {
    redBar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0xe63946 }));
    redBar.position.set(-0.45, 1.75, -0.2); g.add(redBar);
    blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0x3a86ff }));
    blueBar.position.set(0.45, 1.75, -0.2); g.add(blueBar);
  }
  return { group: g, wheels, redBar, blueBar };
}

function initExtraSystems() {
  // Auto Deportivo frente a Calle Alfredo Eguiarte
  const c3d = buildSportCar3D(0x7b1e32, false);
  c3d.group.position.set(-4, 0, 108); c3d.group.rotation.y = Math.PI / 2;
  scene.add(c3d.group);
  const cTag = makeTag(c3d.group, "Auto Deportivo", "🏎️"); cTag.position.y = 2.4;
  playerCar = { mesh: c3d.group, pos: new THREE.Vector3(-4, 0, 108), rotY: Math.PI / 2, speed: 0, wheels: c3d.wheels, tag: cTag };

  // 2 Patrullas de Moto Moto
  for (let i = 0; i < 2; i++) {
    const p3d = buildSportCar3D(0x1d3557, true);
    p3d.group.visible = false; scene.add(p3d.group);
    patrolCars.push({ mesh: p3d.group, pos: new THREE.Vector3(0, 0, 113), rotY: 0, spd: 21.5 + i * 2.0, wheels: p3d.wheels, redBar: p3d.redBar, blueBar: p3d.blueBar, ramCD: 0 });
  }

  chaseRingMesh = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 10, 26), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  chaseRingMesh.visible = false; scene.add(chaseRingMesh);

  // Patineta Urbana (K) y Esfera Escudo Electromagnético (N)
  skateboardMesh = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 1.15), new THREE.MeshLambertMaterial({ color: 0xff4d8d }));
  skateboardMesh.add(deck); skateboardMesh.visible = false; scene.add(skateboardMesh);

  shieldSphereMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.26, wireframe: true })
  );
  shieldSphereMesh.visible = false; scene.add(shieldSphereMesh);

  // HUD dinámico de Auto y Persecución del Maestro
  const container = document.getElementById('game-container') || document.body;
  carHudEl = document.createElement('div');
  Object.assign(carHudEl.style, {
    position: 'absolute', bottom: '76px', left: '50%', transform: 'translateX(-50%)',
    background: 'rgba(18,15,27,0.92)', border: '2px solid #4cc9f0', borderRadius: '16px',
    padding: '8px 16px', display: 'none', flexDirection: 'column', gap: '4px', zIndex: '40', minWidth: '290px'
  });
  carHudEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;font-family:'Fredoka',sans-serif;font-size:0.86rem;color:#ffd166;">
      <span>🏎️ AUTO DEPORTIVO 011</span><span id="car-speed">0 km/h</span>
    </div>
    <div style="display:flex;gap:8px;align-items:center;font-size:0.7rem;">
      <span>❤️</span><div class="bar-bg"><div id="car-hp-fill" class="bar-fill" style="background:#ef476f;width:100%;"></div></div>
      <span>🔥</span><div class="bar-bg"><div id="car-nitro-fill" class="bar-fill" style="background:#4cc9f0;width:100%;"></div></div>
    </div>
    <div id="car-chase-info" style="display:none;font-size:0.75rem;font-weight:800;color:#ff4d8d;text-align:center;"></div>
  `;
  container.appendChild(carHudEl);

  teacherChaseHudEl = document.createElement('div');
  Object.assign(teacherChaseHudEl.style, {
    position: 'absolute', top: '62px', left: '50%', transform: 'translateX(-50%)',
    background: 'rgba(65,10,14,0.94)', border: '2px solid #ffd166', borderRadius: '14px',
    padding: '7px 16px', display: 'none', gap: '12px', alignItems: 'center', zIndex: '38', fontWeight: '800', fontSize: '0.82rem'
  });
  teacherChaseHudEl.innerHTML = `<span>📚 ¡ESCAPA DEL EXAMEN DE BENAVIDES!</span><span id="tc-timer" style="color:#ffd166;">35.0s</span>`;
  container.appendChild(teacherChaseHudEl);

  // Conectar mesa de Billar El 011 al minijuego 2D jugable y agregar misión a Profe Benavides
  const poolNpc = npcs.find(n => n.name === "Mesa de Billar Pro");
  if (poolNpc) {
    poolNpc.getDialogue = () => ({
      text: "¡Mesa profesional lista en Billar El 011! Apunta con el ratón o dedo desde la bola blanca, ajusta la potencia y mete las bolas en las troneras.",
      choices: [
        { label: "🎱 ¡Jugar Partida de Billar Bola 8 en Vivo!", action: () => openPoolMinigame() },
        { label: "Salir de la mesa", close: true }
      ]
    });
  }
  const benaNpc = npcs.find(n => n.name === "Profe Benavides");
  if (benaNpc) {
    const oldFn = benaNpc.getDialogue;
    benaNpc.getDialogue = () => {
      const base = oldFn();
      base.choices.unshift({
        label: "🏃 ¡Reta al Profe: Escapa del Examen Sorpresa (35s • +$240)!",
        action: () => startTeacherChaseMission()
      });
      return base;
    };
  }
}

// ==================== 13. TIENDA Y BITÁCORA AMPLIADA (6 ACTOS + 5 FINALES) ====================
const SHOP_CATALOG = [
  { id: 'bat', name: '🏏 Bat de Aluminio (Arma 2)', desc: 'Golpes pesados cuerpo a cuerpo.', price: 120, isWep: 1 },
  { id: 'sling', name: '🪃 Resortera Táctica (Arma 3)', desc: 'Dispara canicas rápidas a distancia.', price: 180, isWep: 2 },
  { id: 'soda', name: '🥤 Cañón SodaBoom (Arma 4)', desc: 'Explosiones de soda agitada con daño de área.', price: 280, isWep: 3 },
  { id: 'blaster', name: '🔫 Blaster Alienígena (Arma 5)', desc: 'Tecnología OVNI de plasma devastador.', price: 460, isWep: 4 },
  { id: 'skate', name: '🛹 Patineta Urbana (Tecla K)', desc: 'Velocidad x1.62 y salto mejorado por todo el campus.', price: 150 },
  { id: 'pizza', name: '🍕 Pizza Hot-N-Ready', desc: 'Cura el 100% de tu vida al instante.', price: 85 },
  { id: 'shield', name: '🛡️ Chaleco Escudo', desc: 'Otorga +100 puntos de escudo protector.', price: 115 },
  { id: 'energy', name: '⚡ Bebida Energética', desc: 'Velocidad x1.5 durante 30 segundos.', price: 90 },
  { id: 'pyro', name: '🧨 Pirotecnia Clandestina', desc: 'Requisito del Final 3 (junto con 5 Travesuras + Fuga Auto).', price: 300 }
];

function openShop() {
  const disc = state.charId === 2 ? 0.75 : 1.0;
  document.getElementById('shop-money').textContent = state.money;
  document.getElementById('shop-discount').textContent = disc < 1 ? '(25% desc. por Frank!)' : '';
  const list = document.getElementById('shop-list'); list.innerHTML = '';
  SHOP_CATALOG.forEach(it => {
    const isFullHp = (it.id === 'pizza' && state.hp >= state.maxHp);
    const isFullShield = (it.id === 'shield' && state.shield >= 100);
    const owned = (it.isWep && state.weapons[it.isWep]) || (it.id === 'pyro' && state.pyroKit) || (it.id === 'skate' && state.skateboardOwned);
    const blocked = owned || isFullHp || isFullShield;
    const p = Math.round(it.price * disc);
    const row = document.createElement('div'); row.className = 'shop-item';
    row.innerHTML = `<div><b>${it.name}</b><p>${it.desc}</p></div>`;
    const btn = document.createElement('button');
    btn.className = 'choice-btn' + (!blocked && state.money >= p ? ' accent' : '');
    btn.textContent = owned ? 'COMPRADO' : (isFullHp ? 'VIDA LLENA' : (isFullShield ? 'ESCUDO LLENO' : `$${p}`));
    btn.disabled = blocked || state.money < p;
    btn.onclick = () => {
      state.money -= p; audio.playMoney();
      if (it.isWep) unlockWeapon(it.isWep, it.name);
      else if (it.id === 'skate') { state.skateboardOwned = true; toggleSkateboard(); showToast("🛹 ¡Patineta desbloqueada! Presiona K para subir o bajar.", "#ff9f1c"); }
      else if (it.id === 'pizza') { state.hp = state.maxHp; showToast("🍕 ¡Vida al 100%!", "#06d6a0"); }
      else if (it.id === 'shield') { state.shield = 100; showToast("🛡️ ¡Escudo al 100%!", "#4cc9f0"); }
      else if (it.id === 'energy') { player.energyDrinkTimer = 30; showToast("⚡ ¡Turbo de velocidad x1.5!", "#ffd166"); }
      else if (it.id === 'pyro') { state.pyroKit = true; showToast("🧨 ¡Pirotecnia lista!", "#ef476f"); }
      updateHUD(); openShop();
    };
    row.appendChild(btn); list.appendChild(row);
  });
  document.getElementById('shop-modal').classList.add('open');
}

function openJournal() {
  const jl = document.getElementById('journal-list');
  jl.innerHTML = `
    <div class="shop-item"><div><b>📖 Acto I: El Expediente Guinda (${state.storyClues.size}/4 Pistas)</b><p>
      • <b>Andrea (Domo):</b> ${state.storyClues.has('andrea') ? '✅ Plano obtenido' : '⏳ Habla con Andrea'} • <b>Karen:</b> ${state.storyClues.has('karen') ? '✅ Testimonio' : '⏳ Pendiente'}<br>
      • <b>Izak (Biblioteca):</b> ${state.storyClues.has('izak') ? '✅ Clave + Escudo N' : '⏳ Pendiente'} • <b>Roque Enroque:</b> ${state.storyClues.has('roque') ? '✅ Estrategia' : '⏳ Pendiente'}
    </p></div></div>
    <div class="shop-item"><div><b>🥊 Acto II & III: Fer, Lab 102 y Hulk Rudolf</b><p>
      • <b>Fer (El Bully — 520 HP):</b> ${state.bullyDefeated ? '✅ Derrotado (Llave Maestra)' : '⏳ Rétalo en las canchas'}<br>
      • <b>Rescate Lab 102:</b> ${state.explosionDone ? '✅ Superado' : '⏳ En alerta'} • <b>Hulk Rudolf (740 HP, 3 Fases):</b> ${state.hulkDefeated ? '✅ Curado (Salto Gamma Y + Rudolf F4)' : '☢️ Mutado detrás del Lab 102'}
    </p></div></div>
    <div class="shop-item"><div><b>🏎️ Acto IV & V: Fuga en Auto e Inframundo</b><p>
      • <b>Persecución en Auto (6 Puntos):</b> ${state.carChaseDone ? '✅ Completada' : '⏳ Auto deportivo afuera de Alfredo Eguiarte'}<br>
      • <b>Inframundo del 011:</b> ${state.hellQuestDone ? '✅ Completada (Aura Infernal V)' : `⏳ Boletas ${state.hellSoulsFound}/3 • Demonio ${hellDemon && hellDemon.alive ? 'Vivo' : 'Derrotado'}`}
    </p></div></div>
    <div class="shop-item"><div><b>💘 Trama de Alonso, Nuevo Elenco y Misiones Extra</b><p>
      • <b>Alonso con las Mujeres:</b> ${state.alonsoGalantBuff ? '✅ Galán Gamer + Relámpago M' : `⏳ Etapa ${state.alonsoStage}/4 (Usa F2 con Lala y Chavas de 4to)`}<br>
      • <b>Escapa del Profe Benavides:</b> ${state.benavidesEscapeDone ? '✅ Completado' : '⏳ Habla con Profe Benavides'} • <b>Antena Parabólica:</b> ${state.antennaDecoded ? '✅ Decodificada' : '⏳ Techo de Dirección'}<br>
      • <b>Cuvontes:</b> ${state.cuvontesDone ? '✅' : '⏳'} • <b>Derek Overclock:</b> ${state.derekBugFixed ? '✅' : '⏳'} • <b>Perritos Entrada:</b> ${state.dogsPetted ? state.dogsPetted.size : 0}/4 • <b>Billar Ganados:</b> ${state.poolWins}
    </p></div></div>
    <div class="shop-item"><div><b>🎬 Requisitos de los 5 Finales (Modo Difícil)</b><p>
      1) <b>OVNI Paz:</b> 4 Pistas + Fer + Núcleo Cósmico + 90 Rep.<br>
      2) <b>Guerra OVNI:</b> Curar a Hulk Rudolf + 3 Armas (Jefe 620 HP).<br>
      3) <b>Caos Total:</b> Pirotecnia + 5 Travesuras + Fuga en Auto.<br>
      4) <b>Contrabando:</b> $1,500 + 6 Ventas + Fer vencido + 1 Victoria en Billar.<br>
      5) <b>Final Verdadero:</b> Completar Actos I al V y hablar con Andrea o Jesús.
    </p></div></div>
  `;
  document.getElementById('journal-modal').classList.add('open');
}

// ==================== 14. CARRERA POR LA PAZ (10 CHECKPOINTS) ====================
const RACE_COORDS = [
  [-32, 14], [-12, 14], [14, 14], [26, 32], [18, 56],
  [-8, 62], [-28, 48], [-32, -8], [-12, -32], [2, 14]
];
let raceRingMesh = null;

function startPeaceRace() {
  if (state.inHell) exitHell();
  if (state.inCar) exitCar();
  state.raceActive = true; state.raceTimer = 55.0; state.raceIdx = 0;
  if (!raceRingMesh) {
    raceRingMesh = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 10, 24), new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    scene.add(raceRingMesh);
  }
  const [rx, rz] = RACE_COORDS[0];
  raceRingMesh.position.set(rx, 2.2, rz); raceRingMesh.visible = true;
  document.getElementById('race-hud').classList.add('active');
  document.getElementById('race-status').textContent = "Aros cruzados: 0 / 10 — ¡Corre y salta por los aros rosas!";
  audio.setMode('boss'); updateHUD();
  showToast("🏁 ¡Arranca la Carrera por la Paz! Cruza los 10 aros rosas.", "#ff4d8d");
}

// ==================== 15. QTE CRÍTICO, COMBATE, JEFES (FER & HULK RUDOLF) Y 6 PODERES ====================
function triggerQTE(targetObj) {
  if (qte.active) return;
  qte.active = true; qte.maxTime = DIFFICULTY.qteWindow; qte.timer = qte.maxTime; qte.targetEntity = targetObj;
  const el = document.getElementById('qte-overlay');
  el.classList.add('active'); el.style.display = 'flex';
}

function resolveQTE(success) {
  if (!qte.active) return;
  qte.active = false;
  const el = document.getElementById('qte-overlay');
  el.classList.remove('active'); el.style.display = 'none';
  if (success && qte.targetEntity) {
    slowMo = 0.42; shakeTimer = 0.35; audio.playCrit(); addCombo();
    const critDmg = Math.round(115 * (state.derekBugFixed ? 1.15 : 1.0));
    const tPos = qte.targetEntity.pos || qte.targetEntity.position;
    spawnParticles(tPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 26, 0xffd166, 7, 6, 0.75, 0.24);
    spawnFloatingNum(tPos.clone().add(new THREE.Vector3(0, 2.8, 0)), `💥 ¡CRÍTICO BRUTAL -${critDmg}!`, '#ffd166');
    if (bully && bully.active) damageBully(critDmg);
    if (hulkBoss && hulkBoss.active) damageHulk(critDmg);
    if (state.ufoActive) damageUfo(critDmg);
    if (state.inHell && hellDemon && hellDemon.alive) damageHellDemon(critDmg);
  }
}

document.getElementById('qte-overlay').addEventListener('pointerdown', e => { e.stopPropagation(); resolveQTE(true); });

function spawnUfoDrones() {
  if (state.ufoDronesSpawned) return;
  state.ufoDronesSpawned = true; state.ufoPhase = 2;
  if (ufoShieldMesh) ufoShieldMesh.visible = true;
  showToast("🛸 ¡FASE 2! El OVNI activó su escudo e invocó 3 Drones. ¡Derríbalos primero!", "#4cc9f0");
  for (let i = 0; i < 3; i++) {
    const dg = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, metalness: 0.6, roughness: 0.25 }));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    eye.position.z = 0.85; dg.add(core, eye); scene.add(dg);
    ufoDrones.push({ mesh: dg, hp: 95, angle: (i * Math.PI * 2) / 3, fireTimer: 1.3 + i * 0.5 });
  }
}

function spawnEnemyProjectile(origin, speed = 18, color = 0xff4d8d, dmg = 14, size = 0.38, spreadAng = 0) {
  const dir = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
  if (spreadAng !== 0) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAng);
  const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 8), new THREE.MeshBasicMaterial({ color }));
  m.position.copy(origin); scene.add(m);
  enemyProjectiles.push({ mesh: m, vel: dir.multiplyScalar(speed), dmg: Math.round(dmg * DIFFICULTY.enemyDmgMult), life: 3.6 });
}

function fireWeapon() {
  if (cine.active || isDialogueOpen || state.inCar || pool.open) return;
  const w = state.curWeapon;
  const mult = getDmgMult();
  const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
  const origin = player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(fwd, 0.8);

  if (w === 0 || w === 1) {
    player.atkComboStep = (player.atkComboStep % 3) + 1;
    player.atkTimer = 0.24; player.atkResetTimer = 1.15;
    const comboBonus = player.atkComboStep === 3 ? 1.45 : (player.atkComboStep === 2 ? 1.15 : 1.0);
    const dmg = Math.round((w === 1 ? 42 : 22) * mult * comboBonus);
    const range = player.atkComboStep === 3 ? 3.9 : (w === 1 ? 3.6 : 2.9);
    audio.playHit(w === 1 || player.atkComboStep === 3);
    spawnParticles(origin, player.atkComboStep === 3 ? 14 : 6, player.atkComboStep === 3 ? 0xff4d8d : (w === 1 ? 0xffd166 : 0xffffff), 4, 2.5, 0.35, 0.16);

    if (bully && bully.active && player.pos.distanceTo(bully.pos) < range) { addCombo(); damageBully(dmg); }
    if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < range + 0.8) { addCombo(); damageHulk(dmg); }
    for (let mi = gammaMinions.length - 1; mi >= 0; mi--) {
      if (player.pos.distanceTo(gammaMinions[mi].pos) < range) { addCombo(); damageGammaMinion(mi, dmg); }
    }
    if (state.inHell) {
      hellImps.forEach((imp, idx) => { if (imp.alive && player.pos.distanceTo(imp.pos) < range) { addCombo(); damageHellImp(idx, dmg); } });
      if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < range + 0.6) { addCombo(); damageHellDemon(dmg); }
    }
  } else {
    player.atkTimer = 0.2; player.shootRecoil = 1.0;
    const speed = w === 2 ? 33 : (w === 3 ? 25 : 46);
    const col = w === 2 ? 0xf4a261 : (w === 3 ? 0xe63946 : 0x4cc9f0);
    const dmg = Math.round((w === 2 ? 26 : (w === 3 ? 46 : 66)) * mult);
    if (w === 4) audio.playBlaster(); else audio.playSlingshot();

    const dir = fwd.clone();
    if (state.ufoActive) {
      let aimTarget = ufoDrones.length > 0 ? ufoDrones[0].mesh.position : ufoBoss.position;
      dir.lerp(aimTarget.clone().sub(origin).normalize(), 0.78).normalize();
    } else if (hulkBoss && hulkBoss.active) {
      dir.lerp(hulkBoss.pos.clone().add(new THREE.Vector3(0, 2.0, 0)).sub(origin).normalize(), 0.55).normalize();
    }
    const proj = new THREE.Mesh(new THREE.SphereGeometry(w === 3 ? 0.28 : 0.18, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    proj.position.copy(origin); scene.add(proj);
    projectiles.push({ mesh: proj, vel: dir.multiplyScalar(speed), dmg, explosive: w === 3, life: 2.2 });
  }
}

// ---------- LOS 6 SÚPER PODERES (X, V, Z, Y, N, M) + PATINETA (K) ----------
function fireSuperLaser() {
  if (!state.superPower || cine.active || isDialogueOpen || state.inCar) return;
  audio.playLaserBeam(); shakeTimer = 0.25; player.shootRecoil = 1.2;
  const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
  const start = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 28, 10), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  beam.rotation.x = Math.PI / 2;
  const holder = new THREE.Group(); holder.position.copy(start); holder.rotation.y = player.rotY;
  beam.position.z = 14; holder.add(beam); scene.add(holder);
  setTimeout(() => scene.remove(holder), 220);

  const dmg = Math.round(85 * getDmgMult());
  spawnParticles(start.clone().addScaledVector(fwd, 6), 22, 0xffd166, 6, 5, 0.6, 0.22);
  if (bully && bully.active && player.pos.distanceTo(bully.pos) < 26) { addCombo(); damageBully(dmg); }
  if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < 26) { addCombo(); damageHulk(dmg); }
  if (state.ufoActive) {
    if (ufoDrones.length > 0) damageDrone(0, dmg);
    else { addCombo(); damageUfo(dmg); }
  }
  if (state.inHell) {
    hellImps.forEach((imp, idx) => { if (imp.alive && player.pos.distanceTo(imp.pos) < 24) { addCombo(); damageHellImp(idx, dmg); } });
    if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 26) { addCombo(); damageHellDemon(dmg); }
  }
}

function fireInfernalNova() {
  if (!state.hellAura || cine.active || isDialogueOpen || state.inCar) {
    showToast("🔒 Necesitas el Aura Infernal (completa la misión del Infierno) para usar Onda V.", "#ff5400");
    return;
  }
  audio.playShockwave(); shakeTimer = 0.3; player.celebrateTimer = 0.4;
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 32, 0xff5400, 9, 4, 0.65, 0.24);
  const dmg = Math.round(92 * getDmgMult());
  if (bully && bully.active && player.pos.distanceTo(bully.pos) < 11) { addCombo(); damageBully(dmg); }
  if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < 12) { addCombo(); damageHulk(dmg); }
  for (let mi = gammaMinions.length - 1; mi >= 0; mi--) { if (player.pos.distanceTo(gammaMinions[mi].pos) < 12) damageGammaMinion(mi, dmg); }
  if (state.inHell) {
    hellImps.forEach((imp, idx) => { if (imp.alive && player.pos.distanceTo(imp.pos) < 11) { addCombo(); damageHellImp(idx, dmg); } });
    if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 12) { addCombo(); damageHellDemon(dmg); }
  }
  if (state.ufoActive && ufoDrones.length > 0) damageDrone(0, dmg);
  showToast("🔥 ¡ONDA EXPANSIVA INFERNAL!", "#ff5400");
}

function triggerChronoFreeze() {
  if (!state.chronoUnlocked || cine.active || isDialogueOpen) {
    showToast("🔒 Compra el Poder Crono-Z con El Alquimista del Patio (detrás edificio amarillo).", "#4cc9f0");
    return;
  }
  if (state.chronoTimer > 0) return;
  state.chronoTimer = 6.0; audio.playChrono();
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 24, 0x4cc9f0, 7, 4, 0.7, 0.2);
  showToast("⏳ ¡CRONO-CONGELACIÓN ACTIVADA (6s)!", "#4cc9f0");
}

function fireGammaSmash() {
  if (!state.gammaPower || cine.active || isDialogueOpen || state.inCar) {
    showToast("🔒 Derrota y cura a Hulk Rudolf (Lab 102) para desbloquear el Salto Sísmico Gamma (Y).", "#70e000");
    return;
  }
  if (state.gammaCD > 0) { showToast(`☢️ Salto Gamma recargando (${state.gammaCD.toFixed(1)}s)...`, "#70e000"); return; }
  state.gammaCD = 9.0;
  player.velY = 10.5; player.onGround = false; player.invuln = 0.8;
  audio.playJump(true);
  setTimeout(() => {
    shakeTimer = 0.45; audio.playShockwave();
    if (typeof spawnCineRing === 'function') spawnCineRing(player.pos.x, player.pos.y + 0.35, player.pos.z, 0x70e000, 14, 22);
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 34, 0x70e000, 10, 5, 0.7, 0.24);
    const dmg = Math.round(125 * getDmgMult());
    if (bully && bully.active && player.pos.distanceTo(bully.pos) < 13) { addCombo(); damageBully(dmg); }
    if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < 13) { addCombo(); damageHulk(dmg); }
    for (let mi = gammaMinions.length - 1; mi >= 0; mi--) { if (player.pos.distanceTo(gammaMinions[mi].pos) < 14) damageGammaMinion(mi, dmg); }
    if (state.inHell) {
      hellImps.forEach((imp, idx) => { if (imp.alive && player.pos.distanceTo(imp.pos) < 13) damageHellImp(idx, dmg); });
      if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 14) damageHellDemon(dmg);
    }
    showToast("☢️ ¡SALTO SÍSMICO GAMMA!", "#70e000");
  }, 340);
}

function activateElectroShield() {
  if (!state.shieldPower || cine.active || isDialogueOpen) {
    showToast("🔒 Habla con Izak junto a Biblioteca para desbloquear el Escudo Electromagnético (N).", "#4cc9f0");
    return;
  }
  if (state.shieldCD > 0) { showToast(`🛡️ Escudo recargando (${state.shieldCD.toFixed(1)}s)...`, "#4cc9f0"); return; }
  state.shieldCD = 15.0; state.shieldAuraTimer = 7.0;
  state.shield = Math.min(100, state.shield + 50);
  audio.playPortal(); updateHUD();
  showToast("🛡️ ¡ESCUDO ELECTROMAGNÉTICO ACTIVO (7s)! Absorbe daño y rebota proyectiles.", "#4cc9f0");
}

function fireChainLightning() {
  if (!state.chainPower || cine.active || isDialogueOpen || state.inCar) {
    showToast("🔒 Completa la trama de Alonso (F2) con Lala Sánchez y Las Chavas de 4to para Relámpago (M).", "#ffd166");
    return;
  }
  if (state.chainCD > 0) { showToast(`⚡ Relámpago recargando (${state.chainCD.toFixed(1)}s)...`, "#ffd166"); return; }
  state.chainCD = 8.0; audio.playBlaster(); shakeTimer = 0.25;
  const dmg = Math.round(98 * getDmgMult());
  const targets = [];
  if (bully && bully.active && player.pos.distanceTo(bully.pos) < 24) targets.push({ pos: bully.pos, hit: () => damageBully(dmg) });
  if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < 24) targets.push({ pos: hulkBoss.pos, hit: () => damageHulk(dmg) });
  gammaMinions.forEach((m, i) => { if (player.pos.distanceTo(m.pos) < 24) targets.push({ pos: m.pos, hit: () => damageGammaMinion(i, dmg) }); });
  ufoDrones.forEach((d, i) => targets.push({ pos: d.mesh.position, hit: () => damageDrone(i, dmg) }));
  if (state.ufoActive && ufoDrones.length === 0) targets.push({ pos: ufoBoss.position, hit: () => damageUfo(dmg) });
  if (state.inHell) {
    hellImps.forEach((imp, i) => { if (imp.alive && player.pos.distanceTo(imp.pos) < 24) targets.push({ pos: imp.pos, hit: () => damageHellImp(i, dmg) }); });
    if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 24) targets.push({ pos: hellDemon.pos, hit: () => damageHellDemon(dmg) });
  }

  let prev = player.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
  targets.slice(0, 4).forEach(t => {
    const dest = t.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([prev, dest]), new THREE.LineBasicMaterial({ color: 0xffd166 }));
    scene.add(line); setTimeout(() => scene.remove(line), 240);
    spawnParticles(dest, 14, 0x4cc9f0, 5, 4, 0.45, 0.18);
    addCombo(); t.hit(); prev = dest;
  });
  showToast(targets.length ? `⚡ ¡RELÁMPAGO EN CADENA (${Math.min(4, targets.length)} objetivos)!` : "⚡ ¡Chispazo descargado! Acércate a un enemigo.", "#ffd166");
}

function toggleSkateboard() {
  if (!state.skateboardOwned) { showToast("🔒 Compra la Patineta Urbana ($150) en la Tienda (B).", "#ff9f1c"); return; }
  if (state.inCar) return;
  state.skateboardOn = !state.skateboardOn;
  if (skateboardMesh) skateboardMesh.visible = state.skateboardOn;
  audio.playClick();
  showToast(state.skateboardOn ? "🛹 ¡Patineta activada! (Velocidad x1.62)" : "👟 Bajaste de la patineta.", "#ff9f1c");
}

// ==================== JEFE 1: FER (EL BULLY DE 6TO — MODO DIFÍCIL 520 HP) ====================
function startBullyFight() {
  if (state.inCar) exitCar();
  player.pos.set(-42, 0, 34); player.rotY = Math.PI;
  bully.pos.set(-42, 0, 20); bully.mesh.root.position.copy(bully.pos);
  bully.hp = bully.maxHp = 520; bully.enraged = false; bully.mesh.bodyWrap.scale.setScalar(1.22);
  startCinematic('boss', 5.0, '🥊 JEFE: FER (EL BULLY DE 6TO)', () => {
    bully.active = true; bully.timer = 1.1; qte.cooldown = 3.2;
    document.getElementById('boss-hud').classList.add('active');
    document.getElementById('boss-title').textContent = '🥊 JEFE: FER (MODO DIFÍCIL)';
    updateBossBar(bully.hp, bully.maxHp);
    audio.setMode('boss');
    showToast("🥊 ¡Fer es rápido y pega duro! Usa Escudo (N), Dash (Shift) y QTE (Q).", "#d62828");
  }, 'ACTO II • DUELO EN LAS CANCHAS');
}

function updateBossBar(hp, max) {
  document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (hp / max) * 100)}%`;
  document.getElementById('boss-hp-txt').textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`;
}

function damageBully(dmg) {
  if (!bully || !bully.active) return;
  bully.hp -= dmg;
  spawnFloatingNum(bully.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `-${dmg}`, '#ff4d8d');
  updateBossBar(bully.hp, bully.maxHp);
  if (bully.hp <= bully.maxHp * 0.5 && !bully.enraged) {
    bully.enraged = true; bully.mesh.bodyWrap.scale.setScalar(1.36); audio.playShockwave();
    spawnParticles(bully.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 24, 0xff5400, 6, 5, 0.65, 0.22);
    showToast("💢 ¡FER ENTRA EN FURIA GUINDA! Salta sus ondas sísmicas y esquiva sus balones.", "#ff4d8d");
  }
  if (bully.hp <= 0) {
    bully.active = false; bully.enraged = false; resolveQTE(false);
    document.getElementById('boss-hud').classList.remove('active');
    state.bullyDefeated = true; state.labKey = true;
    state.money += 360; state.rep += 35; audio.setMode('chill'); gainXP(150); updateHUD();
    playFerVictoryCinematic(); checkCapoEnding();
  }
}

// ==================== JEFE 2: HULK RUDOLF (MODO DIFÍCIL — 740 HP, 3 FASES DINÁMICAS) ====================
function startHulkFight() {
  if (state.inCar) exitCar();
  if (!hulkBoss) return;
  player.pos.set(-56, 0, -28); player.rotY = Math.PI;
  hulkBoss.pos.set(-56, 0, -42); hulkBoss.mesh.root.position.copy(hulkBoss.pos);
  hulkBoss.hp = hulkBoss.maxHp = 740;
  hulkBoss.phase = 1; hulkBoss.enraged = false; hulkBoss.slamState = 'idle'; hulkBoss.slamTimer = 0; hulkBoss.velY = 0;
  gammaMinions.forEach(m => scene.remove(m.mesh)); gammaMinions = [];

  playHulkAccidentCinematic(() => {
    hulkBoss.active = true; hulkBoss.timer = 1.2; qte.cooldown = 3.4;
    document.getElementById('boss-hud').classList.add('active');
    document.getElementById('boss-title').textContent = '☢️ JEFE: HULK RUDOLF (FASE 1/3)';
    updateBossBar(hulkBoss.hp, hulkBoss.maxHp);
    audio.setMode('boss');
    showToast("☢️ ¡Hulk Rudolf está descontrolado! Esquiva sus saltos aplastantes y rocas gamma.", "#70e000");
  });
}

function spawnGammaMinions() {
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), new THREE.MeshBasicMaterial({ color: 0x70e000 }));
    const pos = new THREE.Vector3(-48 + (i === 0 ? -3 : 3), 0.7, -40);
    g.position.copy(pos); scene.add(g);
    gammaMinions.push({ mesh: g, pos, hp: 90, atkCD: 1.2 });
  }
  showToast("☢️ ¡FASE 3! Hulk Rudolf liberó 2 Slimes Gamma del barril radiactivo.", "#70e000");
}

function damageGammaMinion(idx, dmg) {
  const m = gammaMinions[idx]; if (!m) return;
  m.hp -= dmg;
  spawnFloatingNum(m.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), `-${dmg}`, '#70e000');
  if (m.hp <= 0) {
    audio.playExplosion(); spawnParticles(m.pos.clone(), 16, 0x70e000, 5, 4, 0.55, 0.2);
    scene.remove(m.mesh); gammaMinions.splice(idx, 1);
    state.hp = Math.min(state.maxHp, state.hp + 15); updateHUD();
  }
}

function damageHulk(dmg) {
  if (!hulkBoss || !hulkBoss.active) return;
  hulkBoss.hp -= dmg;
  spawnFloatingNum(hulkBoss.pos.clone().add(new THREE.Vector3(0, 3.0, 0)), `-${dmg}`, '#70e000');
  updateBossBar(hulkBoss.hp, hulkBoss.maxHp);

  if (hulkBoss.hp <= hulkBoss.maxHp * 0.66 && hulkBoss.phase === 1) {
    hulkBoss.phase = 2;
    document.getElementById('boss-title').textContent = '☢️ JEFE: HULK RUDOLF (FASE 2 — FURIA GAMMA)';
    audio.playShockwave();
    if (audio.playGammaRoar) audio.playGammaRoar();
    showToast("💢 ¡FASE 2! ¡Hulk Rudolf ahora hace Saltos Aplastantes! Sal del círculo rosa en el suelo.", "#70e000");
  }
  if (hulkBoss.hp <= hulkBoss.maxHp * 0.33 && hulkBoss.phase === 2) {
    hulkBoss.phase = 3; hulkBoss.enraged = true;
    document.getElementById('boss-title').textContent = '☢️ JEFE: HULK RUDOLF (FASE 3 — SOBRECARGA)';
    spawnGammaMinions();
  }

  if (hulkBoss.hp <= 0) {
    hulkBoss.active = false; hulkBoss.enraged = false; resolveQTE(false);
    if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
    gammaMinions.forEach(m => scene.remove(m.mesh)); gammaMinions = [];
    document.getElementById('boss-hud').classList.remove('active');
    state.hulkDefeated = true; state.rudolfInfected = false; state.gammaPower = true; state.carQuestUnlocked = true;
    state.money += 550; state.rep += 60; gainXP(220);

    playHulkCuredCinematic(() => {
      hulkBoss.mesh.root.visible = false;
      spawnSquad(state.charId);
      audio.setMode('chill'); updateHUD();
      showToast("💚☢️ ¡Rudolf curado y de vuelta (F4)! Ganaste Salto Sísmico Gamma (Tecla Y). Ve con Izak para la fuga en auto.", "#06d6a0");
    });
  }
}

function damageDrone(idx, dmg) {
  const d = ufoDrones[idx]; if (!d) return;
  d.hp -= dmg; addCombo();
  spawnFloatingNum(d.mesh.position.clone(), `-${dmg}`, '#4cc9f0');
  if (d.hp <= 0) {
    audio.playExplosion(); spawnParticles(d.mesh.position.clone(), 16, 0x4cc9f0, 6, 5, 0.6, 0.22);
    scene.remove(d.mesh); ufoDrones.splice(idx, 1); gainXP(40);
    if (ufoDrones.length === 0) {
      if (ufoShieldMesh) ufoShieldMesh.visible = false;
      showToast("💥 ¡Todos los drones destruidos! ¡El escudo del OVNI cayó, remátalo!", "#06d6a0");
    }
  }
}

function damageUfo(dmg) {
  if (!state.ufoActive) return;
  let actual = dmg;
  if (ufoDrones.length > 0) {
    actual = Math.max(5, Math.round(dmg * 0.2));
    showToast("🛡️ ¡Escudo activo! Derriba los drones primero.", "#4cc9f0");
  }
  state.ufoHp -= actual;
  spawnFloatingNum(ufoBoss.position.clone(), `-${actual}`, '#4cc9f0');
  updateBossBar(state.ufoHp, state.ufoMaxHp);
  if (state.ufoHp <= state.ufoMaxHp * 0.5 && state.ufoPhase === 1) spawnUfoDrones();
  if (state.ufoHp <= 0) {
    state.ufoActive = false; ufoBoss.visible = false; resolveQTE(false);
    ufoDrones.forEach(d => scene.remove(d.mesh)); ufoDrones = [];
    if (ufoShieldMesh) ufoShieldMesh.visible = false;
    document.getElementById('boss-hud').classList.remove('active');
    gainXP(200); unlockWeapon(4, 'Blaster Alienígena');
    showEnding(2);
  }
}

function damagePlayer(dmg) {
  if (player.invuln > 0) return;
  if (state.shieldAuraTimer > 0) {
    dmg = Math.round(dmg * 0.35);
    spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), "🛡️ BLOQUEADO", "#4cc9f0");
  }
  player.invuln = 0.65; player.hurtTimer = 0.28; shakeTimer = 0.24; audio.playHit(true);
  if (state.shield > 0) { const abs = Math.min(state.shield, dmg); state.shield -= abs; dmg -= abs; }
  state.hp = Math.max(0, state.hp - dmg);
  spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), `-${dmg}`, '#ef476f');
  updateHUD();
  if (state.hp <= 0) {
    state.hp = state.maxHp;
    if (bully && bully.active) { bully.active = false; document.getElementById('boss-hud').classList.remove('active'); audio.setMode('chill'); }
    if (hulkBoss && hulkBoss.active) {
      hulkBoss.active = false;
      if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
      gammaMinions.forEach(m => scene.remove(m.mesh)); gammaMinions = [];
      document.getElementById('boss-hud').classList.remove('active'); audio.setMode('chill');
    }
    if (benavidesChase.active) {
      benavidesChase.active = false;
      if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'none';
      audio.setMode('chill');
    }
    if (state.inHell) {
      player.pos.set(240, 0.5, 22);
      showToast("🔥 Don Satán te revivió en la entrada del Inframundo.", "#ff5400");
    } else {
      player.pos.set(0, 0, 86);
      showToast("🏥 Te llevaron a la enfermería. Compra escudo/armas y vuelve más fuerte.", "#ef476f");
    }
    updateHUD();
  }
}

function checkCapoEnding() {
  if (!state.capoShown && state.money >= 1500 && state.cargoSoldTotal >= 6 && state.bullyDefeated && state.poolWins >= 1) {
    triggerCapoEnding();
  }
}

// ==================== 19. CONTROLES, MOVILIDAD PULIDA E INTERACCIONES ====================
let camYaw = 0, camPitch = 0.26, camDist = 7.4, dragCam = false, lMX = 0, lMY = 0, camTouchId = null;
let jumpBuffer = 0;

canvas.addEventListener('mousedown', e => {
  if (!state.started || isDialogueOpen || pool.open) return;
  if (e.button === 0) fireWeapon();
  else { dragCam = true; lMX = e.clientX; lMY = e.clientY; }
});
window.addEventListener('mousemove', e => {
  if (dragCam) {
    camYaw -= (e.clientX - lMX) * 0.006;
    camPitch = Math.max(-0.2, Math.min(1.15, camPitch + (e.clientY - lMY) * 0.005));
    lMX = e.clientX; lMY = e.clientY;
  }
});
window.addEventListener('mouseup', () => dragCam = false);
window.addEventListener('wheel', e => {
  if (pool.open) return;
  if (e.shiftKey) camDist = Math.max(3.8, Math.min(16, camDist + e.deltaY * 0.005));
  else {
    const next = (state.curWeapon + (e.deltaY > 0 ? 1 : 4)) % 5;
    if (state.weapons[next]) equipWeapon(next);
  }
});

canvas.addEventListener('touchstart', e => {
  for (const t of e.changedTouches) if (t.clientX > window.innerWidth * 0.35 && camTouchId === null) { camTouchId = t.identifier; lMX = t.clientX; lMY = t.clientY; }
});
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === camTouchId) {
    camYaw -= (t.clientX - lMX) * 0.0075; camPitch = Math.max(-0.2, Math.min(1.15, camPitch + (t.clientY - lMY) * 0.006));
    lMX = t.clientX; lMY = t.clientY;
  }
});
canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === camTouchId) camTouchId = null; });

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (!state.started || pool.open) return;
  if (isDialogueOpen) {
    if (e.code === 'Digit1') selectChoice(0, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit2') selectChoice(1, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit3') selectChoice(2, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit4') selectChoice(3, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'KeyE') {
      if (typeof isTypingDialogue !== 'undefined' && isTypingDialogue) finishTypingDialogue();
      else closeDialogue();
    }
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); if (cine.active) endCinematic(); else { jumpBuffer = 0.14; triggerJump(); } }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (!state.inCar) triggerDash(); }
  if (e.code === 'KeyF') fireWeapon();
  if (e.code === 'KeyQ') resolveQTE(true);
  if (e.code === 'KeyX') fireSuperLaser();
  if (e.code === 'KeyV') fireInfernalNova();
  if (e.code === 'KeyZ') triggerChronoFreeze();
  if (e.code === 'KeyY') fireGammaSmash();
  if (e.code === 'KeyN') activateElectroShield();
  if (e.code === 'KeyM') fireChainLightning();
  if (e.code === 'KeyK') toggleSkateboard();
  if (e.code === 'KeyE') triggerInteract();
  if (e.code === 'KeyG') triggerEmote();
  if (e.code === 'KeyR') unstuckPlayer();
  if (e.code === 'KeyB') { const sm = document.getElementById('shop-modal'); if (sm.classList.contains('open')) sm.classList.remove('open'); else openShop(); }
  if (e.code === 'KeyJ') { const jm = document.getElementById('journal-modal'); if (jm.classList.contains('open')) jm.classList.remove('open'); else openJournal(); }
  if (e.code === 'KeyT') setWeather(weatherMode + 1);
  if (e.code === 'KeyC') toggleCamMode();
  if (e.code === 'KeyP') togglePhotoMode();
  if (e.code === 'KeyH') document.getElementById('help-modal').classList.toggle('open');
  if (e.code === 'Digit1') equipWeapon(0);
  if (e.code === 'Digit2') equipWeapon(1);
  if (e.code === 'Digit3') equipWeapon(2);
  if (e.code === 'Digit4') equipWeapon(3);
  if (e.code === 'Digit5') equipWeapon(4);
  if (e.code === 'F1') { e.preventDefault(); spawnSquad(0); }
  if (e.code === 'F2') { e.preventDefault(); spawnSquad(1); }
  if (e.code === 'F3') { e.preventDefault(); spawnSquad(2); }
  if (e.code === 'F4') { e.preventDefault(); spawnSquad(3); }
});
window.addEventListener('keyup', e => keys[e.code] = false);

// Joystick
const joyZone = document.getElementById('joystick-zone'), joyKnob = document.getElementById('joystick-knob');
let joyVec = { x: 0, y: 0 }, joyId = null;
function moveJoy(cx, cy) {
  const r = joyZone.getBoundingClientRect(), maxR = r.width * 0.38;
  let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy); if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyKnob.style.transform = `translate(${dx}px,${dy}px)`; joyVec.x = dx / maxR; joyVec.y = dy / maxR;
}
joyZone.addEventListener('touchstart', e => { e.stopPropagation(); audio.init(); joyId = e.changedTouches[0].identifier; moveJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY); });
joyZone.addEventListener('touchmove', e => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === joyId) moveJoy(t.clientX, t.clientY); });
joyZone.addEventListener('touchend', e => { e.stopPropagation(); joyId = null; joyVec = { x: 0, y: 0 }; joyKnob.style.transform = 'translate(0,0)'; });

function triggerJump() {
  if (state.inCar) return;
  const maxJ = state.superPower ? 3 : 2;
  const jumpForce = state.skateboardOn ? 10.2 : 8.9;
  if (player.onGround || player.coyote > 0) {
    player.velY = jumpForce; player.onGround = false; player.coyote = 0; player.jumpsUsed = 1;
    player.squashY = 1.24; jumpBuffer = 0; audio.playJump(false);
  } else if (player.jumpsUsed < maxJ) {
    player.velY = 8.6; player.jumpsUsed++; player.squashY = 1.2; player.flipAngle = Math.PI * 2;
    jumpBuffer = 0; audio.playJump(true);
    spawnParticles(player.pos, 8, state.superPower ? 0xffd166 : 0x4cc9f0, 4, 2.5, 0.4, 0.16);
  }
}

function triggerDash() {
  if (cine.active || isDialogueOpen || player.dashEnergy < 28 || player.dashTimer > 0) return;
  player.dashEnergy = Math.max(0, player.dashEnergy - 30);
  player.dashTimer = 0.22; player.invuln = 0.32; audio.playDash();
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 10, 0x4cc9f0, 4, 2, 0.4, 0.16);
}

function triggerEmote() {
  if (cine.active || isDialogueOpen || state.inCar) return;
  player.emoteTimer = 1.5; player.celebrateTimer = 0.85; audio.playMoney();
  const rud = squadAI.find(a => a.profile.id === 3);
  if (rud && player.pos.distanceTo(rud.pos) < 4.5) {
    sayBubble(rud, "¡Ufff bro qué abrazo tan pegado! 👀", 3.5);
    openDialogue("Rudolf", "Momento Raro", rud.profile, "¡Ufff compa qué pasotes prohibidos! *te abraza súper pegado* jaja no homo ¿o sí? 👀", [{ label: "Ya párale Rudolf jajaja", close: true }]);
  } else showToast(`👋 ${SQUAD[state.charId].name}: "¡Puro CBTIS 011!"`, "#7b1e32");
}

function unstuckPlayer() {
  if (state.inCar) {
    playerCar.pos.set(0, 0, 108); playerCar.speed = 0;
    showToast("🧭 Auto restablecido en Calle Alfredo Eguiarte.", "#4cc9f0");
    return;
  }
  if (state.inHell) player.pos.set(240, 0.5, 22);
  else player.pos.set(2, 0, 14);
  player.velX = 0; player.velZ = 0; player.velY = 0;
  showToast("🧭 Posición restablecida en zona segura.", "#4cc9f0");
}

let nearest = null, toastT = null;
function showToast(msg, bg = '#2b9348') {
  const el = document.getElementById('toast');
  el.textContent = msg; el.style.background = bg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3400);
}

function toggleCamMode() {
  state.firstPerson = !state.firstPerson;
  document.getElementById('btn-cam').textContent = state.firstPerson ? '🎥 1ra' : '🎥 3ra';
  if (player.mesh && !state.inCar) player.mesh.root.visible = !state.firstPerson;
  showToast(state.firstPerson ? '🎥 Cámara en 1ra Persona' : '🎥 Cámara en 3ra Persona', '#3a86ff');
}

function togglePhotoMode() {
  state.photoMode = !state.photoMode;
  document.body.classList.toggle('photo-mode', state.photoMode);
}

function launchBasketball(hoopBase) {
  if (activeBall) { scene.remove(activeBall.mesh); activeBall = null; }
  const start = player.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
  const targetZ = player.pos.z < hoopBase.z ? hoopBase.z - 11.46 : hoopBase.z + 11.46;
  const target = new THREE.Vector3(hoopBase.x, 3.15, targetZ);
  const scored = Math.random() < 0.58;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshLambertMaterial({ color: 0xff6b2b }));
  mesh.position.copy(start); mesh.castShadow = true; scene.add(mesh);
  activeBall = { mesh, start, target, t: 0, dur: 0.78, scored, resolved: false };
}

function triggerInteract() {
  if (cine.active || isDialogueOpen || pool.open) return;
  audio.init();
  if (state.inCar) { exitCar(); return; }
  if (!nearest) return;

  if (nearest.type === 'npc') {
    const n = nearest.ref, d = n.getDialogue();
    openDialogue(n.name, n.role, n.profile, d.text, d.choices);
  } else if (nearest.type === 'car') {
    openDialogue("Auto Deportivo del 011", "Calle Alfredo Eguiarte • Motor V8", { bgTop: '#450b18', bgBot: '#13111c', skinColor: '#ffd166' },
      state.carChaseDone
        ? "El auto deportivo está listo y con el tanque lleno. ¿Quieres dar un paseo libre por Hermosillo o repetir la Persecución?"
        : "¡El carro deportivo tuneado está encendido! Puedes manejar libremente por Alfredo Eguiarte y Plaza Dila o arrancar la Misión de Persecución contra Moto Moto.",
      [
        { label: "🚨 ¡Iniciar Misión de Persecución Policial! (6 Puntos)", action: () => startCarChaseMission() },
        { label: "🏎️ Subirme a conducir libremente", action: () => enterCar() },
        { label: "Ahora no", close: true }
      ]
    );
  } else if (nearest.type === 'lala_ring') {
    state.alonsoRingFound = true; state.alonsoStage = 2;
    if (lalaRingItem) lalaRingItem.mesh.visible = false;
    audio.playFanfare(); gainXP(50); updateHUD();
    showToast("💡 ¡Encontraste el Aro de Luz de Lala Sánchez! Regrésaselo en el Jardín Redes Sociales.", "#ffd166");
  } else if (nearest.type === 'antenna') {
    if (!state.antennaDecoded) {
      state.antennaDecoded = true; state.money += 220; state.rep += 30; gainXP(120);
      skyUniforms.aurora.value = 0.85; audio.playFanfare(); updateHUD();
      unlockEgg('antenna', 'Señal Parabólica Decodificada', '¡Hackeaste la frecuencia espacial sobre Dirección! +$220 y +30 Rep.');
    } else showToast("📡 La Antena Parabólica ya está transmitiendo hacia el Gran Domo.", "#4cc9f0");
  } else if (nearest.type === 'buyer') {
    if (state.cargo > 0) {
      state.cargo--; state.cargoSoldTotal++;
      const alonsoMult = state.charId === 1 ? (state.alonsoGalantBuff ? 1.45 : 1.3) : 1.0;
      const gain = Math.round(145 * alonsoMult);
      state.money += gain; state.rep += 8; audio.playMoney(); gainXP(35);
      spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 12, 0xffd166, 4, 4, 0.6, 0.16);
      showToast(`💵 ¡Mercancía vendida! +$${gain} (Total vendidas: ${state.cargoSoldTotal})`, "#2b9348");
      updateHUD(); checkCapoEnding();
    } else showToast("📦 No traes mercancía. Ve con El Contacto al Norte.", "#ef476f");
  } else if (nearest.type === 'hell_enter') {
    enterHell();
  } else if (nearest.type === 'hell_exit') {
    exitHell();
  } else if (nearest.type === 'hell_soul') {
    const s = nearest.ref; s.collected = true; s.mesh.visible = false;
    state.hellSoulsFound++; gainXP(45); audio.playFanfare();
    spawnParticles(s.pos.clone().add(new THREE.Vector3(0, 1, 0)), 18, 0x06d6a0, 5, 4, 0.6, 0.2);
    showToast(`📜 ¡Boleta Perdida recuperada (${state.hellSoulsFound}/3)!`, "#06d6a0");
    updateHUD(); checkHellCompletion();
  } else if (nearest.type === 'volley') {
    spikeVolleyball();
  } else if (nearest.type === 'plaza_pizza') {
    if (state.pizzaBoxCarried) {
      showToast("🍕 Ya llevas una caja Hot-N-Ready. ¡Entrégala bajo el Gran Domo!", "#ffd166");
    } else if (state.money >= 70) {
      state.money -= 70; state.hp = state.maxHp; state.pizzaBoxCarried = true;
      audio.playMoney(); updateHUD();
      showToast("🍕 ¡Compraste Hot-N-Ready en Plaza Dila! Vida 100% — Llévala al Gran Domo.", "#ff6b2b");
    } else showToast("❌ Te faltan $70 para la Pizza Hot-N-Ready.", "#ef476f");
  } else if (nearest.type === 'plaza_mandadito') {
    if (state.money >= 65) {
      state.money -= 65; player.energyDrinkTimer = 35; state.shield = Math.min(100, state.shield + 50);
      audio.playMoney(); updateHUD();
      showToast("⚡ ¡Combo El Mandadito! +50 Escudo y Turbo 35s.", "#4cc9f0");
    } else showToast("❌ Te faltan $65 para el combo de El Mandadito.", "#ef476f");
  } else if (nearest.type === 'deliver_pizza') {
    state.pizzaBoxCarried = false; state.frankQuestDone = true;
    state.money += 250; state.rep += 35; gainXP(100); audio.playFanfare(); updateHUD();
    spawnParticles(new THREE.Vector3(2, 2.2, 14), 24, 0xffd166, 6, 5, 0.75, 0.22);
    showToast("🎉 ¡Convivio de Pizza y PS5 bajo el Domo! +$250 y +35 Reputación", "#06d6a0");
  } else if (nearest.type === 'backpack_arch') {
    openDialogue("Operación Mochila", "Filtro Preventivo del CBTIS 011", pProfObj(),
      "El Prefecto Moto Moto ha instalado el arco detector en el pasillo guinda. ¿Cómo quieres participar?",
      [
        { label: "🎒 Ayudar a revisar mochilas en fila (+$160)", action: () => startBackpackOp('inspect') },
        { label: "🕶️ Cruzar en sigilo con mercancía (+$200)", action: () => startBackpackOp('sneak') },
        { label: "Ahora no", close: true }
      ]
    );
  } else if (nearest.type === 'suspect_bag') {
    const sb = nearest.ref; sb.checked = true; sb.mesh.root.visible = false; state.backpackInspected++; audio.playClick();
    showToast(sb.hasContraband ? `🚨 ¡Contrabando detectado! (${state.backpackInspected}/4)` : `✅ Mochila limpia (${state.backpackInspected}/4)`, sb.hasContraband ? "#ffd166" : "#06d6a0");
    if (state.backpackInspected >= 4) {
      state.backpackOpActive = false; document.getElementById('backpack-op-hud').classList.remove('active');
      state.money += 160; state.rep += 20; gainXP(75); updateHUD(); audio.playFanfare();
      showToast("🏆 ¡Operación Mochila completada! +$160 y +20 Reputación", "#06d6a0");
    }
  } else if (nearest.type === 'core') {
    state.superPower = true;
    unlockEgg('core', 'Núcleo Cósmico del Papi God', '¡Vuelo (mantén Espacio) y Rayo Láser (tecla X) desbloqueados!');
    updateHUD();
  } else if (nearest.type === 'throne') {
    unlockEgg('throne', 'Sillón Reclinable Místico', '¡Descanso legendario! +$200 y Vida al 100%.');
    state.money += 200; state.hp = state.maxHp; updateHUD();
  } else if (nearest.type === 'rooster') {
    state.roosterClicks++; audio.playRooster();
    if (state.roosterClicks >= 3) {
      unlockEgg('rooster', 'El Gallito Supremo', '¡KIKIRIKÍ! Lluvia de pizzas desde el cielo (+100 HP y +$250).');
      state.hp = state.maxHp; state.money += 250; updateHUD();
      for (let i = 0; i < 8; i++) spawnParticles(new THREE.Vector3(6 + (Math.random() - 0.5) * 10, 12, -24 + (Math.random() - 0.5) * 10), 6, 0xff6b2b, 3, -5, 1.2, 0.35);
    } else showToast(`🐓 Gallito Supremo (${state.roosterClicks}/3): ¡Kikirikí!`, "#f77f00");
  } else if (nearest.type === 'portal') {
    player.pos.set(2, 0, 14); audio.playBlaster();
    if (unlockEgg('portal', 'Portal Dimensional del Mural', '¡Teletransporte al Gran Domo + $200!')) { state.money += 200; updateHUD(); }
  } else if (nearest.type === 'kaiju') {
    kaijuAxolotl.visible = true; audio.playFanfare();
    unlockEgg('kaiju', 'Ajolote Kaiju Gigante', '¡Una botarga colosal apareció bailando en las canchas!');
  } else if (nearest.type === 'victim') {
    nearest.ref.following = true;
    showToast("🆘 ¡Atrapado rescatado! Llévalo rápido bajo el Gran Domo.", "#06d6a0");
  } else if (nearest.type === 'prank') {
    const pr = nearest.ref;
    const info = PRANK_REWARDS[pr.id] || { money: 40, rep: 6, msg: "🎭 ¡Travesura completada!" };
    pr.done = true; pr.mesh.visible = false;
    state.money += info.money; state.rep += info.rep; state.pranksDone++;
    audio.playPrank(); gainXP(40);
    spawnParticles(pr.pos.clone().add(new THREE.Vector3(0, 1, 0)), 16, 0xff4d8d, 4, 4, 0.6, 0.2);
    showToast(info.msg, "#2b9348"); updateHUD();
    if (info.risky && prefecto) prefecto.susp = Math.min(100, prefecto.susp + 38);
    if (state.pranksDone >= state.pranksTotal) {
      startCinematic('travesura_master', 5.5, '🎭 LOS TRAVIESOS LEGENDARIOS', () => {
        unlockEgg('prankmaster', 'Maestro de Travesuras', '¡Completaste las 5 travesuras! +$300 y +35 Reputación.');
        state.money += 300; state.rep += 35; updateHUD();
      }, 'CLUB LOS TRAVIESOS');
    }
  } else if (nearest.type === 'hoop') {
    if (hoopCooldown > 0) { showToast("🏀 Espera un segundo antes del siguiente tiro.", "#f77f00"); return; }
    hoopCooldown = 1.6; audio.playJump(false); launchBasketball(nearest.ref);
  } else if (nearest.type === 'firulais') {
    if (firulais.petCooldown <= 0) {
      firulais.petCooldown = 5.0; firulais.following = true;
      state.rep += 5; gainXP(20); audio.playBark();
      spawnParticles(firulais.pos.clone().add(new THREE.Vector3(0, 1, 0)), 10, 0xff4d8d, 3, 3, 0.6, 0.14);
      showToast("🐶 Firulais: '¡Guau guau!' (+5 Reputación y ahora te sigue)", "#f4a261");
      updateHUD();
    } else { audio.playBark(); showToast("🐶 Firulais mueve la colita feliz.", "#f4a261"); }
  }
}

function pProfObj() {
  return { name: "Prefecto Moto Moto", poloColor: "#1d3557", shirtText: "MOTO MOTO" };
}

// ==================== 20. MINIMAP RADAR ACTUALIZADO (CON PLAZA DILA, BILLAR, HULK Y AUTO) ====================
const mCanvas = document.getElementById('minimap-canvas'), mCtx = mCanvas.getContext('2d');
function drawMinimap() {
  const w = mCanvas.width, h = mCanvas.height;
  if (state.inHell) {
    mCtx.fillStyle = '#3b0910'; mCtx.fillRect(0, 0, w, h);
    const htx = wx => ((wx - 190) / 100) * w, htz = wz => ((wz + 55) / 110) * h;
    mCtx.fillStyle = '#1e1624';
    mCtx.fillRect(htx(223), htz(-5), (34 / 100) * w, (34 / 110) * h);
    mCtx.fillRect(htx(228), htz(-41), (24 / 100) * w, (22 / 110) * h);
    hellSouls.forEach(s => { if (!s.collected) { mCtx.fillStyle = '#06d6a0'; mCtx.beginPath(); mCtx.arc(htx(s.pos.x), htz(s.pos.z), 4.5, 0, Math.PI * 2); mCtx.fill(); } });
    if (hellDemon && hellDemon.alive) { mCtx.fillStyle = '#ff003c'; mCtx.beginPath(); mCtx.arc(htx(hellDemon.pos.x), htz(hellDemon.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill(); }
    mCtx.fillStyle = '#4cc9f0'; mCtx.beginPath(); mCtx.arc(htx(240), htz(25), 4.5, 0, Math.PI * 2); mCtx.fill();
    mCtx.save(); mCtx.translate(htx(player.pos.x), htz(player.pos.z)); mCtx.rotate(-player.rotY + Math.PI);
    mCtx.fillStyle = '#ffd166'; mCtx.beginPath(); mCtx.moveTo(0, -7); mCtx.lineTo(5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-5, 5); mCtx.closePath(); mCtx.fill(); mCtx.restore();
    return;
  }

  mCtx.fillStyle = '#cfc2ad'; mCtx.fillRect(0, 0, w, h);
  const tx = wx => ((wx + 106) / 212) * w, tz = wz => ((wz + 108) / 264) * h;
  mapFeatures.forEach(f => { mCtx.fillStyle = f.color; mCtx.fillRect(tx(f.x - f.w / 2), tz(f.z - f.d / 2), (f.w / 212) * w, (f.d / 264) * h); });

  buyers.forEach(b => { mCtx.fillStyle = '#06d6a0'; mCtx.beginPath(); mCtx.arc(tx(b.pos.x), tz(b.pos.z), 3.2, 0, Math.PI * 2); mCtx.fill(); });
  mCtx.fillStyle = '#9b5de5'; mCtx.beginPath(); mCtx.arc(tx(contactoPos.x), tz(contactoPos.z), 4.2, 0, Math.PI * 2); mCtx.fill();
  mCtx.fillStyle = '#ff5400'; mCtx.beginPath(); mCtx.arc(tx(-28), tz(-45), 4.4, 0, Math.PI * 2); mCtx.fill();

  if (playerCar) { mCtx.fillStyle = '#4cc9f0'; mCtx.fillRect(tx(playerCar.pos.x) - 3.5, tz(playerCar.pos.z) - 3.5, 7, 7); }
  if (hulkBoss && !state.hulkDefeated) { mCtx.fillStyle = '#70e000'; mCtx.beginPath(); mCtx.arc(tx(hulkBoss.pos.x), tz(hulkBoss.pos.z), 5.6, 0, Math.PI * 2); mCtx.fill(); }
  if (state.carChaseActive && chaseRingMesh) {
    mCtx.fillStyle = '#ffd166'; mCtx.beginPath(); mCtx.arc(tx(chaseRingMesh.position.x), tz(chaseRingMesh.position.z), 5.8, 0, Math.PI * 2); mCtx.fill();
    patrolCars.forEach(p => { mCtx.fillStyle = '#e63946'; mCtx.beginPath(); mCtx.arc(tx(p.pos.x), tz(p.pos.z), 4.5, 0, Math.PI * 2); mCtx.fill(); });
  }
  if (state.travesurasUnlocked || state.charId === 3) {
    pranks.forEach(p => { if (!p.done) { mCtx.fillStyle = '#ff4d8d'; mCtx.beginPath(); mCtx.arc(tx(p.pos.x), tz(p.pos.z), 3.4, 0, Math.PI * 2); mCtx.fill(); } });
  }
  if (bully && bully.active) { mCtx.fillStyle = '#d62828'; mCtx.beginPath(); mCtx.arc(tx(bully.pos.x), tz(bully.pos.z), 6.0, 0, Math.PI * 2); mCtx.fill(); }
  if (state.ufoActive) { mCtx.fillStyle = '#ff006e'; mCtx.beginPath(); mCtx.arc(tx(ufoBoss.position.x), tz(ufoBoss.position.z), 6.5, 0, Math.PI * 2); mCtx.fill(); }
  if (prefecto) { mCtx.fillStyle = 'rgba(239,71,111,0.5)'; mCtx.beginPath(); mCtx.arc(tx(prefecto.pos.x), tz(prefecto.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill(); }
  squadAI.forEach(ai => { mCtx.fillStyle = '#4cc9f0'; mCtx.beginPath(); mCtx.arc(tx(ai.pos.x), tz(ai.pos.z), 3.4, 0, Math.PI * 2); mCtx.fill(); });

  const pYaw = state.inCar ? playerCar.rotY : player.rotY;
  mCtx.save(); mCtx.translate(tx(player.pos.x), tz(player.pos.z)); mCtx.rotate(-pYaw + Math.PI);
  mCtx.fillStyle = '#ff003c'; mCtx.beginPath(); mCtx.moveTo(0, -7); mCtx.lineTo(5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-5, 5); mCtx.closePath(); mCtx.fill(); mCtx.restore();
}

// ==================== 21. BUCLE PRINCIPAL ====================
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  let rawDt = Math.min(0.05, clock.getDelta());
  if (hitstop > 0) { hitstop -= rawDt; renderer.render(scene, camera); return; }
  if (slowMo > 0) { slowMo -= rawDt; rawDt *= 0.35; }
  const dt = rawDt;
  elapsed += dt;
  skyUniforms.time.value = elapsed;

  if (!state.started) {
    camera.position.set(2 + Math.sin(elapsed * 0.2) * 58, 24, 14 + Math.cos(elapsed * 0.2) * 58);
    camera.lookAt(2, 5, 14);
    renderer.render(scene, camera);
    return;
  }

  if (state.leslyBuffCD > 0) state.leslyBuffCD = Math.max(0, state.leslyBuffCD - dt);
  if (state.gammaCD > 0) state.gammaCD = Math.max(0, state.gammaCD - dt);
  if (state.shieldCD > 0) state.shieldCD = Math.max(0, state.shieldCD - dt);
  if (state.chainCD > 0) state.chainCD = Math.max(0, state.chainCD - dt);
  if (state.shieldAuraTimer > 0) state.shieldAuraTimer = Math.max(0, state.shieldAuraTimer - dt);
  if (hoopCooldown > 0) hoopCooldown = Math.max(0, hoopCooldown - dt);

  if (state.alonsoGalantBuff && !state.alonsoCineShown && !isDialogueOpen && !cine.active) {
    state.alonsoCineShown = true; playAlonsoHeroCinematic();
  }
  if (state.leslyBuffCD > 0 && state.charId === 0 && !state.leslyCineShown && !isDialogueOpen && !cine.active) {
    state.leslyCineShown = true; playLeslyMomentCinematic();
  }

  state.playTime += dt;
  const nearLab = player.pos.distanceTo(new THREE.Vector3(-40, 0, -38)) < 11;
  if ((state.playTime > 75 || (state.bullyDefeated && nearLab)) && !state.explosionDone && !state.explosionActive && !cine.active && !bully.active && !(hulkBoss && hulkBoss.active) && !state.ufoActive && !state.inHell && !state.inCar && !pool.open) {
    triggerLabExplosion();
  }

  if (state.chronoTimer > 0) state.chronoTimer = Math.max(0, state.chronoTimer - dt);
  const enemyDt = state.chronoTimer > 0 ? dt * 0.25 : dt;

  volumetricFires.forEach(vf => {
    const f1 = 0.85 + Math.sin(elapsed * 14 + vf.phase) * 0.22;
    const f2 = 0.9 + Math.cos(elapsed * 18 + vf.phase) * 0.25;
    vf.cOuter.scale.set(f2, f1, f2); vf.cMid.scale.set(f1, f2, f1); vf.cCore.scale.set(f2, f1 * 1.1, f2);
    vf.light.intensity = (1.2 + Math.sin(elapsed * 20 + vf.phase) * 0.4) * vf.scale;
    if (Math.random() < 0.14) spawnParticles(vf.group.position.clone().add(new THREE.Vector3(0, 1.4 * vf.scale, 0)), 1, 0xff9f1c, 1.8, 3.2, 0.55, 0.12 * vf.scale);
  });

  trafficCars.forEach(c => {
    c.pos += c.dir * c.spd * dt;
    if (c.pos > 115) c.pos = -115; if (c.pos < -115) c.pos = 115;
    if (c.isSouth) { c.mesh.position.set(c.pos, 0, c.lane); c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { c.mesh.position.set(c.lane, 0, c.pos); c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  });

  if (typeof entranceDogs !== 'undefined') {
    entranceDogs.forEach(d => {
      d.tail.rotation.z = Math.sin(elapsed * 10 + d.phase) * 0.5;
      d.mesh.position.y = Math.abs(Math.sin(elapsed * 3 + d.phase)) * 0.08;
      if (d.tag) d.tag.lookAt(camera.position);
    });
  }
  if (lalaRingItem && lalaRingItem.mesh.visible) {
    lalaRingItem.mesh.rotation.y += dt * 2.5;
    if (lalaRingItem.tag) lalaRingItem.tag.lookAt(camera.position);
  }
  if (radioactiveBarrel) {
    radioactiveBarrel.mesh.rotation.y += dt * 1.4;
    if (Math.random() < 0.12 && !state.hulkDefeated) spawnParticles(radioactiveBarrel.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 1, 0x70e000, 1.5, 2.5, 0.5, 0.12);
  }

  if (!state.inHell && (weatherMode === 3 || weatherMode === 4)) {
    const arr = weatherGeo.attributes.position.array;
    for (let i = 0; i < weatherCount; i++) {
      if (weatherMode === 3) { arr[i * 3 + 1] -= 32 * dt; if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 45; }
      else { arr[i * 3] += 24 * dt; if (arr[i * 3] > 90) arr[i * 3] = -90; }
    }
    weatherGeo.attributes.position.needsUpdate = true;
  }

  if (flagMesh) {
    const pa = flagMesh.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 2.2 - elapsed * 5) * 0.16 * ((pa.getX(i) + 1.75) / 3.5));
    pa.needsUpdate = true;
  }
  if (cosmicCore) { cosmicCore.rotation.y += dt * 2.5; cosmicCore.position.y = 10.2 + Math.sin(elapsed * 3) * 0.25; }
  if (portalRing) portalRing.rotation.z += dt * 3;
  if (hellPortalCampus) hellPortalCampus.rotation.z += dt * 2.4;
  if (hellPortalReturn) hellPortalReturn.rotation.z -= dt * 2.4;
  if (dishAntenna) dishAntenna.rotation.y += dt * 0.9;
  clouds.forEach(c => { c.position.x += 1.4 * dt; if (c.position.x > 165) c.position.x = -165; });
  if (kaijuAxolotl && kaijuAxolotl.visible) { kaijuAxolotl.rotation.y = Math.sin(elapsed * 2) * 0.5; kaijuAxolotl.position.y = Math.abs(Math.sin(elapsed * 4)) * 1.5; }

  // Inframundo
  if (hellLavaMesh) hellLavaMesh.material.color.setHSL(0.04 + Math.sin(elapsed * 3) * 0.015, 1.0, 0.48);
  hellSouls.forEach(s => { if (!s.collected) { s.mesh.rotation.y += dt * 2.2; s.mesh.position.y = 1.5 + Math.sin(elapsed * 3.2) * 0.22; if (s.tag) s.tag.lookAt(camera.position); } });
  if (state.inHell) {
    hellImps.forEach(imp => {
      if (!imp.alive) return;
      if (imp.tag) imp.tag.lookAt(camera.position);
      const toP = new THREE.Vector3(player.pos.x - imp.pos.x, 0, player.pos.z - imp.pos.z), d = toP.length();
      if (d < 17) {
        imp.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);
        if (d > 2.2) {
          imp.pos.x += (toP.x / d) * 4.4 * enemyDt; imp.pos.z += (toP.z / d) * 4.4 * enemyDt;
          imp.mesh.walkPhase += enemyDt * 8;
          const sw = Math.sin(imp.mesh.walkPhase) * 0.5; imp.mesh.leftLeg.rotation.x = sw; imp.mesh.rightLeg.rotation.x = -sw;
        }
        imp.atkCD -= enemyDt;
        if (imp.atkCD <= 0 && d < 2.6) { imp.atkCD = 1.45; damagePlayer(Math.round(14 * DIFFICULTY.enemyDmgMult)); }
      }
      imp.mesh.root.position.copy(imp.pos);
    });
    if (hellDemon && hellDemon.alive) {
      if (hellDemon.tag) hellDemon.tag.lookAt(camera.position);
      const toP = new THREE.Vector3(player.pos.x - hellDemon.pos.x, 0, player.pos.z - hellDemon.pos.z), d = toP.length();
      if (d < 20) {
        hellDemon.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);
        if (d > 2.6) {
          hellDemon.pos.x += (toP.x / d) * 5.2 * enemyDt; hellDemon.pos.z += (toP.z / d) * 5.2 * enemyDt;
          hellDemon.mesh.walkPhase += enemyDt * 7;
          const sw = Math.sin(hellDemon.mesh.walkPhase) * 0.5; hellDemon.mesh.leftLeg.rotation.x = sw; hellDemon.mesh.rightLeg.rotation.x = -sw;
        }
        hellDemon.timer -= enemyDt;
        if (hellDemon.timer <= 0) {
          hellDemon.timer = 1.45;
          if (d < 3.2) damagePlayer(Math.round(22 * DIFFICULTY.enemyDmgMult));
          else {
            spawnEnemyProjectile(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 18, 0xff5400, 16, 0.42, 0);
            spawnEnemyProjectile(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 17, 0xff9f1c, 12, 0.34, 0.25);
            spawnEnemyProjectile(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 17, 0xff9f1c, 12, 0.34, -0.25);
          }
        }
      }
      hellDemon.mesh.root.position.copy(hellDemon.pos);
    }
  }

  // Voleibol 2v2 en Vivo
  if (volleyState && !state.inHell) {
    if (volleyCooldown > 0) volleyCooldown -= dt;
    volleyState.t += dt;
    const fromP = volleyState.players[volleyState.fromIdx], toP = volleyState.players[volleyState.toIdx];
    const u = Math.min(1, volleyState.t / volleyState.dur);
    volleyState.ball.position.lerpVectors(fromP.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), toP.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), u);
    volleyState.ball.position.y += Math.sin(u * Math.PI) * volleyState.arcH;
    volleyState.ball.rotation.x += dt * 7;
    if (u >= 1) {
      toP.velY = 5.6; toP.bumpTimer = 0.28;
      volleyState.fromIdx = volleyState.toIdx;
      volleyState.toIdx = (toP.side < 0 ? [2, 3] : [0, 1])[Math.floor(Math.random() * 2)];
      volleyState.t = 0; volleyState.arcH = 2.7 + Math.random() * 1.1;
      if (Math.random() < 0.35) {
        const lines = { "Bush": ["¡Esa es mi novia Isy!", "¡Toma Shimuur!"], "Isy (Novia de Bush)": ["¡Vamos Bush!", "¡Mía!"], "Shimuur": ["¡Puro remate!", "¡Cúbreme Mateo!"], "Mateo": ["¡La tengo!", "¡Buena!"] }[toP.name] || ["¡Mía!"];
        sayBubble(toP, lines[Math.floor(Math.random() * lines.length)], 2.4);
      }
    }
    volleyState.players.forEach((vp, idx) => {
      vp.pos.y += vp.velY * dt; vp.velY -= 18 * dt; if (vp.pos.y <= 0) { vp.pos.y = 0; vp.velY = 0; }
      vp.pos.z = vp.baseZ + Math.sin(elapsed * 2.2 + idx) * 1.3; vp.mesh.root.position.copy(vp.pos);
      if (vp.bumpTimer > 0) { vp.bumpTimer -= dt; vp.mesh.leftArm.rotation.x = -2.1; vp.mesh.rightArm.rotation.x = -2.1; }
      else { vp.mesh.leftArm.rotation.x = Math.sin(elapsed * 4 + idx) * 0.2; vp.mesh.rightArm.rotation.x = -Math.sin(elapsed * 4 + idx) * 0.2; }
      if (vp.bubbleTimer > 0) {
        vp.bubbleTimer -= dt;
        const v = vp.pos.clone().add(new THREE.Vector3(0, 2.3, 0)).project(camera);
        if (v.z < 1 && vp.bubbleTimer > 0) { vp.bubbleEl.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`; vp.bubbleEl.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`; }
        else vp.bubbleEl.style.display = 'none';
      }
    });
  }

  // Operación Mochila
  if (state.backpackOpActive) {
    state.backpackOpTimer -= dt;
    document.getElementById('bp-op-timer').textContent = `${Math.max(0, state.backpackOpTimer).toFixed(1)}s`;
    suspectQueue.forEach(s => { if (s.tag && !s.checked) s.tag.lookAt(camera.position); });
    if (state.backpackOpMode === 'sneak' && player.pos.z < 64 && player.pos.distanceTo(backpackArchPos) < 16) {
      state.backpackOpActive = false; document.getElementById('backpack-op-hud').classList.remove('active');
      state.money += 200; state.rep += 25; gainXP(85); updateHUD(); audio.setMode('chill'); audio.playFanfare();
      showToast("🕶️ ¡Cruzaste el filtro de Moto Moto sin ser detectado! +$200 y +25 Rep", "#06d6a0");
    } else if (state.backpackOpTimer <= 0) {
      state.backpackOpActive = false; document.getElementById('backpack-op-hud').classList.remove('active');
      suspectQueue.forEach(s => scene.remove(s.mesh.root)); suspectQueue = []; audio.setMode('chill');
      showToast("⏱️ Terminó el turno de Operación Mochila.", "#f77f00");
    }
  }

  // Misión "Escapa del Profe Benavides"
  if (benavidesChase.active) {
    benavidesChase.timer -= dt;
    const tcEl = document.getElementById('tc-timer');
    if (tcEl) tcEl.textContent = `${Math.max(0, benavidesChase.timer).toFixed(1)}s`;
    const toP = new THREE.Vector3(player.pos.x - benavidesChase.pos.x, 0, player.pos.z - benavidesChase.pos.z);
    const d = toP.length();
    if (d > 2.2) {
      moveWithSlide(benavidesChase.pos, (toP.x / d) * 6.8 * enemyDt, (toP.z / d) * 6.8 * enemyDt, 0.5);
      if (benavidesChase.mesh) {
        benavidesChase.mesh.root.position.copy(benavidesChase.pos);
        benavidesChase.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);
      }
    }
    benavidesChase.throwCD -= enemyDt;
    if (benavidesChase.throwCD <= 0) {
      benavidesChase.throwCD = 1.45;
      spawnEnemyProjectile(benavidesChase.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 19, 0xfff8ec, 14, 0.42);
    }
    if (d < 2.2) damagePlayer(18);
    if (benavidesChase.timer <= 0) {
      benavidesChase.active = false; state.benavidesEscapeDone = true;
      if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'none';
      if (benavidesChase.mesh) benavidesChase.mesh.root.position.set(-32, 0, -30);
      state.money += 240; state.rep += 25; gainXP(95); audio.setMode('chill'); audio.playFanfare(); updateHUD();
      showToast("🏆 ¡ESCAPASTE DEL EXAMEN SORPRESA DE BENAVIDES! +$240 y +25 Rep", "#06d6a0");
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) { state.combo = 0; document.getElementById('combo-pill').classList.remove('active'); }
  }

  // Balón 3D Básquetbol
  if (activeBall) {
    activeBall.t += dt;
    const u = Math.min(1, activeBall.t / activeBall.dur);
    activeBall.mesh.position.lerpVectors(activeBall.start, activeBall.target, u);
    activeBall.mesh.position.y += Math.sin(u * Math.PI) * 3.8;
    activeBall.mesh.rotation.x += dt * 9;
    if (u >= 1 && !activeBall.resolved) {
      activeBall.resolved = true;
      if (activeBall.scored) {
        state.baskets++; state.money += 15; state.rep += 2; gainXP(18); audio.playMoney();
        spawnParticles(activeBall.target, 14, 0xffd166, 4, 3, 0.55, 0.16);
        spawnFloatingNum(activeBall.target.clone(), "¡CANASTA! 🏀", "#f77f00");
        showToast(`🏀 ¡Canasta! Van ${state.baskets}. +$15`, "#f77f00");
        if (state.baskets === 10) { state.money += 150; updateHUD(); unlockEgg('hoops', 'As de las Canchas', '¡10 canastas de triple! +$150.'); }
      } else {
        audio.playWrong();
        spawnParticles(activeBall.target, 6, 0xadb5bd, 3, 2, 0.35, 0.12);
        spawnFloatingNum(activeBall.target.clone(), "Rebote...", "#cbd5e1");
      }
      setTimeout(() => { if (activeBall) { scene.remove(activeBall.mesh); activeBall = null; } }, 260);
    }
  }

  // Proyectiles del Jugador
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i]; pr.life -= dt;
    pr.mesh.position.addScaledVector(pr.vel, dt);
    let hit = false;
    if (bully && bully.active && pr.mesh.position.distanceTo(bully.pos.clone().add(new THREE.Vector3(0, 1.3, 0))) < 2.1) { addCombo(); damageBully(pr.dmg); hit = true; }
    if (!hit && hulkBoss && hulkBoss.active && pr.mesh.position.distanceTo(hulkBoss.pos.clone().add(new THREE.Vector3(0, 2.0, 0))) < 2.6) { addCombo(); damageHulk(pr.dmg); hit = true; }
    if (!hit) {
      for (let mi = gammaMinions.length - 1; mi >= 0; mi--) {
        if (pr.mesh.position.distanceTo(gammaMinions[mi].pos) < 1.5) { addCombo(); damageGammaMinion(mi, pr.dmg); hit = true; break; }
      }
    }
    if (!hit && state.inHell) {
      for (let ii = 0; ii < hellImps.length; ii++) {
        if (hellImps[ii].alive && pr.mesh.position.distanceTo(hellImps[ii].pos.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.8) { addCombo(); damageHellImp(ii, pr.dmg); hit = true; break; }
      }
      if (!hit && hellDemon && hellDemon.alive && pr.mesh.position.distanceTo(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.6, 0))) < 2.3) { addCombo(); damageHellDemon(pr.dmg); hit = true; }
    }
    if (!hit && state.ufoActive) {
      for (let di = ufoDrones.length - 1; di >= 0; di--) {
        if (pr.mesh.position.distanceTo(ufoDrones[di].mesh.position) < 2.2) { damageDrone(di, pr.dmg); hit = true; break; }
      }
    }
    if (!hit && state.ufoActive && pr.mesh.position.distanceTo(ufoBoss.position) < 8.5) { addCombo(); damageUfo(pr.dmg); hit = true; }
    if (hit || pr.life <= 0) {
      if (hit && pr.explosive) { audio.playExplosion(); spawnParticles(pr.mesh.position, 18, 0xe63946, 6, 5, 0.6, 0.25); }
      scene.remove(pr.mesh); projectiles.splice(i, 1);
    }
  }

  // Proyectiles Enemigos
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = enemyProjectiles[i]; ep.life -= enemyDt;
    ep.mesh.position.addScaledVector(ep.vel, enemyDt);
    if (ep.mesh.position.distanceTo(player.pos.clone().add(new THREE.Vector3(0, 1.0, 0))) < 1.5) {
      if (state.shieldAuraTimer > 0) {
        ep.vel.negate().multiplyScalar(1.3);
        projectiles.push({ mesh: ep.mesh, vel: ep.vel, dmg: 65, explosive: false, life: 2.0 });
        enemyProjectiles.splice(i, 1); audio.playBlaster();
        spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), "🛡️ ¡REFLEJADO!", "#4cc9f0");
        continue;
      }
      damagePlayer(ep.dmg);
      spawnParticles(ep.mesh.position, 10, 0xff4d8d, 4, 3, 0.4, 0.16);
      scene.remove(ep.mesh); enemyProjectiles.splice(i, 1);
    } else if (ep.life <= 0 || ep.mesh.position.y < 0.15) {
      scene.remove(ep.mesh); enemyProjectiles.splice(i, 1);
    }
  }

  // Partículas
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt; p.vel.y -= 9.5 * dt; p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }

  if (cine.active) { updateCinematic(dt); renderer.render(scene, camera); return; }

  // ==================== FÍSICA DE CONDUCCIÓN DE AUTO O MOVIMIENTO A PIE ====================
  let mx = 0, mz = 0;
  if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  if (Math.abs(joyVec.x) > 0.05 || Math.abs(joyVec.y) > 0.05) { mx = joyVec.x; mz = joyVec.y; }

  const floorH = getFloorHeight(player.pos.x, player.pos.z, player.pos.y);

  if (state.inCar && playerCar) {
    const accel = -mz, steer = -mx;
    const usingNitro = (keys['ShiftLeft'] || keys['ShiftRight']) && state.carNitro > 5 && accel > 0.1;
    const maxSpd = usingNitro ? 35 : 24;
    if (usingNitro) {
      state.carNitro = Math.max(0, state.carNitro - 34 * dt);
      const back = new THREE.Vector3(-Math.sin(playerCar.rotY), 0, -Math.cos(playerCar.rotY));
      spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 0.5, 0)).addScaledVector(back, 2.3), 2, 0x4cc9f0, 3, 1.2, 0.28, 0.18);
    } else state.carNitro = Math.min(100, state.carNitro + 14 * dt);

    if (Math.abs(accel) > 0.05) playerCar.speed += accel * (usingNitro ? 42 : 26) * dt;
    else playerCar.speed *= Math.pow(0.18, dt);
    playerCar.speed = Math.max(-11, Math.min(maxSpd, playerCar.speed));

    if (Math.abs(playerCar.speed) > 0.6) {
      playerCar.rotY += steer * 2.45 * (playerCar.speed >= 0 ? 1 : -1) * dt;
    }

    const dx = Math.sin(playerCar.rotY) * playerCar.speed * dt;
    const dz = Math.cos(playerCar.rotY) * playerCar.speed * dt;
    const oldX = playerCar.pos.x, oldZ = playerCar.pos.z;
    moveWithSlide(playerCar.pos, dx, dz, 1.35);
    playerCar.pos.y = 0;
    if (Math.hypot(playerCar.pos.x - oldX, playerCar.pos.z - oldZ) < Math.abs(playerCar.speed * dt) * 0.35 && Math.abs(playerCar.speed) > 9) {
      playerCar.speed *= 0.45; shakeTimer = 0.15;
    }

    playerCar.mesh.position.copy(playerCar.pos); playerCar.mesh.rotation.y = playerCar.rotY;
    playerCar.wheels.forEach(w => { w.rotation.x += playerCar.speed * dt * 1.4; });
    player.pos.copy(playerCar.pos); player.rotY = playerCar.rotY;

    document.getElementById('car-speed').textContent = `${Math.round(Math.abs(playerCar.speed) * 4.2)} km/h`;
    document.getElementById('car-hp-fill').style.width = `${state.carHp}%`;
    document.getElementById('car-nitro-fill').style.width = `${state.carNitro}%`;

    if (state.carChaseActive) {
      state.carTimer -= dt; chaseRingMesh.rotation.y += dt * 3.0;
      const ci = document.getElementById('car-chase-info');
      if (ci) ci.textContent = `🚨 Puntos: ${state.carCheckpoint}/${CHASE_POINTS.length} • Tiempo: ${Math.max(0, state.carTimer).toFixed(1)}s`;

      if (playerCar.pos.distanceTo(CHASE_POINTS[state.carCheckpoint]) < 5.5) {
        state.carCheckpoint++; audio.playCheckpoint();
        spawnParticles(chaseRingMesh.position.clone(), 20, 0x4cc9f0, 7, 5, 0.55, 0.22);
        if (state.carCheckpoint >= CHASE_POINTS.length) winCarChase();
        else chaseRingMesh.position.copy(CHASE_POINTS[state.carCheckpoint]).add(new THREE.Vector3(0, 2.2, 0));
      }

      patrolCars.forEach((p, idx) => {
        if (p.ramCD > 0) p.ramCD -= dt;
        const toC = new THREE.Vector3(playerCar.pos.x - p.pos.x, 0, playerCar.pos.z - p.pos.z);
        const dist = toC.length();
        if (dist > 0.5) {
          p.rotY = Math.atan2(toC.x, toC.z);
          const pSpd = p.spd * (state.chronoTimer > 0 ? 0.35 : 1);
          moveWithSlide(p.pos, (toC.x / dist) * pSpd * dt, (toC.z / dist) * pSpd * dt, 1.35);
          p.mesh.position.copy(p.pos); p.mesh.rotation.y = p.rotY;
          p.wheels.forEach(w => w.rotation.x += pSpd * dt * 1.3);
        }
        if (p.redBar && p.blueBar) {
          const flash = Math.sin(elapsed * 18 + idx) > 0;
          p.redBar.visible = flash; p.blueBar.visible = !flash;
        }
        if (dist < 3.1 && p.ramCD <= 0) {
          p.ramCD = 1.6; state.carHp = Math.max(0, state.carHp - 18); shakeTimer = 0.32; audio.playHit(true);
          spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 1, 0)), 14, 0xff9f1c, 6, 4, 0.5, 0.2);
          showToast("🚨 ¡Una patrulla de Moto Moto te chocó! (-18% Integridad)", "#ef476f");
          if (state.carHp <= 0) failCarChase("Las patrullas destrozaron el auto deportivo.");
        }
      });

      if (state.carTimer <= 0 && state.carChaseActive) failCarChase("Se agotó el tiempo de fuga.");
    }
  } else {
    if (jumpBuffer > 0) jumpBuffer -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.panicTimer > 0) player.panicTimer -= dt;
    if (player.energyDrinkTimer > 0) player.energyDrinkTimer -= dt;
    if (player.hurtTimer > 0) player.hurtTimer -= dt;
    if (player.shootRecoil > 0) player.shootRecoil = Math.max(0, player.shootRecoil - dt * 5);
    if (player.celebrateTimer > 0) player.celebrateTimer -= dt;
    if (player.atkResetTimer > 0) { player.atkResetTimer -= dt; if (player.atkResetTimer <= 0) player.atkComboStep = 0; }
    if (shimuurTauntCooldown > 0) shimuurTauntCooldown -= dt;

    if (state.charId === 1 && shimuurTauntCooldown <= 0 && player.pos.distanceTo(new THREE.Vector3(-46, 0, 58)) < 6.0) {
      shimuurTauntCooldown = 9.0;
      showToast("😤 Shimuur: '¡Ahí va el lonchero de Alonso! ¡Rétame si te atreves!'", "#ff4d8d");
    }
    player.dashEnergy = Math.min(100, player.dashEnergy + (state.derekBugFixed ? 32 : 24) * dt);

    const spdMult = (player.energyDrinkTimer > 0 ? 1.5 : 1) * (player.panicTimer > 0 ? 1.45 : 1) * (state.superPower ? 1.25 : 1) * (state.skateboardOn ? 1.62 : 1);
    const baseSpd = 8.8 * spdMult;
    let tVX = 0, tVZ = 0;
    const moving = !isDialogueOpen && !pool.open && Math.hypot(mx, mz) > 0.05;

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      tVX = Math.sin(player.rotY) * baseSpd * 2.35; tVZ = Math.cos(player.rotY) * baseSpd * 2.35;
    } else if (moving) {
      const l = Math.hypot(mx, mz), nx = mx / Math.max(1, l), nz = mz / Math.max(1, l);
      const sY = Math.sin(camYaw), cY = Math.cos(camYaw);
      const wdx = nx * cY + nz * sY, wdz = -nx * sY + nz * cY;
      tVX = wdx * baseSpd; tVZ = wdz * baseSpd;
      const tRot = Math.atan2(wdx, wdz);
      let diff = tRot - player.rotY;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      player.rotY += diff * Math.min(1, 18 * dt);
    }

    player.velX += (tVX - player.velX) * Math.min(1, 20 * dt);
    player.velZ += (tVZ - player.velZ) * Math.min(1, 20 * dt);
    moveWithSlide(player.pos, player.velX * dt * 0.5, player.velZ * dt * 0.5, 0.46);
    moveWithSlide(player.pos, player.velX * dt * 0.5, player.velZ * dt * 0.5, 0.46);

    const isFlying = state.superPower && keys['Space'] && !player.onGround;
    if (isFlying) {
      player.velY = Math.min(6.5, player.velY + 34 * dt);
      if (Math.random() < 0.4) spawnParticles(player.pos, 1, 0xffd166, 2, -1, 0.35, 0.16);
    }

    const fallSpeedBeforeLanding = player.velY;
    player.velY -= 22 * dt;
    player.pos.y += player.velY * dt;

    if (state.inHell && player.pos.y <= -0.15) {
      damagePlayer(25); player.pos.set(240, 0.5, 22); player.velY = 0;
      showToast("🌋 ¡Caíste en la lava del Inframundo! -25 HP", "#ff5400");
    } else if (player.pos.y <= floorH) {
      if (!player.onGround && fallSpeedBeforeLanding < -3) {
        player.squashY = Math.max(0.68, 1 - Math.min(0.32, -fallSpeedBeforeLanding * 0.03));
        spawnParticles(player.pos.clone(), 5, 0xffffff, 2.5, 1.2, 0.3, 0.1);
      }
      player.pos.y = floorH; player.velY = 0; player.onGround = true; player.coyote = 0.15; player.jumpsUsed = 0; player.flipAngle = 0;
      if (jumpBuffer > 0) triggerJump();
    } else {
      player.onGround = false; player.coyote = Math.max(0, player.coyote - dt);
    }

    jumpPads.forEach(jp => {
      if (player.pos.distanceTo(jp.pos) < 1.45 && player.velY <= 1) { player.velY = jp.power; player.onGround = false; audio.playJump(true); }
    });

    if (player.atkTimer > 0) player.atkTimer -= dt;
    if (player.emoteTimer > 0) player.emoteTimer -= dt;
    if (player.flipAngle > 0) player.flipAngle = Math.max(0, player.flipAngle - dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, 10 * dt);

    if (player.mesh) {
      const s2d = Math.hypot(player.velX, player.velZ);
      const baseHunch = SQUAD[state.charId].hunch || 0;
      if (s2d > 0.6 && !state.skateboardOn) {
        player.mesh.walkPhase += dt * s2d * 1.45;
        const sw = Math.sin(player.mesh.walkPhase) * 0.68;
        player.mesh.leftLeg.rotation.x = sw; player.mesh.rightLeg.rotation.x = -sw;
        player.mesh.leftArm.rotation.x = -sw * 0.85; player.mesh.rightArm.rotation.x = sw * 0.85;
        player.mesh.headG.rotation.z = Math.sin(player.mesh.walkPhase) * 0.05;
        player.stepTimer -= dt;
        if (player.stepTimer <= 0 && player.onGround) { audio.playStep(); player.stepTimer = 0.28; }
      } else {
        player.mesh.leftLeg.rotation.x *= 0.8; player.mesh.rightLeg.rotation.x *= 0.8;
        player.mesh.headG.rotation.z *= 0.85;
        player.mesh.upper.position.y = 0.78 + Math.sin(elapsed * 2.1) * 0.035;
        if (player.atkTimer <= 0 && player.emoteTimer <= 0) { player.mesh.leftArm.rotation.x *= 0.85; player.mesh.rightArm.rotation.x *= 0.85; }
      }
      if (player.atkTimer > 0) {
        const tAtk = Math.sin((1 - player.atkTimer / 0.24) * Math.PI);
        if (state.curWeapon >= 2) player.mesh.rightArm.rotation.x = -1.55 + player.shootRecoil * 0.35;
        else if (player.atkComboStep === 1) { player.mesh.rightArm.rotation.x = -2.1 * tAtk; player.mesh.upper.rotation.y = -0.25 * tAtk; }
        else if (player.atkComboStep === 2) { player.mesh.leftArm.rotation.x = -2.1 * tAtk; player.mesh.upper.rotation.y = 0.28 * tAtk; }
        else { player.mesh.rightArm.rotation.x = -2.2 * tAtk; player.mesh.leftArm.rotation.x = -1.6 * tAtk; player.mesh.bodyWrap.rotation.y = tAtk * Math.PI * 2; }
      } else {
        player.mesh.upper.rotation.y *= 0.8;
        if (player.celebrateTimer <= 0) player.mesh.bodyWrap.rotation.y *= 0.8;
      }
      if (isFlying) { player.mesh.bodyWrap.rotation.x = 0.55; player.mesh.rightArm.rotation.x = -2.6; player.mesh.leftArm.rotation.x = -0.4; }
      else if (player.dashTimer > 0) player.mesh.bodyWrap.rotation.x = 0.38;
      else if (player.flipAngle > 0) player.mesh.bodyWrap.rotation.x = player.flipAngle;
      else player.mesh.bodyWrap.rotation.x = baseHunch;
      if (player.celebrateTimer > 0) player.mesh.bodyWrap.rotation.y += dt * 11;
      if (player.emoteTimer > 0) { const wave = Math.sin(elapsed * 14) * 0.5; player.mesh.leftArm.rotation.x = -2.3 + wave * 0.3; player.mesh.rightArm.rotation.x = -2.3 - wave * 0.3; }
      const bs = player.mesh.baseScale || 1;
      player.mesh.bodyWrap.scale.set(bs * (2 - player.squashY), bs * player.squashY, bs * (2 - player.squashY));
      player.mesh.root.position.set(player.pos.x, player.pos.y + (state.skateboardOn ? 0.12 : 0), player.pos.z);
      player.mesh.root.rotation.y = player.rotY;
    }

    if (skateboardMesh && state.skateboardOn) {
      skateboardMesh.position.set(player.pos.x, player.pos.y + 0.06, player.pos.z);
      skateboardMesh.rotation.y = player.rotY;
      if (Math.hypot(player.velX, player.velZ) > 6 && Math.random() < 0.25) spawnParticles(player.pos.clone(), 1, 0xffd166, 2, 1.5, 0.25, 0.1);
    }

    if (state.charId === 1 && !state.alonsoGalantBuff && player.pos.distanceTo(new THREE.Vector3(6, 0.16, -24)) < 5.5 && player.panicTimer <= 0) {
      player.panicTimer = 4.0;
      showToast("😱 ALONSO: '¡AYYY MUJERES! ¡FUGA A LA PC!' (Ayuda a Lala Sánchez para quitarte el miedo)", "#ff4d8d");
    }
  }

  if (shieldSphereMesh) {
    shieldSphereMesh.visible = state.shieldAuraTimer > 0;
    if (shieldSphereMesh.visible) {
      shieldSphereMesh.position.copy(player.pos).add(new THREE.Vector3(0, 1.2, 0));
      shieldSphereMesh.rotation.y += dt * 2.5;
    }
  }

  // IA Autónoma de la Banda
  squadAI.forEach(ai => {
    ai.timer -= dt;
    if (ai.bubbleTimer > 0) {
      ai.bubbleTimer -= dt;
      const v = ai.pos.clone().add(new THREE.Vector3(0, 2.6, 0)).project(camera);
      if (v.z < 1 && ai.bubbleTimer > 0) { ai.bubbleEl.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`; ai.bubbleEl.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`; }
      else ai.bubbleEl.style.display = 'none';
    }
    if (ai.profile.id === 1 && !state.alonsoGalantBuff && ai.pos.distanceTo(new THREE.Vector3(6, 0.16, -24)) < 7.0) {
      ai.target.set(-36, 0, -34); sayBubble(ai, "¡Ayyy mujeres, fuga al Lab!", 2.5);
    } else if (ai.timer <= 0) {
      if (Math.random() < 0.5) {
        ai.target.set(2 + (Math.random() - 0.5) * 12, 0, 14 + (Math.random() - 0.5) * 12);
        ai.timer = 5 + Math.random() * 4;
        const lines = {
          0: ["Lesly está bajo el Domo, ahorita voy con ella 💖", "Hay que curar a Rudolf del Lab 102.", "Puro buen rollo en el CBTIS 011."],
          1: ["Derek y yo tenemos la misma escoliosis jaja.", "Izak me pasó un hack buenísimo.", "¿Será que hoy sí le hablo a Lala?"],
          2: ["¿Quién jala al Billar El 011 en Plaza Dila?", "Se antoja una pizza de Little Caesar's.", "Los 4 perritos de Don Chema están bien chidos."],
          3: ["¡Qué alivio ya no ser Hulk verde! 👀", "Cuvontes no suelta sus libros ni a balas.", "¡Qué onda compas! *abrazo raro*"]
        }[ai.profile.id];
        sayBubble(ai, lines[Math.floor(Math.random() * lines.length)], 3.8);
      } else {
        ai.target.set((Math.random() - 0.5) * 56, 0, (Math.random() - 0.5) * 64);
        ai.timer = 4 + Math.random() * 4;
      }
    }
    const dx = ai.target.x - ai.pos.x, dz = ai.target.z - ai.pos.z, dist = Math.hypot(dx, dz);
    if (dist > 0.9) {
      const spd = ai.profile.id === 1 && dist > 15 ? 6.2 : 3.2;
      moveWithSlide(ai.pos, (dx / dist) * spd * dt, (dz / dist) * spd * dt, 0.45);
      ai.pos.y = getFloorHeight(ai.pos.x, ai.pos.z, ai.pos.y);
      ai.mesh.root.rotation.y = Math.atan2(dx, dz);
      ai.mesh.walkPhase += dt * 7;
      const sw = Math.sin(ai.mesh.walkPhase) * 0.45; ai.mesh.leftLeg.rotation.x = sw; ai.mesh.rightLeg.rotation.x = -sw;
    } else { ai.mesh.leftLeg.rotation.x *= 0.8; ai.mesh.rightLeg.rotation.x *= 0.8; }
    ai.mesh.root.position.copy(ai.pos);
    if (ai.tag) ai.tag.lookAt(camera.position);
  });

  // Prefecto Moto Moto
  if (prefecto && !state.inHell) {
    const wp = prefecto.wps[prefecto.wpIdx];
    const dx = wp.x - prefecto.pos.x, dz = wp.z - prefecto.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.2) prefecto.wpIdx = (prefecto.wpIdx + 1) % prefecto.wps.length;
    else {
      prefecto.pos.x += (dx / d) * 4.8 * enemyDt; prefecto.pos.z += (dz / d) * 4.8 * enemyDt;
      prefecto.rotY = Math.atan2(dx, dz);
    }
    prefecto.mesh.root.position.copy(prefecto.pos); prefecto.mesh.root.rotation.y = prefecto.rotY;

    const toP = new THREE.Vector3(player.pos.x - prefecto.pos.x, 0, player.pos.z - prefecto.pos.z);
    const fwd = new THREE.Vector3(Math.sin(prefecto.rotY), 0, Math.cos(prefecto.rotY));
    const inCone = !state.inCar && (state.cargo > 0 || (state.backpackOpActive && state.backpackOpMode === 'sneak')) && toP.length() < 12.8 && toP.normalize().dot(fwd) > 0.68;
    if (inCone) {
      const mult = (state.charId === 2 ? 0.68 : 1.0) * (state.doubleBag ? 0.55 : 1.0) * DIFFICULTY.prefectoSuspRate;
      prefecto.susp = Math.min(100, prefecto.susp + 58 * mult * enemyDt);
      audio.setMode('alert');
    } else {
      prefecto.susp = Math.max(0, prefecto.susp - 25 * dt);
      if (prefecto.susp === 0 && audio.mode === 'alert' && !state.carChaseActive && !benavidesChase.active) audio.setMode('chill');
    }
    const sw = document.getElementById('suspicion-bar-wrap');
    sw.classList.toggle('active', prefecto.susp > 1);
    document.getElementById('susp-fill').style.width = `${prefecto.susp}%`;
    document.getElementById('susp-pct').textContent = `${Math.round(prefecto.susp)}%`;
    if (prefecto.susp >= 100) {
      prefecto.susp = 0; state.cargo = 0; state.money = Math.max(0, state.money - 90);
      audio.setMode('chill'); updateHUD();
      showToast("🚨 ¡Moto Moto te decomisó la mercancía y te multó con -$90!", "#ef476f");
    }
  }

  // ==================== IA DE JEFES (FER, HULK RUDOLF EN 3 FASES, OVNI) Y QTE ====================
  const activeDemon = state.inHell && hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 13;
  if ((bully && bully.active) || (hulkBoss && hulkBoss.active) || state.ufoActive || activeDemon) {
    qte.cooldown -= dt;
    if (qte.cooldown <= 0 && !qte.active) {
      qte.cooldown = 4.6;
      const tgt = (bully && bully.active) ? bully : ((hulkBoss && hulkBoss.active) ? hulkBoss : (state.ufoActive ? ufoBoss : hellDemon));
      triggerQTE(tgt);
    }
  }
  if (qte.active && qte.targetEntity) {
    qte.timer -= dt;
    const baseP = qte.targetEntity.pos || qte.targetEntity.position;
    const yOff = state.ufoActive ? 0 : (hulkBoss && hulkBoss.active ? 3.2 : 2.1);
    const proj = baseP.clone().add(new THREE.Vector3(0, yOff, 0)).project(camera);
    const qEl = document.getElementById('qte-overlay');
    if (proj.z > 1) qEl.style.display = 'none';
    else {
      qEl.style.display = 'flex';
      qEl.style.left = `${(proj.x * 0.5 + 0.5) * window.innerWidth}px`;
      qEl.style.top = `${(-proj.y * 0.5 + 0.5) * window.innerHeight}px`;
      document.getElementById('qte-ring').style.transform = `scale(${0.52 + (qte.timer / qte.maxTime) * 0.68})`;
    }
    if (qte.timer <= 0) resolveQTE(false);
  }

  // IA de Fer (El Bully de 6to)
  if (bully && bully.active) {
    const toP = new THREE.Vector3(player.pos.x - bully.pos.x, 0, player.pos.z - bully.pos.z), d = toP.length();
    bully.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);
    const bSpd = (bully.enraged ? 7.0 : 5.8) * DIFFICULTY.enemySpdMult;
    if (d > 2.3) {
      moveWithSlide(bully.pos, (toP.x / d) * bSpd * enemyDt, (toP.z / d) * bSpd * enemyDt, 0.6);
      bully.mesh.walkPhase += enemyDt * 9;
      const sw = Math.sin(bully.mesh.walkPhase) * 0.55; bully.mesh.leftLeg.rotation.x = sw; bully.mesh.rightLeg.rotation.x = -sw;
    }
    bully.timer -= enemyDt;
    if (bully.timer <= 0) {
      bully.timer = bully.enraged ? 1.15 : 1.45;
      if (d < 3.0) damagePlayer(Math.round((bully.enraged ? 24 : 18) * DIFFICULTY.enemyDmgMult));
      else if (bully.enraged && d < 12) {
        audio.playShockwave();
        spawnParticles(bully.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 18, 0xff5400, 7, 2, 0.5, 0.2);
        if (player.pos.y < 0.8 && player.dashTimer <= 0) damagePlayer(Math.round(18 * DIFFICULTY.enemyDmgMult));
      } else spawnEnemyProjectile(bully.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 21, 0xff6b2b, 14, 0.36);
    }
    bully.mesh.root.position.copy(bully.pos);
  }

  // IA Dinámica de 3 Fases de HULK RUDOLF
  if (hulkBoss && hulkBoss.active) {
    const toP = new THREE.Vector3(player.pos.x - hulkBoss.pos.x, 0, player.pos.z - hulkBoss.pos.z), d = toP.length();
    hulkBoss.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);

    if (hulkBoss.slamState === 'leap') {
      hulkBoss.slamTimer -= enemyDt;
      const progress = 1 - Math.max(0, hulkBoss.slamTimer / 1.15);
      hulkBoss.pos.lerp(hulkBoss.slamTarget, enemyDt * 2.8);
      hulkBoss.pos.y = Math.sin(progress * Math.PI) * 9.5;
      if (hulkSlamZone) hulkSlamZone.scale.setScalar(0.85 + Math.sin(elapsed * 18) * 0.12);
      if (hulkBoss.slamTimer <= 0) {
        hulkBoss.slamState = 'idle'; hulkBoss.pos.y = 0;
        if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
        shakeTimer = 0.5; audio.playShockwave();
        if (typeof spawnCineRing === 'function') spawnCineRing(hulkBoss.pos.x, 0.35, hulkBoss.pos.z, 0x70e000, 14, 22);
        spawnParticles(hulkBoss.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 30, 0x70e000, 9, 5, 0.7, 0.26);
        if (player.pos.distanceTo(hulkBoss.pos) < 7.2 && player.pos.y < 1.3 && player.dashTimer <= 0) {
          damagePlayer(Math.round(28 * DIFFICULTY.enemyDmgMult));
        }
      }
    } else {
      const hSpd = (hulkBoss.phase === 3 ? 6.8 : (hulkBoss.phase === 2 ? 5.9 : 5.0)) * DIFFICULTY.enemySpdMult;
      if (d > 2.8) {
        moveWithSlide(hulkBoss.pos, (toP.x / d) * hSpd * enemyDt, (toP.z / d) * hSpd * enemyDt, 0.85);
        hulkBoss.mesh.walkPhase += enemyDt * 7.5;
        const sw = Math.sin(hulkBoss.mesh.walkPhase) * 0.55; hulkBoss.mesh.leftLeg.rotation.x = sw; hulkBoss.mesh.rightLeg.rotation.x = -sw;
      }
      hulkBoss.timer -= enemyDt;
      if (hulkBoss.timer <= 0) {
        hulkBoss.timer = hulkBoss.phase === 3 ? 1.15 : (hulkBoss.phase === 2 ? 1.4 : 1.65);
        if (d < 3.6) {
          damagePlayer(Math.round((hulkBoss.phase === 3 ? 28 : 22) * DIFFICULTY.enemyDmgMult));
          shakeTimer = 0.28;
        } else if (hulkBoss.phase >= 2 && Math.random() < 0.48) {
          hulkBoss.slamState = 'leap'; hulkBoss.slamTimer = 1.15;
          hulkBoss.slamTarget = player.pos.clone(); hulkBoss.slamTarget.y = 0;
          if (hulkSlamZone) scene.remove(hulkSlamZone);
          hulkSlamZone = new THREE.Mesh(
            new THREE.RingGeometry(1.2, 6.8, 24),
            new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
          );
          hulkSlamZone.rotation.x = -Math.PI / 2;
          hulkSlamZone.position.set(hulkBoss.slamTarget.x, 0.14, hulkBoss.slamTarget.z);
          scene.add(hulkSlamZone);
          if (audio.playGammaRoar) audio.playGammaRoar();
        } else {
          const orig = hulkBoss.pos.clone().add(new THREE.Vector3(0, 2.5, 0));
          spawnEnemyProjectile(orig, 21, 0x70e000, 16, 0.48, 0);
          if (hulkBoss.phase >= 2) {
            spawnEnemyProjectile(orig, 20, 0x38b000, 14, 0.42, 0.24);
            spawnEnemyProjectile(orig, 20, 0x38b000, 14, 0.42, -0.24);
          }
        }
      }
    }
    hulkBoss.mesh.root.position.copy(hulkBoss.pos);
  }

  gammaMinions.forEach(m => {
    const toP = new THREE.Vector3(player.pos.x - m.pos.x, 0, player.pos.z - m.pos.z), d = toP.length();
    m.mesh.rotation.y += dt * 3;
    if (d > 1.5) { m.pos.x += (toP.x / d) * 5.0 * enemyDt; m.pos.z += (toP.z / d) * 5.0 * enemyDt; }
    m.mesh.position.set(m.pos.x, 0.65 + Math.abs(Math.sin(elapsed * 6)) * 0.45, m.pos.z);
    m.atkCD -= enemyDt;
    if (d < 1.9 && m.atkCD <= 0) { m.atkCD = 1.4; damagePlayer(14); }
  });

  // Carrera por la Paz
  if (state.raceActive && raceRingMesh) {
    state.raceTimer -= dt; raceRingMesh.rotation.y += dt * 3.2;
    document.getElementById('race-timer').textContent = `${Math.max(0, state.raceTimer).toFixed(1)}s`;
    if (player.pos.distanceTo(raceRingMesh.position) < 3.0) {
      state.raceIdx++; audio.playCheckpoint();
      spawnParticles(raceRingMesh.position.clone(), 16, 0xff4d8d, 5, 4, 0.5, 0.18);
      if (state.raceIdx >= RACE_COORDS.length) {
        state.raceActive = false; state.raceDone = true; raceRingMesh.visible = false;
        document.getElementById('race-hud').classList.remove('active');
        audio.setMode('chill'); audio.playFanfare(); state.money += 350; state.rep += 40; gainXP(130);
        unlockEgg('peacerace', 'Campeón Carrera por la Paz', '¡Completaste los 10 aros del Ajolote Rosa! +$350 y +40 Rep.');
        updateHUD();
      } else {
        const [nx, nz] = RACE_COORDS[state.raceIdx];
        raceRingMesh.position.set(nx, 2.2, nz);
        document.getElementById('race-status').textContent = `Aros cruzados: ${state.raceIdx} / 10 — ¡Sigue así!`;
      }
    } else if (state.raceTimer <= 0) {
      state.raceActive = false; raceRingMesh.visible = false;
      document.getElementById('race-hud').classList.remove('active'); audio.setMode('chill');
      showToast("⏱️ Se acabó el tiempo de la Carrera por la Paz.", "#ef476f");
    }
  }

  // OVNI Jefe
  if (state.ufoActive) {
    ufoBoss.position.x = 2 + Math.sin(elapsed * 0.95) * 18;
    ufoBoss.position.z = 14 + Math.cos(elapsed * 0.75) * 14;
    ufoBoss.rotation.y += enemyDt * 2.5;
    if (ufoShieldMesh && ufoShieldMesh.visible) ufoShieldMesh.rotation.y -= enemyDt * 1.8;
    if (Math.random() < (state.ufoPhase === 2 ? 0.042 : 0.028)) {
      spawnEnemyProjectile(ufoBoss.position.clone().add(new THREE.Vector3(0, -1.5, 0)), 20, 0xff4d8d, 15);
    }
    ufoDrones.forEach(d => {
      d.angle += enemyDt * 1.5;
      d.mesh.position.set(ufoBoss.position.x + Math.cos(d.angle) * 12, ufoBoss.position.y - 4 + Math.sin(elapsed * 3 + d.angle) * 1.5, ufoBoss.position.z + Math.sin(d.angle) * 12);
      d.mesh.lookAt(player.pos);
      d.fireTimer -= enemyDt;
      if (d.fireTimer <= 0) { d.fireTimer = 2.0; spawnEnemyProjectile(d.mesh.position.clone(), 18, 0x4cc9f0, 12); }
    });
  }

  // Firulais AI
  if (firulais) {
    if (firulais.petCooldown > 0) firulais.petCooldown -= dt;
    firulais.tail.rotation.z = Math.sin(elapsed * (firulais.following ? 14 : 7)) * 0.45;
    if (firulais.tag) firulais.tag.lookAt(camera.position);
    if (firulais.following && !state.inHell && !state.inCar) {
      const dx = player.pos.x - firulais.pos.x, dz = player.pos.z - firulais.pos.z, d = Math.hypot(dx, dz);
      if (d > 2.6) {
        moveWithSlide(firulais.pos, (dx / d) * 6.4 * dt, (dz / d) * 6.4 * dt, 0.35);
        firulais.pos.y = getFloorHeight(firulais.pos.x, firulais.pos.z, firulais.pos.y);
        firulais.mesh.rotation.y = Math.atan2(dx, dz);
      }
      firulais.mesh.position.copy(firulais.pos);
    }
  }

  // Zonas y Baliza 3D
  const zName = detectZone(player.pos.x, player.pos.y, player.pos.z);
  if (zName !== state.currentZone) {
    state.currentZone = zName;
    document.getElementById('hud-zone').textContent = zName;
    const zb = document.getElementById('zone-banner');
    zb.textContent = zName; zb.classList.add('show');
    clearTimeout(zb._t); zb._t = setTimeout(() => zb.classList.remove('show'), 2200);
  }
  const obj = getActiveObjective();
  if (obj && objectiveBeacon) {
    objectiveBeacon.position.set(obj.pos.x, 14, obj.pos.z);
    objectiveBeacon.material.color.setHex(obj.color);
    document.getElementById('quest-dist').textContent = `Objetivo a ${Math.round(player.pos.distanceTo(obj.pos))}m`;
  }

  // Rescate de Emergencia Lab 102
  if (state.explosionActive) {
    state.explosionTimer -= dt;
    document.getElementById('em-timer').textContent = `${Math.max(0, state.explosionTimer).toFixed(1)}s`;
    victims.forEach(v => {
      if (v.tag) v.tag.lookAt(camera.position);
      if (v.following && !v.rescued) {
        const dx = player.pos.x - v.pos.x, dz = player.pos.z - v.pos.z, d = Math.hypot(dx, dz);
        if (d > 2.0) { v.pos.x += (dx / d) * 7.2 * dt; v.pos.z += (dz / d) * 7.2 * dt; v.mesh.root.position.copy(v.pos); }
        if (v.pos.distanceTo(new THREE.Vector3(2, 0, 14)) < 8.0) {
          v.rescued = true; v.following = false; state.rescuedCount++;
          document.getElementById('em-status').textContent = `Rescatados: ${state.rescuedCount} / 3 — Llévalos bajo el Gran Domo`;
          audio.playFanfare(); showToast(`✅ ¡Rescatado (${state.rescuedCount}/3)!`, "#06d6a0");
        }
      }
    });
    if (state.rescuedCount >= 3 || state.explosionTimer <= 0) {
      state.explosionActive = false; state.explosionDone = true;
      document.getElementById('emergency-hud').classList.remove('active');
      audio.setMode('chill');
      if (state.rescuedCount >= 3) {
        state.money += 350; state.rep += 40; gainXP(120); updateHUD();
        showToast("🏆 ¡RESCATE COMPLETADO! +$350 y +40 Rep", "#06d6a0");
      } else showToast("⏱️ Los bomberos terminaron de apagar el incendio.", "#f77f00");
    }
  }

  // Cámara (Auto, 1ra persona o 3ra persona con ajuste en interiores)
  if (shakeTimer > 0) shakeTimer -= dt;
  const shk = shakeTimer > 0 ? (Math.random() - 0.5) * 0.28 : 0;
  if (state.inCar && playerCar) {
    const behind = new THREE.Vector3(-Math.sin(playerCar.rotY), 0, -Math.cos(playerCar.rotY));
    const desired = playerCar.pos.clone().addScaledVector(behind, 9.5).add(new THREE.Vector3(shk, 4.4 + shk, 0));
    camera.position.lerp(desired, Math.min(1, 8 * dt));
    camera.lookAt(playerCar.pos.x, playerCar.pos.y + 1.5, playerCar.pos.z);
  } else if (state.firstPerson) {
    const eye = new THREE.Vector3(player.pos.x + shk, player.pos.y + 1.65 + shk, player.pos.z);
    camera.position.copy(eye);
    camera.lookAt(eye.x - Math.sin(camYaw) * Math.cos(camPitch) * 8, eye.y - Math.sin(camPitch) * 8, eye.z - Math.cos(camYaw) * Math.cos(camPitch) * 8);
  } else {
    const isIndoors = floorH > 0.1 && floorH < 0.25 && player.pos.y < 1.0 && !state.inHell;
    const effDist = isIndoors ? Math.min(camDist, 4.4) : camDist;
    const effPitch = isIndoors ? Math.min(camPitch, 0.24) : camPitch;
    const camTgt = new THREE.Vector3(player.pos.x + shk, player.pos.y + 1.55 + shk, player.pos.z);
    const cx = camTgt.x + Math.sin(camYaw) * Math.cos(effPitch) * effDist;
    const cy = camTgt.y + Math.sin(effPitch) * effDist;
    const cz = camTgt.z + Math.cos(camYaw) * Math.cos(effPitch) * effDist;
    camera.position.lerp(new THREE.Vector3(cx, Math.max(floorH + 0.85, cy), cz), Math.min(1, 14 * dt));
    camera.lookAt(camTgt);
  }

  // Detección de Proximidad (E)
  nearest = null;
  let minD = 4.2;
  function offerNear(d, radius, data) { if (d < radius && d < minD) { minD = d; nearest = data; } }

  if (!state.inCar) {
    npcs.forEach(n => {
      if (n.tag) n.tag.lookAt(camera.position);
      if (n.isBullyNpc && bully.active) return;
      if (n.isHulkNpc && ((hulkBoss && hulkBoss.active) || state.hulkDefeated)) return;
      const d = player.pos.distanceTo(n.pos);
      if (!n.isSquadAI && n.mesh) {
        n.mesh.upper.position.y = 0.78 + Math.sin(elapsed * 2.3 + n.pos.x) * 0.03;
        if (d < 6.5) {
          const ang = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
          n.mesh.root.rotation.y += (ang - n.mesh.root.rotation.y) * Math.min(1, 6 * dt);
          n.mesh.rightArm.rotation.x = -2.2 + Math.sin(elapsed * 10) * 0.25;
        } else n.mesh.rightArm.rotation.x *= 0.85;
      }
      offerNear(d, 3.7, { type: 'npc', ref: n, label: `💬 Interactuar: ${n.name}` });
    });

    if (state.inHell) {
      hellSouls.forEach(s => { if (!s.collected) offerNear(player.pos.distanceTo(s.pos), 2.8, { type: 'hell_soul', ref: s, label: '📜 Recoger Boleta Perdida (E)' }); });
      if (hellPortalReturn) offerNear(player.pos.distanceTo(hellPortalReturn.position), 3.2, { type: 'hell_exit', label: '🌀 Volver al CBTIS 011 (E)' });
    } else {
      if (playerCar) {
        if (playerCar.tag) playerCar.tag.lookAt(camera.position);
        offerNear(player.pos.distanceTo(playerCar.pos), 4.0, { type: 'car', label: '🏎️ Subir al Auto Deportivo / Persecución (E)' });
      }
      if (lalaRingItem && lalaRingItem.mesh.visible && !state.alonsoRingFound) {
        offerNear(player.pos.distanceTo(lalaRingItem.pos), 3.0, { type: 'lala_ring', label: '💡 Recoger Aro de Luz de Lala (E)' });
      }
      if (dishAntenna) offerNear(player.pos.distanceTo(dishAntenna.position), 3.6, { type: 'antenna', label: '📡 Decodificar Antena Parabólica (E)' });
      buyers.forEach(b => { if (b.tag) b.tag.lookAt(camera.position); offerNear(player.pos.distanceTo(b.pos), 2.8, { type: 'buyer', label: '💵 Vender Mercancía Clandestina' }); });
      victims.forEach(v => { if (!v.rescued && !v.following) offerNear(player.pos.distanceTo(v.pos), 2.8, { type: 'victim', ref: v, label: '🆘 Rescatar Atrapado' }); });
      suspectQueue.forEach(sb => { if (!sb.checked) offerNear(player.pos.distanceTo(sb.pos), 2.6, { type: 'suspect_bag', ref: sb, label: '🎒 Revisar Mochila en Fila (E)' }); });
      pranks.forEach(pr => {
        if (pr.tag) pr.tag.lookAt(camera.position);
        if (!state.travesurasUnlocked || pr.done || !pr.mesh.visible) return;
        offerNear(player.pos.distanceTo(pr.pos), 2.6, { type: 'prank', ref: pr, label: `🎭 Travesura: ${pr.label}` });
      });
      hoopSpots.forEach(hp => offerNear(player.pos.distanceTo(hp), 3.2, { type: 'hoop', ref: hp, label: '🏀 Tirar a Canasta (E)' }));
      if (volleyState) offerNear(player.pos.distanceTo(volleyState.center), 6.2, { type: 'volley', label: '🏐 Rematar con Bush, Isy y Shimuur (E)' });
      offerNear(player.pos.distanceTo(new THREE.Vector3(19, 0, 129)), 4.6, { type: 'plaza_pizza', label: "🍕 Comprar Hot-N-Ready en Little Caesar's ($70)" });
      offerNear(player.pos.distanceTo(new THREE.Vector3(-28, 0, 129)), 4.6, { type: 'plaza_mandadito', label: '⚡ Comprar Combo en El Mandadito ($65)' });
      if (state.pizzaBoxCarried) offerNear(player.pos.distanceTo(new THREE.Vector3(2, 0, 14)), 6.5, { type: 'deliver_pizza', label: '🎉 Entregar Pizza al Convivio bajo el Domo (E)' });
      if (!state.backpackOpActive) offerNear(player.pos.distanceTo(backpackArchPos), 3.6, { type: 'backpack_arch', label: '🎒 Iniciar Operación Mochila (E)' });
      if (hellPortalCampus) offerNear(player.pos.distanceTo(hellPortalCampus.position), 3.2, { type: 'hell_enter', label: '🔥 Entrar al Portal del Infierno (E)' });
      if (firulais) offerNear(player.pos.distanceTo(firulais.pos), 2.8, { type: 'firulais', label: '🐶 Acariciar a Firulais (E)' });
      if (cosmicCore) offerNear(player.pos.distanceTo(cosmicCore.position), 2.8, { type: 'core', label: '⚡ Absorber Núcleo Cósmico (Superpoder)' });
      if (throneGroup) offerNear(player.pos.distanceTo(throneGroup.position), 2.8, { type: 'throne', label: '👑 Sentarse en Sillón Reclinable Místico' });
      if (roosterMesh) offerNear(player.pos.distanceTo(roosterMesh.position), 2.8, { type: 'rooster', label: '🐓 Acariciar al Gallito Supremo' });
      if (portalRing) offerNear(player.pos.distanceTo(portalRing.position), 2.8, { type: 'portal', label: '🌀 Cruzar Portal Dimensional' });
      if (!kaijuAxolotl.visible) offerNear(player.pos.distanceTo(new THREE.Vector3(-51, 0, 24)), 3.5, { type: 'kaiju', label: '🦎 Invocar Ajolote Kaiju Gigante' });
    }
  }

  const pr = document.getElementById('interact-prompt');
  if (state.inCar && !isDialogueOpen) {
    document.getElementById('prompt-text').textContent = 'Bajar del Auto Deportivo';
    pr.style.display = 'flex';
  } else if (nearest && !isDialogueOpen && !pool.open) {
    document.getElementById('prompt-text').textContent = nearest.label;
    pr.style.display = 'flex';
  } else pr.style.display = 'none';

  drawMinimap();
  renderer.render(scene, camera);
}

// ==================== 22. UI EVENTS & BOOT ====================
document.querySelectorAll('.char-card').forEach(c => c.addEventListener('click', () => {
  const cid = parseInt(c.dataset.char, 10);
  if (cid === 3 && state.rudolfInfected) {
    showToast("☢️ Rudolf está mutado en Hulk en el Lab 102. Elige a Jesús, Alonso o Frank para rescatarlo.", "#70e000");
    return;
  }
  document.querySelectorAll('.char-card').forEach(x => x.classList.remove('selected'));
  c.classList.add('selected'); state.charId = cid;
}));
document.getElementById('btn-start-game').addEventListener('click', () => {
  audio.init(); state.started = true; spawnSquad(state.charId);
  document.getElementById('start-modal').classList.add('hidden');
  playIntroCinematic();
});
document.querySelectorAll('[data-switch]').forEach(b => b.addEventListener('click', () => {
  audio.init(); spawnSquad(parseInt(b.dataset.switch, 10));
}));
document.querySelectorAll('.wep-slot').forEach(s => s.addEventListener('click', () => equipWeapon(parseInt(s.dataset.wep, 10))));
document.getElementById('btn-shop').addEventListener('click', openShop);
document.getElementById('btn-close-shop').addEventListener('click', () => document.getElementById('shop-modal').classList.remove('open'));
document.getElementById('btn-journal').addEventListener('click', openJournal);
document.getElementById('btn-close-journal').addEventListener('click', () => document.getElementById('journal-modal').classList.remove('open'));
document.getElementById('btn-weather').addEventListener('click', () => setWeather(weatherMode + 1));
document.getElementById('btn-cam').addEventListener('click', toggleCamMode);
document.getElementById('btn-photo').addEventListener('click', togglePhotoMode);
document.getElementById('btn-unstuck').addEventListener('click', unstuckPlayer);
document.getElementById('quest-toggle').addEventListener('click', () => {
  const qc = document.getElementById('quest-card');
  qc.classList.toggle('collapsed');
  document.getElementById('quest-arrow').textContent = qc.classList.contains('collapsed') ? '▸' : '▾';
});
document.getElementById('btn-music').addEventListener('click', e => { audio.init(); audio.muted = !audio.muted; e.target.textContent = audio.muted ? '🔇' : '🔊'; });
document.getElementById('btn-help').addEventListener('click', () => document.getElementById('help-modal').classList.add('open'));
document.getElementById('btn-close-help').addEventListener('click', () => document.getElementById('help-modal').classList.remove('open'));
document.getElementById('btn-skip-cine').addEventListener('click', endCinematic);
document.getElementById('btn-end-continue').addEventListener('click', () => document.getElementById('ending-modal').classList.remove('open'));
document.getElementById('btn-end-replay').addEventListener('click', () => location.reload());
document.getElementById('minimap-box').addEventListener('click', () => document.getElementById('minimap-box').classList.toggle('expanded'));

document.getElementById('mob-jump').addEventListener('click', triggerJump);
document.getElementById('mob-act').addEventListener('click', triggerInteract);
document.getElementById('mob-dash').addEventListener('click', triggerDash);
document.getElementById('mob-atk').addEventListener('click', fireWeapon);
document.getElementById('mob-ray').addEventListener('click', fireSuperLaser);
document.getElementById('mob-emote').addEventListener('click', triggerEmote);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.onload = () => {
  buildCampus();
  setWeather(0);
  initWorldNPCs();
  initExtraSystems();
  spawnSquad(0);
  animate();
};