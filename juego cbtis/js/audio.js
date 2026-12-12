// ==================== 1. PROCEDURAL DYNAMIC AUDIO ENGINE ====================
class CaosAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.mode = 'chill';
    this.step = 0;
    this.timer = null;
    this.labels = {
      chill: 'Exploración Chill (Lo-Fi)',
      stealth: 'Operación Mochila / Sigilo',
      alert: '¡PERSECUCIÓN DE MOTO MOTO!',
      boss: 'COMBATE ÉPICO (QTE)',
      fire: '¡ALARMA DE INCENDIO EN LAB 102!',
      hell: '🔥 EL INFRAMUNDO DEL 011',
      ufo: 'INVASIÓN / RITUAL CÓSMICO',
      victory: 'Leyendas del CBTIS 011'
    };
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.timer) this.loop();
  }
  setMode(m) {
    if (this.mode === m) return;
    this.mode = m;
    document.getElementById('hud-track').textContent = this.labels[m] || m;
  }
  tone(f1, f2, dur, type = 'sine', vol = 0.06, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f1), now);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  loop() {
    const tick = () => {
      let ms = 440;
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        const s = this.step;
        if (this.mode === 'chill') {
          ms = 460;
          const chords = [[174.6,220,261.6],[164.8,196,246.9],[146.8,174.6,220],[130.8,164.8,196]];
          if (s % 4 === 0) {
            const c = chords[(s / 4) % 4];
            c.forEach((f, i) => this.tone(f, f, 1.4, 'triangle', 0.015, i * 0.04));
            this.tone(c[0] * 0.5, c[0] * 0.5, 1.2, 'sine', 0.024);
          }
          const mel = [523.2, 0, 659.2, 587.3, 440, 0, 392, 523.2];
          if (mel[s % 8]) this.tone(mel[s % 8], mel[s % 8], 0.34, 'sine', 0.016);
        } else if (this.mode === 'stealth' || this.mode === 'alert') {
          ms = this.mode === 'alert' ? 180 : 290;
          const b = [110, 110, 130.8, 123.5, 110, 98, 103.8, 123.5];
          this.tone(b[s % 8], b[s % 8] * 0.96, 0.16, 'triangle', 0.045);
          if (this.mode === 'alert' && s % 2 === 0) this.tone(780, 960, 0.12, 'sawtooth', 0.025);
        } else if (this.mode === 'boss') {
          ms = 195;
          const r = [110, 110, 146.8, 110, 164.8, 146.8, 130.8, 98];
          this.tone(r[s % 8], r[s % 8], 0.17, 'sawtooth', 0.04);
          if (s % 2 === 0) this.tone(85, 40, 0.09, 'sine', 0.06);
        } else if (this.mode === 'hell') {
          ms = 220;
          const hNotes = [82.4, 87.3, 110, 82.4, 73.4, 82.4, 98, 65.4];
          this.tone(hNotes[s % 8], hNotes[s % 8] * 0.92, 0.2, 'sawtooth', 0.045);
          if (s % 4 === 0) this.tone(55, 36, 0.35, 'triangle', 0.07);
        } else if (this.mode === 'fire') {
          ms = 240;
          if (s % 2 === 0) this.tone(920, 640, 0.2, 'square', 0.032);
          this.tone(130.8, 110, 0.2, 'sawtooth', 0.03);
        } else if (this.mode === 'ufo') {
          ms = 340;
          const th = 560 + Math.sin(s * 0.9) * 210;
          this.tone(th, th + 70, 0.3, 'sine', 0.026);
          if (s % 2 === 0) this.tone(110, 146.8, 0.25, 'sawtooth', 0.03);
        } else if (this.mode === 'victory') {
          ms = 320;
          const fan = [523.2, 659.2, 784, 1046.5, 784, 1046.5, 1318.5, 1046.5];
          this.tone(fan[s % 8], fan[s % 8], 0.26, 'triangle', 0.03);
        }
        this.step++;
      }
      this.timer = setTimeout(tick, ms);
    };
    tick();
  }
  playStep() { this.tone(95 + Math.random() * 20, 42, 0.048, 'triangle', 0.028); }
  playJump(dbl = false) { this.tone(dbl ? 320 : 210, dbl ? 680 : 440, 0.14, 'sine', 0.065); }
  playDash() { this.tone(240, 580, 0.11, 'triangle', 0.055); }
  playHit(heavy = false) { this.tone(heavy ? 135 : 190, 45, heavy ? 0.18 : 0.1, 'sawtooth', heavy ? 0.09 : 0.065); }
  playCrit() { [440, 880, 1320, 1760].forEach((f, i) => this.tone(f, f * 1.1, 0.22, 'sawtooth', 0.08, i * 0.03)); }
  playSlingshot() { this.tone(620, 280, 0.11, 'triangle', 0.065); }
  playBlaster() { this.tone(1180, 220, 0.16, 'sawtooth', 0.075); }
  playLaserBeam() { this.tone(320, 960, 0.45, 'sawtooth', 0.08); this.tone(160, 480, 0.45, 'sine', 0.07); }
  playExplosion() { this.tone(140, 32, 0.55, 'sawtooth', 0.12); this.tone(90, 28, 0.6, 'square', 0.09); }
  playMoney() { [784, 1046.5].forEach((f, i) => this.tone(f, f, 0.15, 'triangle', 0.075, i * 0.06)); }
  playVoice(p = 400, t = 'triangle') { const f = p * (0.93 + Math.random() * 0.14); this.tone(f, f * 1.04, 0.05, t, 0.038); }
  playClick() { this.tone(540, 720, 0.06, 'sine', 0.045); }
  playFanfare() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.25, 'triangle', 0.08, i * 0.07)); }
  playRooster() { this.tone(620, 880, 0.15, 'sawtooth', 0.055); this.tone(880, 740, 0.16, 'sawtooth', 0.055, 0.17); this.tone(740, 1100, 0.34, 'sawtooth', 0.06, 0.35); }
  playPrank() { this.tone(180, 920, 0.22, 'sine', 0.06); this.tone(920, 140, 0.26, 'triangle', 0.05, 0.08); }
  playWrong() { this.tone(260, 140, 0.22, 'sawtooth', 0.055); }
  playCorrect() { [392, 523.2, 659.2].forEach((f, i) => this.tone(f, f, 0.18, 'triangle', 0.06, i * 0.08)); }
  playBark() { this.tone(360, 520, 0.09, 'sawtooth', 0.05); this.tone(380, 480, 0.1, 'sawtooth', 0.05, 0.13); }
  playVolley() { this.tone(240, 420, 0.12, 'triangle', 0.065); }
  playPortal() { [220, 330, 495, 660].forEach((f, i) => this.tone(f, f * 1.25, 0.25, 'sine', 0.06, i * 0.05)); }
  playChrono() { [880, 660, 440, 330].forEach((f, i) => this.tone(f, f * 0.85, 0.24, 'sine', 0.06, i * 0.06)); }
  playShockwave() { this.tone(160, 45, 0.45, 'sawtooth', 0.1); this.tone(320, 90, 0.35, 'triangle', 0.08); }
  playCheckpoint() { [587.3, 880].forEach((f, i) => this.tone(f, f * 1.05, 0.14, 'triangle', 0.07, i * 0.05)); }
}
const audio = new CaosAudio();

// ==================== ESTADO GLOBAL COMPARTIDO ====================
const state = {
  started: false,
  charId: 0,
  money: 150,
  xp: 0,
  level: 1,
  rep: 0,
  hp: 100,
  maxHp: 100,
  shield: 0,
  cargo: 0,
  cargoSoldTotal: 0,
  baskets: 0,
  volleyHits: 0,
  eggs: new Set(),
  roosterClicks: 0,
  superPower: false,
  pyroKit: false,
  doubleBag: false,
  chronoUnlocked: false,
  chronoTimer: 0,
  hellAura: false,
  inHell: false,
  hellQuestStarted: false,
  hellQuestDone: false,
  hellSoulsFound: 0,
  hellImpsDefeated: 0,
  weapons: [true, false, false, false, false],
  curWeapon: 0,
  bullyDefeated: false,
  ufoActive: false,
  ufoHp: 450,
  ufoMaxHp: 450,
  ufoPhase: 1,
  ufoDronesSpawned: false,
  explosionDone: false,
  explosionActive: false,
  explosionTimer: 60,
  rescuedCount: 0,
  playTime: 0,
  travesurasUnlocked: false,
  pranksDone: 0,
  pranksTotal: 5,
  philoStep: 0,
  philoDone: false,
  combo: 0,
  comboTimer: 0,
  firstPerson: false,
  photoMode: false,
  currentZone: '',
  backpackOpActive: false,
  backpackOpMode: 'inspect',
  backpackOpTimer: 45,
  backpackInspected: 0,
  pizzaBoxCarried: false,
  frankQuestDone: false,
  alonsoQuestDone: false,
  raceActive: false,
  raceTimer: 55,
  raceIdx: 0,
  raceDone: false,
  storyClues: new Set(),
  roqueChessSolved: false,
  storyResolved: false
};

const player = {
  mesh: null, pos: new THREE.Vector3(0, 0, 88), velX: 0, velZ: 0, velY: 0,
  onGround: true, coyote: 0, jumpsUsed: 0, rotY: Math.PI,
  dashTimer: 0, dashEnergy: 100, invuln: 0, atkTimer: 0, atkComboStep: 0, atkResetTimer: 0,
  shootRecoil: 0, celebrateTimer: 0, hurtTimer: 0, flipAngle: 0,
  emoteTimer: 0, panicTimer: 0, energyDrinkTimer: 0, squashY: 1, stepTimer: 0
};

const qte = { active: false, timer: 0, maxTime: 1.05, cooldown: 3.5, targetEntity: null };
let npcs = [], squadAI = [], buyers = [], victims = [], prefecto = null, bully = null;
let pranks = [], ufoDrones = [], enemyProjectiles = [], activeBall = null, suspectQueue = [];
let hitstop = 0, slowMo = 0, shakeTimer = 0;