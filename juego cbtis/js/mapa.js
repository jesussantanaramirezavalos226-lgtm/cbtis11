// ==================== 3. THREE.JS SCENE, LIGHTING & 5 WEATHERS ====================
const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputEncoding = THREE.sRGBEncoding;

const maxAniso = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 720);

const hemiLight = new THREE.HemisphereLight(0xfff6e5, 0x8d7765, 0.8);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.25);
sunLight.position.set(85, 120, 75);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048; sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 380;
const sD = 165;
sunLight.shadow.camera.left = -sD; sunLight.shadow.camera.right = sD;
sunLight.shadow.camera.top = sD; sunLight.shadow.camera.bottom = -sD;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const skyUniforms = {
  topColor: { value: new THREE.Color(0x2b7de9) },
  bottomColor: { value: new THREE.Color(0xc4e5ff) },
  aurora: { value: 0.0 },
  time: { value: 0.0 }
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(480, 24, 16),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform vec3 topColor, bottomColor; uniform float aurora, time; varying vec3 vW;
      void main(){
        float h = normalize(vW).y;
        vec3 col = mix(bottomColor, topColor, pow(max(h,0.0), 0.55));
        if(aurora > 0.01 && h > 0.05){
          float w = sin(vW.x*0.025 + time*2.0) * cos(vW.z*0.02 - time*1.4);
          vec3 aC = mix(vec3(0.05,0.95,0.65), vec3(0.78,0.25,0.98), 0.5+0.5*w);
          col = mix(col, aC, aurora * 0.65 * smoothstep(0.05, 0.5, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }`
  })
);
scene.add(skyDome);

const starPos = [];
for (let i = 0; i < 420; i++) {
  const th = Math.random() * Math.PI * 2, ph = Math.acos(0.15 + Math.random() * 0.85);
  starPos.push(410 * Math.sin(ph) * Math.cos(th), 410 * Math.cos(ph), 410 * Math.sin(ph) * Math.sin(th));
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const starsMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.3, transparent: true, opacity: 0 }));
scene.add(starsMesh);

const weatherGeo = new THREE.BufferGeometry();
const weatherCount = 900;
const wPositions = new Float32Array(weatherCount * 3);
for (let i = 0; i < weatherCount; i++) {
  wPositions[i * 3] = (Math.random() - 0.5) * 190;
  wPositions[i * 3 + 1] = Math.random() * 45;
  wPositions[i * 3 + 2] = (Math.random() - 0.5) * 210 + 15;
}
weatherGeo.setAttribute('position', new THREE.BufferAttribute(wPositions, 3));
const weatherMat = new THREE.PointsMaterial({ color: 0x90e0ef, size: 0.35, transparent: true, opacity: 0 });
const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
scene.add(weatherPoints);

const warmLights = [], lampBulbs = [], puddles = [];
let weatherMode = 0;
const WEATHER_NAMES = ['☀️ Soleado', '🌇 Atardecer', '🌙 Noche', '⛈️ Lluvia', '🌪️ Arena Sonora'];

function setWeather(mode) {
  weatherMode = mode % 5;
  document.getElementById('btn-weather').textContent = WEATHER_NAMES[weatherMode];
  if (state.inHell) return;
  weatherMat.opacity = 0;
  puddles.forEach(p => p.visible = false);

  if (weatherMode === 0) {
    skyUniforms.topColor.value.setHex(0x2b7de9); skyUniforms.bottomColor.value.setHex(0xc4e5ff);
    scene.fog = new THREE.FogExp2(0xb8dcf5, 0.0017);
    sunLight.color.setHex(0xfff2d6); sunLight.intensity = 1.25; sunLight.position.set(85, 120, 75);
    hemiLight.color.setHex(0xfff7e8); hemiLight.groundColor.setHex(0x8d7765); hemiLight.intensity = 0.8;
    starsMesh.material.opacity = 0;
  } else if (weatherMode === 1) {
    skyUniforms.topColor.value.setHex(0x4a2c6b); skyUniforms.bottomColor.value.setHex(0xff8c5a);
    scene.fog = new THREE.FogExp2(0xd87c6e, 0.0023);
    sunLight.color.setHex(0xff944d); sunLight.intensity = 1.1; sunLight.position.set(-110, 32, 40);
    hemiLight.color.setHex(0xffb5a7); hemiLight.groundColor.setHex(0x3f2e4f); hemiLight.intensity = 0.58;
    starsMesh.material.opacity = 0.35;
  } else if (weatherMode === 2) {
    skyUniforms.topColor.value.setHex(0x0b1026); skyUniforms.bottomColor.value.setHex(0x1f284d);
    scene.fog = new THREE.FogExp2(0x151c38, 0.0028);
    sunLight.color.setHex(0x8fa8ff); sunLight.intensity = 0.45; sunLight.position.set(-60, 95, -50);
    hemiLight.color.setHex(0x5c72b8); hemiLight.groundColor.setHex(0x1b1829); hemiLight.intensity = 0.4;
    starsMesh.material.opacity = 0.95;
  } else if (weatherMode === 3) {
    skyUniforms.topColor.value.setHex(0x2b3440); skyUniforms.bottomColor.value.setHex(0x526070);
    scene.fog = new THREE.FogExp2(0x4a5568, 0.0044);
    sunLight.color.setHex(0xa0aec0); sunLight.intensity = 0.6;
    hemiLight.color.setHex(0x718096); hemiLight.groundColor.setHex(0x2d3748); hemiLight.intensity = 0.52;
    starsMesh.material.opacity = 0;
    weatherMat.color.setHex(0x90e0ef); weatherMat.size = 0.38; weatherMat.opacity = 0.78;
    puddles.forEach(p => p.visible = true);
  } else {
    skyUniforms.topColor.value.setHex(0xb5651d); skyUniforms.bottomColor.value.setHex(0xe09f5a);
    scene.fog = new THREE.FogExp2(0xd48c46, 0.0058);
    sunLight.color.setHex(0xffb703); sunLight.intensity = 0.85;
    hemiLight.color.setHex(0xf4a261); hemiLight.groundColor.setHex(0x8d5b3e); hemiLight.intensity = 0.56;
    starsMesh.material.opacity = 0;
    weatherMat.color.setHex(0xf4a261); weatherMat.size = 0.55; weatherMat.opacity = 0.82;
  }
  const nf = (weatherMode === 0 || weatherMode === 4) ? 0 : (weatherMode === 2 ? 1.8 : 1.2);
  warmLights.forEach(l => l.intensity = nf);
  lampBulbs.forEach(m => m.color.setHex(nf > 0 ? 0xffe8a3 : 0xdde2e8));
}

// ==================== 4. HIGH-RES ENHANCED PROCEDURAL TEXTURES ====================
function makeTex(w, h, fn, repX = 1, repY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(8, maxAniso);
  if (repX > 1 || repY > 1) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY); }
  return t;
}

const texConcrete = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#dad3c7'; ctx.fillRect(0, 0, w, h);
  const tiles = 2, sz = w / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const shade = (gx + gy) % 2 === 0 ? '#ddd7cc' : '#d2cabd';
      ctx.fillStyle = shade; ctx.fillRect(gx * sz + 3, gy * sz + 3, sz - 6, sz - 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
      ctx.strokeRect(gx * sz + 5, gy * sz + 5, sz - 10, sz - 10);
      ctx.strokeStyle = 'rgba(92,83,72,0.45)'; ctx.lineWidth = 4;
      ctx.strokeRect(gx * sz + 1, gy * sz + 1, sz - 2, sz - 2);
    }
  }
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(70,62,54,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  ctx.strokeStyle = 'rgba(85,76,66,0.22)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(82, 120); ctx.lineTo(118, 152); ctx.lineTo(136, 144); ctx.stroke();
}, 24, 26);

const texPlazaPave = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#c8bfb2'; ctx.fillRect(0, 0, w, h);
  const cols = ['#d9d2c5', '#cfc7b9', '#c4bbb0', '#ded7ca'];
  for (let y = 0; y < h; y += 64) {
    for (let x = (y % 128 === 0 ? 0 : -32); x < w; x += 64) {
      ctx.fillStyle = cols[Math.abs(x + y * 3) % cols.length];
      ctx.fillRect(x + 3, y + 3, 58, 58);
      ctx.strokeStyle = 'rgba(80,72,62,0.35)'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, 58, 58);
    }
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(60,50,40,0.06)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 14, 6);

const texBrickGuinda = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#cbbba8'; ctx.fillRect(0, 0, w, h);
  const tones = ['#6e172a', '#7b1e32', '#8a253b', '#631424'];
  for (let y = 0; y < h; y += 32) {
    for (let x = (y % 64 === 0 ? 0 : -32); x < w; x += 64) {
      ctx.fillStyle = tones[Math.abs(x * 3 + y * 7) % tones.length];
      ctx.fillRect(x + 2, y + 2, 60, 27);
      ctx.fillStyle = 'rgba(255,230,220,0.08)'; ctx.fillRect(x + 2, y + 2, 60, 4);
      ctx.fillStyle = 'rgba(20,0,5,0.18)'; ctx.fillRect(x + 2, y + 25, 60, 4);
    }
  }
}, 4, 2);

const texDesert = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#d7be98'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = i % 4 === 0 ? '#bfa177' : (i % 4 === 1 ? '#e5d2b3' : '#cca97e');
    ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 5, 3);
  }
}, 20, 20);

const texGrass = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#368a4d'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 4 === 0 ? '#57bd73' : (i % 4 === 1 ? '#28723c' : (i % 4 === 2 ? '#74c69d' : '#40916c'));
    const gx = Math.random() * w, gy = Math.random() * h;
    ctx.fillRect(gx, gy, 3, 8 + Math.random() * 7);
  }
  const fCols = ['#ffd166', '#fff8ec', '#ff85b3'];
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = fCols[i % fCols.length];
    ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}, 6, 4);

const texStucco = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#f5efe4'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(130,115,98,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.fillStyle = '#7b1e32'; ctx.fillRect(0, h - 42, w, 42);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, h - 47, w, 5);
}, 3, 1);

const texFacadeWin = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#f4ede1'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = 'rgba(120,108,94,0.06)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.fillStyle = '#7b1e32'; ctx.fillRect(0, h - 40, w, 40);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, h - 45, w, 5);
  for (let x = 22; x < w - 40; x += 96) {
    ctx.fillStyle = '#c5cdd4'; ctx.fillRect(x - 3, 33, 74, 106);
    ctx.fillStyle = '#252938'; ctx.fillRect(x, 36, 68, 98);
    const g = ctx.createLinearGradient(x, 36, x + 68, 134);
    g.addColorStop(0, '#72efdd'); g.addColorStop(0.5, '#4cc9f0'); g.addColorStop(1, '#1d3557');
    ctx.fillStyle = g;
    ctx.fillRect(x + 4, 40, 28, 43); ctx.fillRect(x + 36, 40, 28, 43);
    ctx.fillRect(x + 4, 87, 28, 43); ctx.fillRect(x + 36, 87, 28, 43);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.moveTo(x + 4, 40); ctx.lineTo(x + 26, 40); ctx.lineTo(x + 4, 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9d2c5'; ctx.fillRect(x - 5, 136, 78, 6);
  }
}, 2, 1);

const texStone = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#5c4b3c'; ctx.fillRect(0, 0, w, h);
  const cols = ['#a3896e', '#866e56', '#b1977b', '#725d4a', '#967c62'];
  for (let y = 0; y < h; y += 48) {
    for (let x = (y % 96 === 0 ? 0 : -32); x < w; x += 84) {
      ctx.fillStyle = cols[Math.abs(x + y) % cols.length];
      ctx.fillRect(x + 3, y + 3, 78, 42);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 4, y + 4, 76, 5);
      ctx.strokeStyle = '#3f3126'; ctx.lineWidth = 4; ctx.strokeRect(x + 3, y + 3, 78, 42);
    }
  }
}, 4, 1);

const texCorr = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#cfd6de'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 20) {
    const g = ctx.createLinearGradient(x, 0, x + 20, 0);
    g.addColorStop(0, '#eef3f7'); g.addColorStop(0.5, '#adb7c2'); g.addColorStop(1, '#dce3ea');
    ctx.fillStyle = g; ctx.fillRect(x, 0, 20, h);
  }
}, 8, 4);

const texRoofRed = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#9e3327'; ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 24) {
    ctx.fillStyle = 'rgba(255,215,195,0.18)'; ctx.fillRect(x, 0, 10, h);
    ctx.fillStyle = 'rgba(55,12,8,0.25)'; ctx.fillRect(x + 12, 0, 10, h);
  }
}, 5, 3);

const texCourt = makeTex(512, 1024, (ctx, w, h) => {
  ctx.fillStyle = '#8f9ca8'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }
  ctx.fillStyle = '#7b1e32';
  ctx.beginPath(); ctx.arc(256, 512, 88, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(168, 30, 176, 178); ctx.fillRect(168, 816, 176, 178);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(26, 30, 460, 964);
  ctx.beginPath(); ctx.moveTo(26, 512); ctx.lineTo(486, 512); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 512, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 120, 175, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 904, 175, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '900 44px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CBTIS 11', 256, 512);
});

const texVolleyCourt = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e76f51'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a9d8f'; ctx.fillRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.beginPath(); ctx.moveTo(w / 2, 18); ctx.lineTo(w / 2, h - 18); ctx.stroke();
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(w / 2 - 76, 18); ctx.lineTo(w / 2 - 76, h - 18);
  ctx.moveTo(w / 2 + 76, 18); ctx.lineTo(w / 2 + 76, h - 18); ctx.stroke();
});

const texMural = makeTex(512, 384, (ctx, w, h) => {
  ctx.fillStyle = '#f6c431'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7b1e32'; ctx.lineWidth = 14; ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#f07167'; ctx.beginPath(); ctx.arc(105, 255, 76, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a9d8f'; ctx.beginPath(); ctx.moveTo(295, 355); ctx.lineTo(405, 165); ctx.lineTo(490, 355); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7b1e32'; ctx.font = '900 48px Fredoka, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CBTIS 011', 256, 88);
  ctx.fillStyle = '#1d3557'; ctx.font = '800 24px Nunito, sans-serif';
  ctx.fillText('HERMOSILLO, SONORA', 256, 132);
});

const texAsphalt = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#272c34'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.fillStyle = '#f4c430'; ctx.fillRect(0, h / 2 - 7, w * 0.48, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(0, 14, w, 6); ctx.fillRect(0, h - 20, w, 6);
}, 14, 1);

const texTile = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#eef1f4'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#f4f6f8' : '#e6ebef';
      ctx.fillRect(x + 1, y + 1, 62, 62);
    }
  }
  ctx.strokeStyle = '#c5cfd6'; ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke(); }
}, 4, 4);

const texCafeTile = makeTex(256, 256, (ctx, w, h) => {
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#fff5e4' : '#d66853';
      ctx.fillRect(x, y, 64, 64);
      ctx.strokeStyle = 'rgba(60,30,20,0.2)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 64, 64);
    }
  }
}, 4, 3);

const texWoodPlank = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#6b4226'; ctx.fillRect(0, 0, w, h);
  const cols = ['#7a4b2a', '#633c22', '#865432', '#5c361e'];
  for (let y = 0; y < h; y += 32) {
    ctx.fillStyle = cols[(y / 32) % cols.length]; ctx.fillRect(0, y + 1, w, 30);
    ctx.strokeStyle = 'rgba(30,15,5,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    for (let k = 0; k < 24; k++) {
      ctx.fillStyle = 'rgba(255,220,180,0.06)';
      ctx.fillRect(Math.random() * w, y + Math.random() * 28, 45, 2);
    }
  }
}, 4, 4);

const texFeltGreen = makeTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#127347'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,40,20,0.07)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.25, 16); ctx.lineTo(w * 0.25, h - 16); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w * 0.74, h / 2, 5, 0, Math.PI * 2); ctx.fill();
});

const texIndustrialFloor = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#6c757d'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
}, 3, 2);

const texFlag = makeTex(300, 180, (ctx) => {
  ctx.fillStyle = '#006847'; ctx.fillRect(0, 0, 100, 180);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(100, 0, 100, 180);
  ctx.fillStyle = '#ce1126'; ctx.fillRect(200, 0, 100, 180);
  ctx.fillStyle = '#7f5539'; ctx.beginPath(); ctx.arc(150, 90, 22, 0, Math.PI * 2); ctx.fill();
});

function signTex(title, sub = "", bg = "#7b1e32", fg = "#ffffff", border = "#ffd166") {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12); }
    ctx.fillStyle = fg; ctx.font = 'bold 33px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, sub ? 60 : 82);
    if (sub) { ctx.font = '800 20px Nunito, sans-serif'; ctx.fillStyle = '#ffd166'; ctx.fillText(sub, w / 2, 114); }
  });
}

// ==================== 5. COLLISIONS & WALKABLES ====================
const colliders = [], walkables = [], mapFeatures = [], jumpPads = [], trafficCars = [];

function addCollider(cx, cz, w, d, maxY = 5, minY = 0) {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY, maxY });
}
function addWalkable(minX, maxX, minZ, maxZ, heightFn) {
  walkables.push({ minX, maxX, minZ, maxZ, getHeight: heightFn });
}
function getFloorHeight(x, z, curY) {
  let best = state.inHell ? -5.0 : 0;
  for (const s of walkables) {
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      const h = s.getHeight(x, z);
      if (h <= curY + 1.05 && h > best) best = h;
    }
  }
  return best;
}
function moveWithSlide(pos, dx, dz, r = 0.48) {
  if (state.inHell) {
    pos.x = Math.max(195, Math.min(285, pos.x + dx));
    pos.z = Math.max(-52, Math.min(48, pos.z + dz));
    return;
  }
  pos.x = Math.max(-104, Math.min(104, pos.x + dx));
  for (const c of colliders) {
    if (pos.y >= c.maxY - 0.15 || pos.y + 1.8 <= c.minY) continue;
    if (pos.z + r > c.minZ && pos.z - r < c.maxZ && pos.x + r > c.minX && pos.x - r < c.maxX) {
      if (dx > 0) pos.x = c.minX - r;
      else if (dx < 0) pos.x = c.maxX + r;
    }
  }
  pos.z = Math.max(-106, Math.min(152, pos.z + dz));
  for (const c of colliders) {
    if (pos.y >= c.maxY - 0.15 || pos.y + 1.8 <= c.minY) continue;
    if (pos.x + r > c.minX && pos.x - r < c.maxX && pos.z + r > c.minZ && pos.z - r < c.maxZ) {
      if (dz > 0) pos.z = c.minZ - r;
      else if (dz < 0) pos.z = c.maxZ + r;
    }
  }
}

// ==================== 6. VOLUMETRIC FIRE SYSTEM ====================
const volumetricFires = [];
function spawnVolumetricFire(x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  const cOuter = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 2.2 * scale, 10), new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.72 }));
  cOuter.position.y = 1.1 * scale;
  const cMid = new THREE.Mesh(new THREE.ConeGeometry(0.65 * scale, 1.65 * scale, 9), new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.85 }));
  cMid.position.y = 0.85 * scale;
  const cCore = new THREE.Mesh(new THREE.ConeGeometry(0.35 * scale, 1.1 * scale, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  cCore.position.y = 0.55 * scale;
  const light = new THREE.PointLight(0xff6b00, 1.4 * scale, 14 * scale);
  light.position.y = 1.5 * scale;
  g.add(cOuter, cMid, cCore, light);
  g.position.set(x, y, z);
  scene.add(g);
  volumetricFires.push({ group: g, cOuter, cMid, cCore, light, scale, phase: Math.random() * 10 });
  return g;
}

// ==================== 7. BUILD REALISTIC CBTIS 011, PLAZA DILA, BILLAR, PARADA & INTERIORS ====================
let flagMesh = null, cosmicCore = null, portalRing = null, roosterMesh = null, throneGroup = null, kaijuAxolotl = null;
let ufoBoss = null, ufoBeam = null, ufoShieldMesh = null;
let dishAntenna = null, clouds = [], objectiveBeacon = null, firulais = null;
let hellPortalCampus = null, hellPortalReturn = null, hellLavaMesh = null, hellTorches = [], hellSouls = [], hellImps = [], hellDemon = null;
let volleyState = null, backpackArchPos = new THREE.Vector3(0, 0, 72);

// Animaciones extra exclusivas del mapa (Easter Eggs interiores, ventiladores, fuente, camión urbano, neón)
const mapAnimProps = [], ceilingFans = [], fountainDrops = [], neonMeshes = [];
let cityBus = null, mapExtrasStarted = false;

function registerInteractiveProp(opts) {
  const propProfile = opts.profile || {
    bgTop: '#450b18', bgBot: '#13111c', skinColor: '#ffd166',
    hoodieColor: '#7b1e32', hasHoodie: true, isPapiGod: true
  };
  npcs.push({
    isSquadAI: false,
    name: opts.name,
    role: opts.role,
    profile: propProfile,
    mesh: null,
    tag: opts.tag,
    pos: opts.pos.clone(),
    getDialogue: opts.getDialogue
  });
}

function addInteriorEgg(id, title, place, x, y, z, colorHex, lore, rewardMoney = 95) {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.52, 0.65, 10),
    new THREE.MeshLambertMaterial({ color: 0x2b2d42 })
  );
  ped.position.y = 0.32; g.add(ped);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 1),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  orb.position.y = 1.25; g.add(orb);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.055, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  ring.position.y = 1.25; g.add(ring);

  g.position.set(x, y, z);
  scene.add(g);

  const tag = makeTag(g, title, "🥚");
  tag.position.y = 2.25;
  mapAnimProps.push({ orb, ring, baseY: 1.25, phase: Math.random() * 10 });

  registerInteractiveProp({
    name: title,
    role: `Easter Egg • ${place}`,
    tag,
    pos: new THREE.Vector3(x, y, z),
    getDialogue: () => ({
      text: state.eggs.has(id)
        ? `Ya encontraste este secreto en ${place}: ${lore}`
        : `¡SECRETO ENCONTRADO en ${place}! ${lore}`,
      choices: state.eggs.has(id) ? [
        { label: "Seguir explorando", close: true }
      ] : [
        {
          label: `🥚 ¡Reclamar Easter Egg! (+$${rewardMoney} y +45 XP)`,
          action: () => {
            if (unlockEgg(id, title, `Hallado en ${place} (+$${rewardMoney})`)) {
              state.money += rewardMoney;
              state.rep += 12;
              gainXP(45);
              spawnParticles(new THREE.Vector3(x, y + 1.2, z), 20, colorHex, 5, 4, 0.7, 0.2);
              updateHUD();
            }
          }
        },
        { label: "Dejarlo aquí por ahora", close: true }
      ]
    })
  });
}

function animateMapExtras() {
  requestAnimationFrame(animateMapExtras);
  const t = performance.now() * 0.001;

  mapAnimProps.forEach(p => {
    p.orb.rotation.y = t * 2.2 + p.phase;
    p.orb.rotation.x = Math.sin(t * 1.5 + p.phase) * 0.35;
    p.orb.position.y = p.baseY + Math.sin(t * 3.0 + p.phase) * 0.14;
    p.ring.rotation.x = t * 1.7 + p.phase;
    p.ring.rotation.y = t * 1.2;
    p.ring.position.y = p.orb.position.y;
  });

  ceilingFans.forEach(f => { f.rotation.y += 0.08; });

  fountainDrops.forEach((d, idx) => {
    const u = (t * 1.6 + idx * 0.19) % 1;
    const ang = idx * 1.1;
    d.position.set(Math.cos(ang) * u * 1.35, 1.2 + Math.sin(u * Math.PI) * 1.35, Math.sin(ang) * u * 1.35);
  });

  neonMeshes.forEach((m, i) => {
    m.opacity = 0.72 + Math.sin(t * 5 + i) * 0.25;
  });

  if (cityBus) {
    if (cityBus.stopTimer > 0) {
      cityBus.stopTimer -= 0.016;
    } else {
      cityBus.x += cityBus.spd * 0.016;
      if (Math.abs(cityBus.x - 26) < 0.28 && !cityBus.stoppedOnce) {
        cityBus.stopTimer = 4.5;
        cityBus.stoppedOnce = true;
      }
      if (cityBus.x > 125) {
        cityBus.x = -125;
        cityBus.stoppedOnce = false;
      }
      cityBus.group.position.x = cityBus.x;
    }
  }
}

function buildCampus() {
  const mConcrete = new THREE.MeshLambertMaterial({ map: texConcrete });
  const mPlazaPave = new THREE.MeshLambertMaterial({ map: texPlazaPave });
  const mDesert = new THREE.MeshLambertMaterial({ map: texDesert });
  const mGrass = new THREE.MeshLambertMaterial({ map: texGrass });
  const mStucco = new THREE.MeshLambertMaterial({ map: texStucco });
  const mFacade = new THREE.MeshLambertMaterial({ map: texFacadeWin });
  const mGuinda = new THREE.MeshLambertMaterial({ map: texBrickGuinda });
  const mRoofRed = new THREE.MeshLambertMaterial({ map: texRoofRed });
  const mCorr = new THREE.MeshLambertMaterial({ map: texCorr });
  const mStone = new THREE.MeshLambertMaterial({ map: texStone });
  const mTile = new THREE.MeshLambertMaterial({ map: texTile });
  const mCafeTile = new THREE.MeshLambertMaterial({ map: texCafeTile });
  const mWood = new THREE.MeshLambertMaterial({ map: texWoodPlank });
  const mFelt = new THREE.MeshLambertMaterial({ map: texFeltGreen });
  const mIndFloor = new THREE.MeshLambertMaterial({ map: texIndustrialFloor });
  const mYellow = new THREE.MeshLambertMaterial({ color: 0xf4c430 });
  const mBlue = new THREE.MeshLambertMaterial({ color: 0x3a86ff });
  const mSteel = new THREE.MeshLambertMaterial({ color: 0x9aa5b1 });
  const mDarkWood = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const mGlass = new THREE.MeshLambertMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.45 });
  const mAsphalt = new THREE.MeshLambertMaterial({ map: texAsphalt });

  const desert = new THREE.Mesh(new THREE.PlaneGeometry(420, 440), mDesert);
  desert.rotation.x = -Math.PI / 2; desert.receiveShadow = true; scene.add(desert);

  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(196, 206), mConcrete);
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.03, -2); plaza.receiveShadow = true; scene.add(plaza);

  // Banqueta sur frente al CBTIS 011 (entre barda z=100 y calle z=104)
  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(198, 0.14, 4.4), mConcrete);
  southWalk.position.set(0, 0.07, 101.8); southWalk.receiveShadow = true; scene.add(southWalk);

  // Charcos reflejantes cuando llueve
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x4cc9f0, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.55 });
  [[-10, 48], [14, 30], [-28, 12], [8, -10], [-20, -45], [0, 122], [35, 122]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(3.2, 16), puddleMat);
    p.rotation.x = -Math.PI / 2; p.position.set(px, 0.05, pz); p.visible = false; scene.add(p); puddles.push(p);
  });

  // Calles Alfredo Eguiarte y Benito Juárez + Paso Peatonal + Tráfico de autos
  const sRoad = new THREE.Mesh(new THREE.PlaneGeometry(340, 14), mAsphalt);
  sRoad.rotation.x = -Math.PI / 2; sRoad.position.set(0, 0.02, 111); sRoad.receiveShadow = true; scene.add(sRoad);
  const wRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 360), mAsphalt);
  wRoad.rotation.x = -Math.PI / 2; wRoad.position.set(-108, 0.02, 10); wRoad.receiveShadow = true; scene.add(wRoad);

  // Pasos peatonales pintados (frente al portón del 011 y frente a la Parada)
  const mWhiteLine = new THREE.MeshBasicMaterial({ color: 0xf8f9fa });
  [0, 26].forEach(cx => {
    for (let s = -4.5; s <= 4.5; s += 1.5) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 11.5), mWhiteLine);
      st.rotation.x = -Math.PI / 2; st.position.set(cx + s, 0.04, 111); scene.add(st);
    }
  });

  const carCols = [0xe63946, 0x457b9d, 0xf1faee, 0xf4a261, 0x2a9d8f];
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.3), new THREE.MeshLambertMaterial({ color: carCols[i] })); b.position.y = 0.6; b.castShadow = true; cg.add(b);
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 2.2), new THREE.MeshLambertMaterial({ color: 0x343a40 })); c.position.set(0, 1.25, -0.2); cg.add(c);
    scene.add(cg);
    const isSouth = i < 2;
    trafficCars.push({ mesh: cg, isSouth, dir: i % 2 === 0 ? 1 : -1, pos: -80 + i * 55, lane: isSouth ? (i === 0 ? 107.5 : 114.5) : (i === 2 ? -105 : -111), spd: 12 + i * 2 });
  }

  // ==================== CAMIÓN URBANO DE HERMOSILLO + PARADA DE AUTOBÚS ====================
  const busG = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.4, 2.45), new THREE.MeshLambertMaterial({ color: 0xf8f9fa }));
  busBody.position.y = 1.65; busBody.castShadow = true; busG.add(busBody);
  const busStripe = new THREE.Mesh(new THREE.BoxGeometry(7.88, 0.68, 2.5), new THREE.MeshLambertMaterial({ color: 0x0077b6 }));
  busStripe.position.y = 1.15; busG.add(busStripe);
  const busWin = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.85, 2.52), new THREE.MeshLambertMaterial({ color: 0x1d3557 }));
  busWin.position.set(0.2, 2.15, 0); busG.add(busWin);
  const busLed = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), new THREE.MeshBasicMaterial({ map: signTex("LÍNEA 4 • CBTIS 011", "", "#111", "#ffd166", "#ff9f1c") }));
  busLed.position.set(3.92, 2.45, 0); busLed.rotation.y = Math.PI / 2; busG.add(busLed);
  [[-2.3, 1.2], [-2.3, -1.2], [2.3, 1.2], [2.3, -1.2]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 12), new THREE.MeshLambertMaterial({ color: 0x1b1d24 }));
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.48, wz); busG.add(wh);
  });
  busG.position.set(-60, 0, 107.2);
  scene.add(busG);
  cityBus = { group: busG, x: -60, spd: 11.5, stopTimer: 0, stoppedOnce: false };

  // PARADA DE AUTOBÚS DETALLADA EN CALLE ALFREDO EGUIARTE (x=26, z=102)
  const bsX = 26, bsZ = 102;
  mapFeatures.push({ x: bsX, z: bsZ, w: 7, d: 3, color: '#0077b6' });
  const bsGroup = new THREE.Group();
  const bsPad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 3.0), mConcrete); bsPad.position.y = 0.08; bsGroup.add(bsPad);
  const bsYellow = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 0.35), mYellow); bsYellow.position.set(0, 0.09, 1.45); bsGroup.add(bsYellow);
  [-2.8, 2.8].forEach(ox => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 8), mSteel);
    post.position.set(ox, 1.45, -1.1); bsGroup.add(post);
  });
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 2.5), new THREE.MeshLambertMaterial({ color: 0x0077b6 }));
  bsRoof.position.set(0, 2.95, -0.1); bsRoof.rotation.x = -0.08; bsRoof.castShadow = true; bsGroup.add(bsRoof);
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.1, 0.1), mGlass);
  bsBack.position.set(0, 1.5, -1.1); bsGroup.add(bsBack);
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 0.65), mSteel);
  bsBench.position.set(0, 0.45, -0.55); bsGroup.add(bsBench);
  const bsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8), mSteel);
  bsPole.position.set(3.8, 1.9, 0.6); bsGroup.add(bsPole);
  const bsSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshBasicMaterial({ map: signTex("PARADA DE AUTOBÚS", "LÍNEA 4 • RUTA 17 (E)", "#0077b6") }));
  bsSign.position.set(3.8, 3.4, 0.68); bsGroup.add(bsSign);
  const bsMap = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.25), new THREE.MeshBasicMaterial({ map: signTex("RUTAS HERMOSILLO", "CBTIS 011 • PLAZA DILA • BILLAR", "#1d3557") }));
  bsMap.position.set(0, 1.65, -1.02); bsGroup.add(bsMap);
  const bsBin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0x2d6a4f }));
  bsBin.position.set(-3.6, 0.45, 0.2); bsGroup.add(bsBin);
  bsGroup.position.set(bsX, 0, bsZ);
  scene.add(bsGroup);
  addCollider(bsX, bsZ - 1.1, 6.2, 0.35, 3.0);

  const bsTag = makeTag(bsGroup, "Parada Camión", "🚌");
  bsTag.position.y = 3.8;
  registerInteractiveProp({
    name: "Parada de Autobús (Línea 4)",
    role: "Transporte Urbano • Hermosillo",
    tag: bsTag,
    pos: new THREE.Vector3(bsX, 0, bsZ + 0.8),
    getDialogue: () => ({
      text: "¡Bienvenido a la Parada del Camión frente al CBTIS 011! El camión Línea 4 pasa seguido. ¿Quieres abordar ($10) para viajar rápido o revisar la banca?",
      choices: [
        { label: "🎱 Ir al Billar El 011 ($10)", action: () => { if (state.money >= 10) { state.money -= 10; player.pos.set(52, 0, 124); audio.playMoney(); updateHUD(); showToast("🚌 Bajaste en el Billar El 011!", "#4cc9f0"); } else showToast("❌ Te faltan $10.", "#ef476f"); } },
        { label: "🛍️ Ir al Centro de Plaza Dila ($10)", action: () => { if (state.money >= 10) { state.money -= 10; player.pos.set(-4, 0, 123); audio.playMoney(); updateHUD(); showToast("🚌 Bajaste en Plaza Dila!", "#4cc9f0"); } else showToast("❌ Te faltan $10.", "#ef476f"); } },
        { label: "🕶️ Ir a Zona Norte / Mercado Negro ($10)", action: () => { if (state.money >= 10) { state.money -= 10; player.pos.set(-18, 0, -78); audio.playMoney(); updateHUD(); showToast("🚌 Bajaste en la Zona Norte!", "#4cc9f0"); } else showToast("❌ Te faltan $10.", "#ef476f"); } },
        { label: "🏟️ Regresar al Gran Domo (Gratis)", action: () => { player.pos.set(2, 0, 14); showToast("🚌 Regresaste al Gran Domo Central!", "#06d6a0"); } }
      ]
    })
  });
  addInteriorEgg('egg_bus', 'Tarjeta UNE Dorada', 'Parada de Autobús', bsX - 2.3, 0.16, bsZ - 0.1, 0x00b4d8, '¡Alguien olvidó una Tarjeta UNE edición dorada con saldo estudiantil infinito!', 110);

  // Cerros de Hermosillo
  const mtnMat = new THREE.MeshLambertMaterial({ color: 0xa68a6d });
  [[-195,-215,68,42],[-45,-235,88,54],[110,-210,72,44],[215,-125,64,34],[-215,50,62,32],[190,145,70,38]].forEach(([x,z,r,h]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mtnMat); m.position.set(x, h / 2 - 2, z); scene.add(m);
  });

  function addLamp(x, z) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.6, 8), mSteel); p.position.set(x, 2.8, z); scene.add(p);
    const bm = new THREE.MeshBasicMaterial({ color: 0xdde2e8 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), bm); b.position.set(x, 5.7, z); scene.add(b);
    lampBulbs.push(bm);
    if (warmLights.length < 14) {
      const pl = new THREE.PointLight(0xffb703, 0, 30); pl.position.set(x, 5.4, z); scene.add(pl); warmLights.push(pl);
    }
  }
  [[-18,64],[18,64],[-20,16],[22,16],[-34,26],[6,-18],[26,-48],[-26,-48],[18,103],[-62,84],[62,84],[-36,122],[16,122],[52,122]].forEach(([x,z]) => addLamp(x,z));

  function addJumpPad(x, y, z, power = 13.8) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.25, 16), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    pad.position.set(x, y + 0.12, z); scene.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 20), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.3, z); scene.add(ring);
    jumpPads.push({ pos: new THREE.Vector3(x, y, z), power, ring });
  }

  // ==================== MÁS ZONAS VERDES Y DETALLES DE NATURALEZA ====================
  const flowerMats = [0xff4d8d, 0xffd166, 0x9b5de5, 0xf77f00, 0xf72585].map(c => new THREE.MeshBasicMaterial({ color: c }));
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x2d6a4f });
  const bushLightMat = new THREE.MeshLambertMaterial({ color: 0x40916c });

  function addGreenArea(x, z, w, d, withFlowers = true, steppingStones = false) {
    mapFeatures.push({ x, z, w, d, color: '#3a9d56' });
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), mGrass);
    lawn.position.set(x, 0.07, z); lawn.receiveShadow = true; scene.add(lawn);
    const curbN = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, 0.25), mStucco); curbN.position.set(x, 0.11, z - d / 2); scene.add(curbN);
    const curbS = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, 0.25), mStucco); curbS.position.set(x, 0.11, z + d / 2); scene.add(curbS);
    const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, d), mStucco); curbW.position.set(x - w / 2, 0.11, z); scene.add(curbW);
    const curbE = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, d), mStucco); curbE.position.set(x + w / 2, 0.11, z); scene.add(curbE);
    if (steppingStones) {
      for (let sx = -w / 2 + 2; sx <= w / 2 - 2; sx += 2.2) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 7), mStone);
        st.position.set(x + sx, 0.16, z); scene.add(st);
      }
    }
    if (withFlowers) {
      const count = Math.min(18, Math.floor((w * d) / 22));
      for (let i = 0; i < count; i++) {
        const fx = x + (Math.random() - 0.5) * (w - 1.6);
        const fz = z + (Math.random() - 0.5) * (d - 1.6);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44 + Math.random() * 0.28, 0), i % 2 ? bushMat : bushLightMat);
        bush.position.set(fx, 0.36, fz); scene.add(bush);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), flowerMats[(i + Math.abs(Math.floor(x))) % flowerMats.length]);
        fl.position.set(fx, 0.68, fz); scene.add(fl);
      }
    }
  }

  // Zonas verdes ampliadas por todo el campus y alrededores
  addGreenArea(-68, 86, 48, 16, true, true);   // Jardín Frontal Oeste
  addGreenArea(68, 86, 48, 16, true, true);    // Jardín Frontal Este
  addGreenArea(6, -24, 36, 22, true, true);    // Jardín Redes Sociales CBTIS 11
  addGreenArea(-24, 4, 12, 26, true);          // Jardín Lateral Domo Oeste
  addGreenArea(26, 8, 12, 24, true);           // Jardín Lateral Domo Este
  addGreenArea(62, -38, 36, 15, true, true);   // Parque Ecológico / Huerto Escolar Este
  addGreenArea(-68, -46, 28, 16, true);        // Área Verde Noroeste
  addGreenArea(-86, 24, 14, 44, true, true);   // Bosquecillo Oeste detrás de las gradas
  addGreenArea(-40, -64, 18, 16, true);        // Alameda Norte entre Sala Maestros y Auditorio
  addGreenArea(84, -4, 14, 46, true);          // Franja Ecológica Este (detrás Dirección/Biblioteca)
  addGreenArea(2, -48, 22, 12, true, true);    // Jardín Central Norte
  addGreenArea(-54, 102, 42, 4, true);         // Camellón Floral Exterior Oeste
  addGreenArea(64, 102, 44, 4, true);          // Camellón Floral Exterior Este

  // Fuente Ornamental Animada en el Jardín Redes Sociales
  const fntG = new THREE.Group();
  const fRim = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.28, 10, 22), mStone);
  fRim.rotation.x = Math.PI / 2; fRim.position.y = 0.42; fntG.add(fRim);
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(2.15, 20), new THREE.MeshLambertMaterial({ color: 0x4cc9f0 }));
  fWater.rotation.x = -Math.PI / 2; fWater.position.y = 0.46; fntG.add(fWater);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.3, 10), mStone);
  fCol.position.y = 0.72; fntG.add(fCol);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xade8f4 });
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), dropMat);
    fntG.add(drop); fountainDrops.push(drop);
  }
  fntG.position.set(-2, 0.14, -24); scene.add(fntG);
  addCollider(-2, -24, 4.4, 4.4, 1.2);

  // Pérgola de madera y camas de cultivo en el Huerto Escolar (62, -38)
  for (let hx = 50; hx <= 72; hx += 7) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 2.2), mDarkWood);
    bed.position.set(hx, 0.34, -38); scene.add(bed);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.48, 1.8), new THREE.MeshLambertMaterial({ color: 0x4a2c18 }));
    soil.position.set(hx, 0.35, -38); scene.add(soil);
    for (let px = -1.2; px <= 1.2; px += 0.8) {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 6), bushLightMat);
      sprout.position.set(hx + px, 0.75, -38); scene.add(sprout);
    }
  }

  // ==================== BARDAS PERIMETRALES Y ENTRADA PRINCIPAL ====================
  function wall(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), mStucco); m.position.set(x, 1.4, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.3, d + 0.12), mGuinda); cap.position.set(x, 2.85, z); scene.add(cap);
    addCollider(x, z, w, d, 3.0);
  }
  wall(0, -104, 196, 0.8); wall(98, -2, 0.8, 204); wall(-98, -2, 0.8, 204);
  wall(-56, 100, 84, 0.8); wall(56, 100, 84, 0.8);

  [-13, 13].forEach(px => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.0, 2.4), mGuinda); p.position.set(px, 3.0, 100); p.castShadow = true; scene.add(p); addCollider(px, 100, 2.4, 2.4, 6.0);
  });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(28.4, 2.1, 2.6), mStucco); arch.position.set(0, 6.1, 100); arch.castShadow = true; scene.add(arch);
  const archS = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.8), new THREE.MeshBasicMaterial({ map: signTex("CBTIS 011 - HERMOSILLO", "CALLE ALFREDO EGUIARTE • DGETI") }));
  archS.position.set(0, 6.1, 101.35); scene.add(archS);
  const archSB = archS.clone(); archSB.rotation.y = Math.PI; archSB.position.z = 98.65; scene.add(archSB);

  // ==================== HELPER UNIVERSAL PARA EDIFICIOS CON INTERIORES ====================
  function buildInteriorBuilding(opts) {
    const {
      x, z, w, d, h, doorSide = 'S', doorW = 3.8,
      wallMat = mFacade, roofMat = mRoofRed, floorMat = mTile, mapCol = '#a4382c',
      title = '', sub = '', signBg = '#7b1e32',
      populate = null, walkableRoof = false
    } = opts;

    mapFeatures.push({ x, z, w, d, color: mapCol });

    // Piso interior
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.16, d - 0.2), floorMat);
    fl.position.set(x, 0.08, z); fl.receiveShadow = true; scene.add(fl);
    addWalkable(x - w / 2, x + w / 2, z - d / 2, z + d / 2, () => 0.16);

    // Techo
    const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.4, d + 1.2), roofMat);
    rf.position.set(x, h + 0.2, z); rf.castShadow = true; rf.receiveShadow = true; scene.add(rf);
    if (walkableRoof) addWalkable(x - w / 2 - 0.6, x + w / 2 + 0.6, z - d / 2 - 0.6, z + d / 2 + 0.6, () => h + 0.4);

    // Lámparas fluorescentes en el cielo raso interior
    const lampM = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    const lStrip = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.5, 6), 0.1, 0.6), lampM);
    lStrip.position.set(x, h - 0.08, z); scene.add(lStrip);

    const t = 0.36;
    function solidWall(wx, wz, ww, wd) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), wallMat);
      m.position.set(wx, h / 2, wz); m.castShadow = true; m.receiveShadow = true; scene.add(m);
      addCollider(wx, wz, ww, wd, h);
    }
    function doorWall(isXAxis, fixedCoord, span, centerCoord) {
      const seg = (span - doorW) / 2;
      const dH = 3.0;
      if (seg > 0.25) {
        if (isXAxis) {
          solidWall(centerCoord - (doorW / 2 + seg / 2), fixedCoord, seg, t);
          solidWall(centerCoord + (doorW / 2 + seg / 2), fixedCoord, seg, t);
        } else {
          solidWall(fixedCoord, centerCoord - (doorW / 2 + seg / 2), t, seg);
          solidWall(fixedCoord, centerCoord + (doorW / 2 + seg / 2), t, seg);
        }
      }
      if (h > dH + 0.15) {
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(isXAxis ? doorW + 0.2 : t, h - dH, isXAxis ? t : doorW + 0.2),
          mGuinda
        );
        lintel.position.set(isXAxis ? centerCoord : fixedCoord, dH + (h - dH) / 2, isXAxis ? fixedCoord : centerCoord);
        scene.add(lintel);
      }
    }

    if (doorSide === 'N') doorWall(true, z - d / 2, w, x); else solidWall(x, z - d / 2, w, t);
    if (doorSide === 'S') doorWall(true, z + d / 2, w, x); else solidWall(x, z + d / 2, w, t);
    if (doorSide === 'W') doorWall(false, x - w / 2, d, z); else solidWall(x - w / 2, z, t, d);
    if (doorSide === 'E') doorWall(false, x + w / 2, d, z); else solidWall(x + w / 2, z, t, d);

    // Letrero exterior sobre la puerta
    if (title) {
      const sW = Math.min(Math.max(doorW + 2.4, w * 0.55), 11);
      const sg = new THREE.Mesh(
        new THREE.PlaneGeometry(sW, 1.45),
        new THREE.MeshBasicMaterial({ map: signTex(title, sub, signBg) })
      );
      const sY = Math.min(h - 0.55, 3.85);
      if (doorSide === 'S') { sg.position.set(x, sY, z + d / 2 + 0.24); }
      else if (doorSide === 'N') { sg.position.set(x, sY, z - d / 2 - 0.24); sg.rotation.y = Math.PI; }
      else if (doorSide === 'E') { sg.position.set(x + w / 2 + 0.24, sY, z); sg.rotation.y = Math.PI / 2; }
      else { sg.position.set(x - w / 2 - 0.24, sY, z); sg.rotation.y = -Math.PI / 2; }
      scene.add(sg);
    }

    if (populate) populate(x, z, w, d, h);
  }

  // ==================== 1. CASETA DE VIGILANCIA (CON INTERIOR + EASTER EGG) ====================
  buildInteriorBuilding({
    x: -16.5, z: 94, w: 5.0, d: 4.8, h: 3.4, doorSide: 'E', doorW: 2.2,
    wallMat: mStucco, roofMat: mGuinda, floorMat: mTile, mapCol: '#1d3557',
    title: "CASETA VIGILANCIA", sub: "DON CHEMA • PÁSALE", signBg: "#1d3557",
    populate: (cx, cz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 2.4), mWood); desk.position.set(cx - 1.3, 0.56, cz); scene.add(desk);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.9), new THREE.MeshBasicMaterial({ color: 0x06d6a0 })); mon.position.set(cx - 1.3, 1.25, cz - 0.4); scene.add(mon);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), new THREE.MeshLambertMaterial({ color: 0xffd166 })); mug.position.set(cx - 1.1, 1.07, cz + 0.6); scene.add(mug);
      addInteriorEgg('egg_chema', 'Gorra Dorada de Don Chema', 'Caseta de Vigilancia', cx - 0.2, 0.16, cz - 1.3, 0x06d6a0, 'La legendaria gorra del guardia más chill de Hermosillo. ¡Acceso VIP al plantel!', 90);
    }
  });

  // Estacionamiento de Maestros (Sureste)
  mapFeatures.push({ x: 68, z: 66, w: 34, d: 18, color: '#3b4252' });
  const parkLot = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), mAsphalt);
  parkLot.rotation.x = -Math.PI / 2; parkLot.position.set(68, 0.04, 66); scene.add(parkLot);
  [58, 66, 74].forEach((cx, idx) => {
    const pCar = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.1), new THREE.MeshLambertMaterial({ color: [0x457b9d, 0xf1faee, 0x2a9d8f][idx] })); cb.position.y = 0.55; cb.castShadow = true; pCar.add(cb);
    const cc = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 2.0), new THREE.MeshLambertMaterial({ color: 0x2b2d42 })); cc.position.set(0, 1.18, -0.15); pCar.add(cc);
    pCar.position.set(cx, 0, 66); scene.add(pCar); addCollider(cx, 66, 2.2, 4.2, 1.6);
  });

  // ==================== PASILLOS GUINDAS + OPERACIÓN MOCHILA + LOCKERS ====================
  const hallZ = 72;
  mapFeatures.push({ x: 0, z: hallZ, w: 102, d: 10, color: '#7b1e32' });
  const hRoof = new THREE.Mesh(new THREE.BoxGeometry(102, 0.5, 9), mStucco); hRoof.position.set(0, 4.5, hallZ); hRoof.castShadow = true; scene.add(hRoof);
  const hTrim = new THREE.Mesh(new THREE.BoxGeometry(102.4, 0.45, 9.4), mGuinda); hTrim.position.set(0, 4.75, hallZ); scene.add(hTrim);
  for (let cx = -46; cx <= 46; cx += 8) {
    if (Math.abs(cx) < 6) continue;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.5, 0.65), mGuinda); col.position.set(cx, 2.25, hallZ - 4); col.castShadow = true; scene.add(col); addCollider(cx, hallZ - 4, 0.7, 0.7, 4.5);
  }
  const yStep = new THREE.Mesh(new THREE.BoxGeometry(78, 0.24, 1.3), mYellow); yStep.position.set(0, 0.12, hallZ - 4.8); scene.add(yStep);
  addWalkable(-39, 39, hallZ - 5.5, hallZ - 4.1, () => 0.24);
  const bRamp = new THREE.Mesh(new THREE.BoxGeometry(78, 0.08, 0.9), mBlue); bRamp.position.set(0, 0.05, hallZ - 6.1); scene.add(bRamp);

  // Arco Detector de Operación Mochila
  const bpArch = new THREE.Group();
  [-1.8, 1.8].forEach(ox => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.5), mSteel); post.position.set(ox, 1.6, 0); bpArch.add(post);
  });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.55, 0.6), mGuinda); topBar.position.set(0, 3.3, 0); bpArch.add(topBar);
  const bpSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.75), new THREE.MeshBasicMaterial({ map: signTex("OPERACIÓN MOCHILA", "FILTRO PREVENTIVO (E)", "#1d3557") }));
  bpSign.position.set(0, 3.95, 0); bpArch.add(bpSign);
  bpArch.position.copy(backpackArchPos); scene.add(bpArch);

  const mLocker = new THREE.MeshLambertMaterial({ color: 0x457b9d });
  for (let lx = -38; lx <= 38; lx += 12) {
    if (Math.abs(lx) < 10) continue;
    const lk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 0.7), mLocker);
    lk.position.set(lx, 1.0, hallZ + 3.6); lk.castShadow = true; scene.add(lk);
    addCollider(lx, hallZ + 3.6, 2.6, 0.7, 2.0);
  }

  // Bancas y bebederos del patio
  const mBin = new THREE.MeshLambertMaterial({ color: 0x2d6a4f });
  [[-14, 34], [18, 34], [-14, -4], [18, -4], [24, 52]].forEach(([bx, bz]) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 0.9), mWood);
    bench.position.set(bx, 0.45, bz); bench.castShadow = true; scene.add(bench);
    addCollider(bx, bz, 2.8, 0.9, 0.9);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 8), mBin);
    bin.position.set(bx + 2.0, 0.42, bz); bin.castShadow = true; scene.add(bin);
  });

  // ==================== GRAN DOMO CENTRAL + ESTRADO DE PIEDRA + BANDERA ====================
  const dX = 2, dZ = 14;
  mapFeatures.push({ x: dX, z: dZ, w: 38, d: 30, color: '#e9ecef' });
  [-17, -5.6, 5.6, 17].forEach(ox => {
    [-13, 13].forEach(oz => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.58, 8.6, 0.58), mSteel); col.position.set(dX + ox, 4.3, dZ + oz); col.castShadow = true; scene.add(col); addCollider(dX + ox, dZ + oz, 0.7, 0.7, 8.6);
    });
  });
  const dRoofL = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 15.6), mCorr); dRoofL.position.set(dX, 9.2, dZ - 7.3); dRoofL.rotation.x = 0.13; dRoofL.castShadow = true; scene.add(dRoofL);
  const dRoofR = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 15.6), mCorr); dRoofR.position.set(dX, 9.2, dZ + 7.3); dRoofR.rotation.x = -0.13; dRoofR.castShadow = true; scene.add(dRoofR);

  const stX = dX, stZ = dZ + 18;
  const stStone = new THREE.Mesh(new THREE.BoxGeometry(25, 0.76, 6.4), mStone); stStone.position.set(stX, 0.38, stZ); stStone.castShadow = true; stStone.receiveShadow = true; scene.add(stStone);
  const stRim = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.16, 6.8), mGuinda); stRim.position.set(stX, 0.78, stZ); scene.add(stRim);
  addWalkable(stX - 12.7, stX + 12.7, stZ - 3.4, stZ + 3.4, () => 0.86);
  const stSteps = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 1.5), mYellow); stSteps.position.set(stX, 0.2, stZ - 3.9); scene.add(stSteps);
  addWalkable(stX - 2.7, stX + 2.7, stZ - 4.8, stZ - 3.2, () => 0.44);

  const pX = dX + 19, pZ = dZ + 22;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 15, 10), mStucco); pole.position.set(pX, 7.5, pZ); scene.add(pole); addCollider(pX, pZ, 0.5, 0.5, 15);
  flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.1, 12, 4), new THREE.MeshLambertMaterial({ map: texFlag, side: THREE.DoubleSide }));
  flagMesh.position.set(pX + 1.75, 13.5, pZ); scene.add(flagMesh);

  // ==================== 2. EDIFICIO DE 2 PISOS (PLANTA BAJA CON INTERIOR + 2DO PISO + AZOTEA) ====================
  const b2X = 38, b2Z = 34, b2W = 24, b2D = 11, b2H = 8.4;
  mapFeatures.push({ x: b2X, z: b2Z, w: b2W, d: b2D, color: '#f4c430' });

  // Planta baja abierta con interior accesible (z de 31.1 a 39.5)
  const b2Floor = new THREE.Mesh(new THREE.BoxGeometry(b2W - 0.2, 0.16, 8.2), mTile);
  b2Floor.position.set(b2X, 0.08, b2Z + 1.3); b2Floor.receiveShadow = true; scene.add(b2Floor);
  addWalkable(b2X - b2W / 2, b2X + b2W / 2, b2Z - 2.8, b2Z + 5.4, () => 0.16);

  // Paredes planta baja (puerta al Norte z=31.1 centrada en b2X)
  const pbH = 4.15;
  const pbS = new THREE.Mesh(new THREE.BoxGeometry(b2W, pbH, 0.36), mFacade); pbS.position.set(b2X, pbH / 2, b2Z + 5.4); scene.add(pbS); addCollider(b2X, b2Z + 5.4, b2W, 0.4, pbH);
  const pbW = new THREE.Mesh(new THREE.BoxGeometry(0.36, pbH, 8.4), mStucco); pbW.position.set(b2X - b2W / 2, pbH / 2, b2Z + 1.3); scene.add(pbW); addCollider(b2X - b2W / 2, b2Z + 1.3, 0.4, 8.4, pbH);
  const pbE = new THREE.Mesh(new THREE.BoxGeometry(0.36, pbH, 8.4), mStucco); pbE.position.set(b2X + b2W / 2, pbH / 2, b2Z + 1.3); scene.add(pbE); addCollider(b2X + b2W / 2, b2Z + 1.3, 0.4, 8.4, pbH);
  const pbNL = new THREE.Mesh(new THREE.BoxGeometry(10.0, pbH, 0.36), mFacade); pbNL.position.set(b2X - 7.0, pbH / 2, b2Z - 2.8); scene.add(pbNL); addCollider(b2X - 7.0, b2Z - 2.8, 10.0, 0.4, pbH);
  const pbNR = new THREE.Mesh(new THREE.BoxGeometry(10.0, pbH, 0.36), mFacade); pbNR.position.set(b2X + 7.0, pbH / 2, b2Z - 2.8); scene.add(pbNR); addCollider(b2X + 7.0, b2Z - 2.8, 10.0, 0.4, pbH);
  const pbSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshBasicMaterial({ map: signTex("SALA DE TROFEOS Y PC", "PLANTA BAJA • ENTRA", "#7b1e32") }));
  pbSign.position.set(b2X, 3.45, b2Z - 3.05); pbSign.rotation.y = Math.PI; scene.add(pbSign);

  // Mobiliario interior planta baja del Edificio Amarillo
  for (let px = -8; px <= 8; px += 4) {
    if (Math.abs(px) < 2) continue;
    const dsk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 1.0), mWood); dsk.position.set(b2X + px, 0.55, b2Z + 3.6); scene.add(dsk);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.1), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 })); scr.position.set(b2X + px, 1.25, b2Z + 3.8); scene.add(scr);
  }
  addInteriorEgg('egg_edif2', 'Trofeo Dorado del 011', 'Edificio 2 Pisos (Planta Baja)', b2X, 0.16, b2Z + 3.5, 0xffd166, '¡La copa invicta de campeonatos escolares escondida en la galería del Mural Amarillo!', 120);

  // Segundo piso y azotea intactos
  const b2Upper = new THREE.Mesh(new THREE.BoxGeometry(b2W, b2H - pbH, b2D - 2.6), mFacade);
  b2Upper.position.set(b2X, pbH + (b2H - pbH) / 2, b2Z + 1.3); b2Upper.castShadow = true; b2Upper.receiveShadow = true; scene.add(b2Upper);
  addCollider(b2X, b2Z + 1.3, b2W, b2D - 2.6, b2H, pbH);

  const b2Roof = new THREE.Mesh(new THREE.BoxGeometry(b2W + 1.4, 0.45, b2D + 1.4), mRoofRed); b2Roof.position.set(b2X, b2H + 0.2, b2Z); b2Roof.castShadow = true; b2Roof.receiveShadow = true; scene.add(b2Roof);
  addWalkable(b2X - b2W / 2 - 0.7, b2X + b2W / 2 + 0.7, b2Z - b2D / 2 - 0.7, b2Z + b2D / 2 + 0.7, () => b2H + 0.44);

  const f2Slab = new THREE.Mesh(new THREE.BoxGeometry(b2W, 0.35, 3.0), mConcrete); f2Slab.position.set(b2X, 4.15, b2Z - 4.0); f2Slab.castShadow = true; scene.add(f2Slab);
  addWalkable(b2X - b2W / 2, b2X + b2W / 2, b2Z - 5.5, b2Z - 2.5, () => 4.34);
  for (let cx = -11; cx <= 11; cx += 5.5) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, b2H, 0.45), mGuinda); col.position.set(b2X + cx, b2H / 2, b2Z - 5.2); scene.add(col); addCollider(b2X + cx, b2Z - 5.2, 0.5, 0.5, 4.0);
  }
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(b2W, 0.14, 0.12), mSteel); rail2.position.set(b2X, 5.25, b2Z - 5.4); scene.add(rail2); addCollider(b2X, b2Z - 5.45, b2W, 0.2, 5.6, 4.2);

  const mural = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 6.2), new THREE.MeshLambertMaterial({ map: texMural }));
  mural.position.set(b2X - b2W / 2 - 0.18, 4.4, b2Z + 1.3); mural.rotation.y = -Math.PI / 2; scene.add(mural);

  portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 12, 24), new THREE.MeshBasicMaterial({ color: 0x9b5de5 }));
  portalRing.position.set(b2X + b2W / 2 + 1.2, 1.8, b2Z + 1.3); portalRing.rotation.y = Math.PI / 2; scene.add(portalRing);

  const stSX = b2X - b2W / 2 - 2.0, stSZ0 = b2Z - 14.0, stSZ1 = b2Z - 4.2;
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.75), i % 2 === 0 ? mConcrete : mYellow);
    step.position.set(stSX, t * 4.3, stSZ0 + t * (stSZ1 - stSZ0)); step.castShadow = true; step.receiveShadow = true; scene.add(step);
  }
  const land2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 3.0), mConcrete); land2.position.set(stSX + 0.3, 4.15, b2Z - 4.0); scene.add(land2);
  addWalkable(stSX - 1.5, stSX + 1.8, b2Z - 5.5, b2Z - 2.5, () => 4.34);
  addWalkable(stSX - 1.4, stSX + 1.4, stSZ0 - 0.5, stSZ1 + 0.5, (x, z) => Math.max(0, Math.min(1, (z - stSZ0) / (stSZ1 - stSZ0))) * 4.34);
  addJumpPad(b2X + 9.5, 4.34, b2Z - 4.0, 13.5);

  throneGroup = new THREE.Group();
  const mRec = new THREE.MeshLambertMaterial({ color: 0x7b4b2a });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 1.5), mRec); seat.position.y = 0.45; throneGroup.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 0.45), mRec); back.position.set(0, 1.25, -0.58); throneGroup.add(back);
  throneGroup.position.set(b2X - 5, b2H + 0.45, b2Z); scene.add(throneGroup);

  cosmicCore = new THREE.Group();
  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  cosmicCore.add(coreOrb, coreHalo);
  cosmicCore.position.set(b2X + 4, b2H + 1.8, b2Z); scene.add(cosmicCore);

  // ==================== 3 y 4. AULA 101 & LAB 102 (INTERIORES DETALLADOS + EASTER EGGS) ====================
  function buildRoom(rx, rz, title, sub, isLab) {
    buildInteriorBuilding({
      x: rx, z: rz, w: 13, d: 11, h: 4.5, doorSide: 'E', doorW: 3.6,
      wallMat: mFacade, roofMat: mStucco, floorMat: mTile, mapCol: isLab ? '#4895ef' : '#4cc9f0',
      title, sub: "ENTRA AQUÍ",
      populate: (cx, cz) => {
        const wb = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.8), new THREE.MeshBasicMaterial({ map: signTex(title, sub, "#ffffff", "#1d3557", "#495057") }));
        wb.position.set(cx, 2.3, cz - 5.2); scene.add(wb);

        // Extintor rojo y reloj de pared
        const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 8), new THREE.MeshLambertMaterial({ color: 0xd62828 }));
        ext.position.set(cx + 6.0, 1.3, cz + 2.6); scene.add(ext);
        const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        clk.rotation.x = Math.PI / 2; clk.position.set(cx + 4.4, 3.1, cz - 5.2); scene.add(clk);

        const mDesk = new THREE.MeshLambertMaterial({ color: isLab ? 0x2b3038 : 0x2a9d8f });
        const flaskCols = [0x4cc9f0, 0x06d6a0, 0xff4d8d, 0xffd166];
        let fi = 0;
        for (let dx = -3.6; dx <= 3.6; dx += 3.6) {
          for (let dz = -1.8; dz <= 2.4; dz += 2.1) {
            const desk = new THREE.Mesh(new THREE.BoxGeometry(isLab ? 2.5 : 1.35, 0.78, 0.85), mDesk);
            desk.position.set(cx + dx, 0.55, cz + dz); desk.castShadow = true; scene.add(desk);
            if (isLab) {
              const flask = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), new THREE.MeshBasicMaterial({ color: flaskCols[fi++ % flaskCols.length] }));
              flask.position.set(cx + dx + 0.5, 1.12, cz + dz); scene.add(flask);
            } else {
              const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
              book.position.set(cx + dx, 0.98, cz + dz); scene.add(book);
            }
          }
        }

        if (isLab) {
          const pTable = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.6), new THREE.MeshBasicMaterial({ map: signTex("TABLA PERIÓDICA", "H • He • Li • Be • B • C • N • O", "#1d3557") }));
          pTable.position.set(cx - 6.2, 2.3, cz); pTable.rotation.y = Math.PI / 2; scene.add(pTable);
          addInteriorEgg('egg_lab102', 'Matraz de Poción Guinda', 'Laboratorio 102', cx - 4.8, 0.16, cz - 3.6, 0xff4d8d, 'Fórmula secreta que evita que repruebes Química aunque explote la caldera.', 110);
        } else {
          addInteriorEgg('egg_aula101', 'Acordeón de Cálculo', 'Aula 101', cx - 4.8, 0.16, cz - 3.6, 0x4cc9f0, 'El legendario acordeón con todas las integrales resueltas escondido detrás del pizarrón.', 100);
        }
      }
    });
  }
  buildRoom(-40, -22, "AULA 101", "CÁLCULO Y FÍSICA • CBTIS 011", false);
  buildRoom(-40, -38, "LAB 102", "QUÍMICA Y CALDERAS (¡CUIDADO!)", true);

  // ==================== 5. GRAN CAFETERÍA ESCOLAR + LA COOPERATIVA (INTERIOR COMPLETO) ====================
  buildInteriorBuilding({
    x: -22, z: 47, w: 15, d: 8.5, h: 4.3, doorSide: 'N', doorW: 4.2,
    wallMat: mStucco, roofMat: mCorr, floorMat: mCafeTile, mapCol: '#f77f00',
    title: "CAFETERÍA CBTIS 011", sub: "TORTAS • BURRITOS • CHILAQUILES • TIENDA (B)", signBg: "#e85d04",
    populate: (cx, cz) => {
      // Barra mostrador con vitrina iluminada y menú en la pared trasera
      const counter = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.05, 1.3), mDarkWood);
      counter.position.set(cx, 0.68, cz + 2.4); scene.add(counter);
      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.65, 0.9), mGlass);
      vitrine.position.set(cx - 1.5, 1.5, cz + 2.4); scene.add(vitrine);
      const menuSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.5), new THREE.MeshBasicMaterial({ map: signTex("MENÚ DE LA COOP", "BURRITOS $25 • TORTAS $35 • SODA $18", "#7b1e32") }));
      menuSign.position.set(cx, 2.8, cz + 3.95); menuSign.rotation.y = Math.PI; scene.add(menuSign);

      // Refrigeradores con bebidas de colores
      [-5.6, 5.6].forEach(ox => {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.0), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
        fr.position.set(cx + ox, 1.3, cz + 3.3); scene.add(fr);
        const frDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
        frDoor.position.set(cx + ox, 1.45, cz + 2.78); frDoor.rotation.y = Math.PI; scene.add(frDoor);
      });

      // Mesas de cafetería con sillas
      [[-4.2, -1.2], [0.5, -1.2], [4.6, -1.2]].forEach(([mx, mz]) => {
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.25), mWood); tbl.position.set(cx + mx, 0.85, cz + mz); scene.add(tbl);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.72, 8), mSteel); leg.position.set(cx + mx, 0.45, cz + mz); scene.add(leg);
        [-0.85, 0.85].forEach(sz => {
          const ch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.36), new THREE.MeshLambertMaterial({ color: 0xf4a261 }));
          ch.position.set(cx + mx, 0.38, cz + mz + sz); scene.add(ch);
        });
      });

      // Ventilador de techo giratorio
      const fanG = new THREE.Group();
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 8), mSteel); fanG.add(hub);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.22), mDarkWood);
        blade.rotation.y = (b * Math.PI) / 2; fanG.add(blade);
      }
      fanG.position.set(cx, 3.9, cz); scene.add(fanG); ceilingFans.push(fanG);

      addInteriorEgg('egg_cafe', 'Burrito de Machaca Cósmico', 'Cafetería CBTIS 011', cx + 4.8, 0.16, cz + 1.2, 0xff9f1c, 'El legendario burrito recién hecho con salsa de la abuela que restaura energías.', 105);
    }
  });

  // ==================== CANCHAS DE BÁSQUETBOL + GRADAS + VOLEIBOL + KAIJU ====================
  const mCourt = new THREE.MeshLambertMaterial({ map: texCourt });
  const cZ = 24;
  [-60, -42].forEach(cx => {
    mapFeatures.push({ x: cx, z: cZ, w: 14, d: 28, color: '#7b1e32' });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(14, 28), mCourt); cm.rotation.x = -Math.PI / 2; cm.position.set(cx, 0.05, cZ); cm.receiveShadow = true; scene.add(cm);
    [-13.0, 13.0].forEach(oz => {
      const dir = oz > 0 ? -1 : 1, g = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.9, 0.36), mGuinda); mast.position.set(0, 1.95, -dir * 0.3); g.add(mast);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.1), mStucco); board.position.set(0, 3.4, dir * 0.9); g.add(board);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), new THREE.MeshLambertMaterial({ color: 0xff5400 }));
      rim.rotation.x = Math.PI / 2; rim.position.set(0, 3.1, dir * 1.54); g.add(rim);
      g.position.set(cx, 0, cZ + oz); scene.add(g); addCollider(cx, cZ + oz, 0.8, 0.8, 3.9);
    });
  });

  const grX = -73, grZ = 24;
  for (let i = 0; i < 3; i++) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45 + i * 0.45, 22), mConcrete);
    tier.position.set(grX - i * 1.15, (0.45 + i * 0.45) / 2, grZ); tier.castShadow = true; scene.add(tier);
    addWalkable(grX - i * 1.15 - 0.65, grX - i * 1.15 + 0.65, grZ - 11, grZ + 11, () => 0.45 + i * 0.45);
  }
  const grRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.24, 23), mCorr);
  grRoof.position.set(grX - 1.2, 4.4, grZ); grRoof.rotation.z = 0.14; scene.add(grRoof);

  // CANCHA DE VOLEIBOL CON BUSH, ISY, SHIMUUR Y MATEO
  const vX = -51, vZ = 52;
  mapFeatures.push({ x: vX, z: vZ, w: 18, d: 10, color: '#e76f51' });
  const vFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), new THREE.MeshLambertMaterial({ map: texVolleyCourt }));
  vFloor.rotation.x = -Math.PI / 2; vFloor.position.set(vX, 0.055, vZ); vFloor.receiveShadow = true; scene.add(vFloor);
  [-5.1, 5.1].forEach(oz => {
    const vPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), mSteel);
    vPost.position.set(vX, 1.3, vZ + oz); scene.add(vPost);
  });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.05), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
  net.rotation.y = Math.PI / 2; net.position.set(vX, 1.9, vZ); scene.add(net);
  const netBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 10.2), mGuinda);
  netBand.position.set(vX, 2.42, vZ); scene.add(netBand);

  const kidsCfg = [
    { name: "Bush", side: -1, baseX: -55.5, baseZ: 49.5, poloColor: "#1d3557", hasHoodie: false, hairStyle: "messy", skinColor: "#d9a482" },
    { name: "Isy (Novia de Bush)", side: -1, baseX: -55.5, baseZ: 54.5, poloColor: "#ff4d8d", hasHoodie: false, longHair: true, hairColor: "#4a192c", skinColor: "#e2b08d" },
    { name: "Shimuur", side: 1, baseX: -46.5, baseZ: 49.5, isBully: true, hoodieColor: "#2b2320", hasHoodie: true, skinColor: "#c98f66" },
    { name: "Mateo", side: 1, baseX: -46.5, baseZ: 54.5, poloColor: "#2a9d8f", hasHoodie: false, hairStyle: "curly", skinColor: "#dfab87" }
  ];
  const vPlayers = kidsCfg.map(kc => {
    const pm = buildCharMesh(kc);
    const pos = new THREE.Vector3(kc.baseX, 0, kc.baseZ);
    pm.root.position.copy(pos);
    pm.root.rotation.y = kc.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(pm.root);
    const bEl = document.createElement('div');
    bEl.className = 'npc-bubble'; bEl.style.display = 'none';
    document.getElementById('floating-layer').appendChild(bEl);
    return { name: kc.name, side: kc.side, baseZ: kc.baseZ, pos, velY: 0, bumpTimer: 0, mesh: pm, bubbleEl: bEl, bubbleTimer: 0 };
  });
  const vBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshLambertMaterial({ color: 0xfff8ec }));
  vBall.position.set(vX, 2.2, vZ); scene.add(vBall);
  volleyState = { center: new THREE.Vector3(vX, 0, vZ), ball: vBall, players: vPlayers, fromIdx: 0, toIdx: 2, t: 0, dur: 1.15, arcH: 3.1 };

  // Kaiju Ajolote Gigante (Easter Egg)
  kaijuAxolotl = new THREE.Group();
  const kPink = new THREE.MeshLambertMaterial({ color: 0xff85b3 }), kGill = new THREE.MeshLambertMaterial({ color: 0xff3377 });
  const kb = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 14), kPink); kb.scale.set(1, 1.3, 0.9); kb.position.y = 7.5; kaijuAxolotl.add(kb);
  const kh = new THREE.Mesh(new THREE.SphereGeometry(5.0, 16, 14), kPink); kh.position.y = 14.5; kaijuAxolotl.add(kh);
  [-1, 1].forEach(s => { for (let i = -1; i <= 1; i++) { const gl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.6, 6), kGill); gl.position.set(s * 6.5, 14.5 + i * 1.4, 0); gl.rotation.z = -s * 1.3; kaijuAxolotl.add(gl); } });
  kaijuAxolotl.position.set(-51, 0, 24); kaijuAxolotl.visible = false; scene.add(kaijuAxolotl);

  // JARDÍN REDES SOCIALES + GALLITO SUPREMO
  const gX = 6, gZ = -24;
  const gSign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.5), new THREE.MeshBasicMaterial({ map: signTex("Jardín Redes Sociales", "CBTIS 11 • ÁREA VERDE", "#2d6a4f") }));
  gSign.position.set(gX + 5.5, 2.5, gZ + 8.66); scene.add(gSign);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 0.65, 10), mStone); ped.position.set(gX + 2, 0.32, gZ - 13); scene.add(ped);
  roosterMesh = new THREE.Group();
  const rB = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), new THREE.MeshLambertMaterial({ color: 0xb54426 })); rB.position.y = 0.4; roosterMesh.add(rB);
  const rC = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.26), new THREE.MeshLambertMaterial({ color: 0xd62828 })); rC.position.set(0, 0.92, 0.28); roosterMesh.add(rC);
  roosterMesh.position.set(gX + 2, 0.65, gZ - 13); scene.add(roosterMesh);

  // ==================== 6 A 11. TODOS LOS EDIFICIOS DEL CAMPUS CON INTERIORES + EASTER EGGS ====================
  // 6. DIRECCIÓN Y SERVICIOS ESCOLARES
  buildInteriorBuilding({
    x: 60, z: -18, w: 28, d: 12, h: 5.2, doorSide: 'W', doorW: 4.0,
    wallMat: mFacade, roofMat: mRoofRed, floorMat: mTile, mapCol: '#a4382c',
    title: "DIRECCIÓN Y SERVICIOS", sub: "DGETI • VENTANILLA ESCOLAR (ENTRA)",
    populate: (cx, cz) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 5.2), mDarkWood); desk.position.set(cx - 5, 0.6, cz); scene.add(desk);
      const dirDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 4.4), mDarkWood); dirDesk.position.set(cx + 6.5, 0.6, cz); scene.add(dirDesk);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1), new THREE.MeshLambertMaterial({ color: 0x1b1d24 })); chair.position.set(cx + 9.2, 0.85, cz); scene.add(chair);
      [-3.2, -1.6, 1.6, 3.2].forEach(oz => {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.2), mSteel); cab.position.set(cx + 12.2, 1.15, cz + oz); scene.add(cab);
      });
      const wallSign = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.6), new THREE.MeshBasicMaterial({ map: signTex("DIRECCIÓN CBTIS 011", "ARCHIVO DEL EXPEDIENTE GUINDA", "#7b1e32") }));
      wallSign.position.set(cx + 13.6, 3.2, cz); wallSign.rotation.y = -Math.PI / 2; scene.add(wallSign);
      addInteriorEgg('egg_dir', 'Sello Maestro de 10 en Todo', 'Dirección Escolar', cx + 8.5, 0.16, cz - 3.8, 0xffd166, '¡El sello oficial de la Dirección que aprueba cualquier materia del semestre al instante!', 140);
    }
  });

  // 7. BIBLIOTECA Y CÓMPUTO
  buildInteriorBuilding({
    x: 60, z: 6, w: 28, d: 12, h: 5.2, doorSide: 'W', doorW: 4.0,
    wallMat: mFacade, roofMat: mRoofRed, floorMat: mWood, mapCol: '#a4382c',
    title: "BIBLIOTECA Y CÓMPUTO", sub: "SALA DIGITAL CBTIS 011 (ENTRA)",
    populate: (cx, cz) => {
      const bCols = [0xe63946, 0x457b9d, 0x2a9d8f, 0xf4a261, 0x9b5de5];
      [-7, 0, 7].forEach((ox, si) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.8, 7.2), mDarkWood); sh.position.set(cx + ox, 1.56, cz - 1.5); scene.add(sh);
        for (let row = 0; row < 3; row++) {
          const bk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 6.4), new THREE.MeshLambertMaterial({ color: bCols[(si + row) % bCols.length] }));
          bk.position.set(cx + ox, 0.9 + row * 0.72, cz - 1.5); scene.add(bk);
        }
      });
      [-6, 4].forEach(ox => {
        const rTbl = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 1.8), mWood); rTbl.position.set(cx + ox, 0.56, cz + 3.8); scene.add(rTbl);
        const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.35, 8), new THREE.MeshBasicMaterial({ color: 0x06d6a0 })); lamp.position.set(cx + ox, 1.2, cz + 3.8); scene.add(lamp);
      });
      addInteriorEgg('egg_biblio', 'Libro Prohibido de Código', 'Biblioteca y Cómputo', cx + 11.5, 0.16, cz - 3.8, 0x4cc9f0, 'Un manual antiguo lleno de trucos secretos de programación y respuestas de exámenes.', 115);
    }
  });

  // 8. TALLERES DE ESPECIALIDAD (ELECTRÓNICA Y MECÁNICA)
  buildInteriorBuilding({
    x: 56, z: -60, w: 32, d: 18, h: 7.0, doorSide: 'W', doorW: 5.0,
    wallMat: mFacade, roofMat: mCorr, floorMat: mIndFloor, mapCol: '#dee2e6',
    title: "TALLERES DE ESPECIALIDAD", sub: "ELECTRÓNICA • MECÁNICA (ENTRA)", signBg: "#1d3557",
    populate: (cx, cz) => {
      for (let tx = -9; tx <= 9; tx += 9) {
        const wb = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 2.0), mSteel); wb.position.set(cx + tx, 0.62, cz - 4.8); scene.add(wb);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.0), new THREE.MeshLambertMaterial({ color: 0xd62828 })); cab.position.set(cx + tx + 2.8, 0.95, cz - 7.4); scene.add(cab);
        const osc = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0x06d6a0 })); osc.position.set(cx + tx, 1.4, cz - 4.8); scene.add(osc);
      }
      // Motor / torno central
      const lathe = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 2.2), new THREE.MeshLambertMaterial({ color: 0x3a86ff })); lathe.position.set(cx + 4, 0.85, cz + 3.5); scene.add(lathe);
      addInteriorEgg('egg_taller', 'Robot Prototipo 011', 'Talleres de Especialidad', cx + 12.5, 0.16, cz + 5.5, 0x06d6a0, 'Un mini robot mecatrónico construido por alumnos de 6to que hace la tarea solo.', 130);
    }
  });

  // 9. AULAS EDIFICIO NORTE (BLOQUE B)
  buildInteriorBuilding({
    x: 22, z: -88, w: 40, d: 14, h: 6.2, doorSide: 'S', doorW: 4.5,
    wallMat: mFacade, roofMat: mRoofRed, floorMat: mTile, mapCol: '#a4382c',
    title: "AULAS EDIFICIO NORTE", sub: "BLOQUE B • SEMESTRES 4TO Y 6TO",
    populate: (cx, cz) => {
      const pBoard = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshBasicMaterial({ map: signTex("BLOQUE B — DIBUJO Y FÍSICA", "SEMESTRES 4TO Y 6TO", "#1b4332") }));
      pBoard.position.set(cx, 2.8, cz - 6.6); scene.add(pBoard);
      for (let ax = -13; ax <= 13; ax += 6.5) {
        for (let az = -2.5; az <= 2.5; az += 3.5) {
          const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.3), mWood);
          table.position.set(cx + ax, 0.58, cz + az); scene.add(table);
        }
      }
      addInteriorEgg('egg_norte', 'Gis Dorado de la Sabiduría', 'Aulas Edificio Norte', cx + 16.5, 0.16, cz - 4.5, 0xffd166, 'Dicen que si escribes una ecuación con este gis, el profe te exenta el parcial.', 110);
    }
  });

  // 10. SALA DE MAESTROS
  buildInteriorBuilding({
    x: -16, z: -62, w: 28, d: 11, h: 5.0, doorSide: 'S', doorW: 3.8,
    wallMat: mFacade, roofMat: mRoofRed, floorMat: mWood, mapCol: '#a4382c',
    title: "SALA DE MAESTROS", sub: "ACADEMIAS Y ORIENTACIÓN (ENTRA)",
    populate: (cx, cz) => {
      const mTable = new THREE.Mesh(new THREE.BoxGeometry(10, 0.85, 2.8), mDarkWood); mTable.position.set(cx - 2, 0.58, cz); scene.add(mTable);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.5), new THREE.MeshLambertMaterial({ color: 0x7b1e32 })); sofa.position.set(cx + 8.5, 0.6, cz - 3.2); scene.add(sofa);
      const coffeeBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.1), mStucco); coffeeBar.position.set(cx - 10, 0.62, cz - 4.2); scene.add(coffeeBar);
      addInteriorEgg('egg_maestros', 'Taza Infinita de Café Docente', 'Sala de Maestros', cx - 10, 0.16, cz - 2.2, 0xf4a261, 'El combustible secreto que mantiene despiertos a los profesores desde las 7:00 AM.', 115);
    }
  });

  // 11. AUDITORIO Y AUDIOVISUAL
  buildInteriorBuilding({
    x: -64, z: -66, w: 24, d: 12, h: 5.4, doorSide: 'S', doorW: 4.2,
    wallMat: mFacade, roofMat: mCorr, floorMat: mWood, mapCol: '#ced4da',
    title: "AUDITORIO Y AUDIOVISUAL", sub: "EVENTOS CULTURALES (ENTRA)", signBg: "#3a0ca3",
    populate: (cx, cz) => {
      const stage = new THREE.Mesh(new THREE.BoxGeometry(18, 0.75, 3.6), mDarkWood); stage.position.set(cx, 0.52, cz - 3.8); scene.add(stage);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.2), new THREE.MeshBasicMaterial({ map: signTex("AUDITORIO CBTIS 011", "FESTIVAL DE TALENTOS • EN VIVO", "#13111c") }));
      screen.position.set(cx, 3.0, cz - 5.6); scene.add(screen);
      [-7.2, 7.2].forEach(ox => {
        const curt = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, 0.4), new THREE.MeshLambertMaterial({ color: 0x9d0208 }));
        curt.position.set(cx + ox, 2.5, cz - 5.3); scene.add(curt);
      });
      for (let rz = 0.6; rz <= 3.6; rz += 1.5) {
        const row = new THREE.Mesh(new THREE.BoxGeometry(15, 0.75, 0.75), new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
        row.position.set(cx, 0.52, cz + rz); scene.add(row);
      }
      addInteriorEgg('egg_audit', 'Micrófono de Oro del 011', 'Auditorio Audiovisual', cx, 0.9, cz - 3.4, 0xffd166, 'El micrófono mítico usado en el festival estudiantil del CBTIS 011.', 125);
    }
  });

  // ==================== PLAZA DILA COMPLETA + EL BILLAR EL 011 (SUR DE CALLE ALFREDO EGUIARTE) ====================
  mapFeatures.push({ x: 0, z: 134, w: 156, d: 34, color: '#c8bfb2' });
  const dilaFloor = new THREE.Mesh(new THREE.PlaneGeometry(162, 36), mPlazaPave);
  dilaFloor.rotation.x = -Math.PI / 2; dilaFloor.position.set(0, 0.035, 136); dilaFloor.receiveShadow = true; scene.add(dilaFloor);

  // Estacionamiento de Plaza Dila con líneas amarillas y autos
  for (let px = -66; px <= 66; px += 8) {
    if (Math.abs(px) < 12) continue;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.8), mYellow);
    line.rotation.x = -Math.PI / 2; line.position.set(px, 0.05, 122.5); scene.add(line);
  }
  [[-44, 122.5, 0x3a86ff], [-16, 122.5, 0xf1faee], [32, 122.5, 0xff5400]].forEach(([ax, az, col]) => {
    const pCar = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.1), new THREE.MeshLambertMaterial({ color: col })); cb.position.y = 0.55; cb.castShadow = true; pCar.add(cb);
    const cc = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 2.0), new THREE.MeshLambertMaterial({ color: 0x2b2d42 })); cc.position.set(0, 1.18, -0.15); pCar.add(cc);
    pCar.position.set(ax, 0, az); scene.add(pCar); addCollider(ax, az, 2.2, 4.2, 1.6);
  });

  // Tótem Gigante Iluminado "PLAZA DILA"
  const totG = new THREE.Group();
  const totBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.8, 0.9), new THREE.MeshLambertMaterial({ color: 0x1d3557 }));
  totBase.position.y = 3.9; totBase.castShadow = true; totG.add(totBase);
  const totSignF = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.8), new THREE.MeshBasicMaterial({ map: signTex("PLAZA DILA", "PIZZA • NIKE • SUSHI • BILLAR", "#ff5400") }));
  totSignF.position.set(0, 4.1, -0.48); totSignF.rotation.y = Math.PI; totG.add(totSignF);
  const totSignB = totSignF.clone(); totSignB.rotation.y = 0; totSignB.position.z = 0.48; totG.add(totSignB);
  totG.position.set(-4, 0, 120.5); scene.add(totG); addCollider(-4, 120.5, 2.6, 1.0, 7.8);

  // Jardineras verdes de Plaza Dila
  addGreenArea(-68, 122, 14, 5, true);
  addGreenArea(72, 122, 14, 5, true);

  // 12. NIKE FACTORY STORE (Plaza Dila Oeste)
  buildInteriorBuilding({
    x: -54, z: 136, w: 18, d: 13, h: 5.2, doorSide: 'N', doorW: 4.0,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x212529 }), roofMat: mCorr, floorMat: mTile, mapCol: '#212529',
    title: "NIKE FACTORY STORE", sub: "PLAZA DILA • TENIS & MODA", signBg: "#111111",
    populate: (cx, cz) => {
      const boxM = new THREE.MeshLambertMaterial({ color: 0xff6b2b });
      for (let sx = -6; sx <= 6; sx += 3) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.8), mSteel); rack.position.set(cx + sx, 1.25, cz + 5.2); scene.add(rack);
        const shoeBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.55), boxM); shoeBox.position.set(cx + sx, 1.5, cz + 5.0); scene.add(shoeBox);
      }
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.6, 12), mStucco); pod.position.set(cx, 0.45, cz); scene.add(pod);
      addInteriorEgg('egg_nike', 'Jordan Guindas Ed. 011', 'Nike Factory Store', cx, 0.78, cz, 0xff5400, '¡Un par único de tenis edición CBTIS 011 que dan estilo supremo!', 130);
    }
  });

  // 13. EL MANDADITO (Plaza Dila)
  buildInteriorBuilding({
    x: -28, z: 136, w: 18, d: 13, h: 5.2, doorSide: 'N', doorW: 4.0,
    wallMat: new THREE.MeshLambertMaterial({ color: 0xf4a261 }), roofMat: mStucco, floorMat: mTile, mapCol: '#f4a261',
    title: "EL MANDADITO", sub: "COMBO ENERGÍA + ESCUDO ($65)", signBg: "#1d3557",
    populate: (cx, cz) => {
      [-4.2, 1.2].forEach(ax => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 6.2), mSteel); shelf.position.set(cx + ax, 1.15, cz + 0.5); scene.add(shelf);
        const snacks = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 5.4), new THREE.MeshLambertMaterial({ color: ax < 0 ? 0xff4d8d : 0xffd166 }));
        snacks.position.set(cx + ax, 1.55, cz + 0.5); scene.add(snacks);
      });
      const reg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.4), mDarkWood); reg.position.set(cx + 5.8, 0.65, cz - 2.5); scene.add(reg);
      addInteriorEgg('egg_mandadito', 'Soda Dorada Retro 1998', 'El Mandadito', cx - 6.5, 0.16, cz + 4.4, 0xffd166, 'Una botella de colección escondida en el fondo del refrigerador de El Mandadito.', 100);
    }
  });

  // 14. RYOGA SUSHI (Plaza Dila Centro)
  buildInteriorBuilding({
    x: -4, z: 137, w: 15, d: 12, h: 5.0, doorSide: 'N', doorW: 3.6,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x2b1d24 }), roofMat: mRoofRed, floorMat: mWood, mapCol: '#9d0208',
    title: "RYOGA SUSHI", sub: "ROLLOS ESTILO HERMOSILLO", signBg: "#9d0208",
    populate: (cx, cz) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.0, 1.4), mDarkWood); bar.position.set(cx, 0.65, cz + 3.2); scene.add(bar);
      [-3, 0, 3].forEach(lx => {
        const lant = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe63946 }));
        lant.position.set(cx + lx, 3.6, cz + 1.5); scene.add(lant);
      });
      addInteriorEgg('egg_sushi', 'Rollo Legendario Sonora', 'Ryoga Sushi', cx + 4.8, 0.16, cz + 4.4, 0xe63946, 'Un rollo empanizado con carne asada, aguacate y salsa tampico dorada.', 115);
    }
  });

  // 15. LITTLE CAESAR'S PIZZA (Plaza Dila)
  buildInteriorBuilding({
    x: 19, z: 136, w: 20, d: 13, h: 5.4, doorSide: 'N', doorW: 4.2,
    wallMat: new THREE.MeshLambertMaterial({ color: 0xff6b2b }), roofMat: mStucco, floorMat: mCafeTile, mapCol: '#ff5400',
    title: "Little Caesar's Pizza", sub: "PLAZA DILA • HOT-N-READY ($70)", signBg: "#ff5400",
    populate: (cx, cz) => {
      const cnt = new THREE.Mesh(new THREE.BoxGeometry(11, 1.05, 1.4), new THREE.MeshLambertMaterial({ color: 0x212529 }));
      cnt.position.set(cx, 0.68, cz + 2.2); scene.add(cnt);
      for (let b = 0; b < 5; b++) {
        const pbox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), new THREE.MeshLambertMaterial({ color: 0xff9f1c }));
        pbox.position.set(cx - 3.2, 1.28 + b * 0.15, cz + 2.2); scene.add(pbox);
      }
      const oven = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 2.0), mSteel); oven.position.set(cx + 3.5, 1.25, cz + 4.8); scene.add(oven);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.75), new THREE.MeshBasicMaterial({ color: 0xff5400 })); glow.position.set(cx + 3.5, 1.4, cz + 3.75); glow.rotation.y = Math.PI; scene.add(glow);
      addInteriorEgg('egg_pizza', 'Caja Hot-N-Ready Infinita', "Little Caesar's Pizza", cx - 6.8, 0.16, cz + 4.4, 0xff5400, '¡Siempre calientita! Nunca se le acaban las rebanadas de pepperoni.', 120);
    }
  });

  // ==================== 16. EL BILLAR ("BILLAR EL 011 • POOL CLUB") ====================
  buildInteriorBuilding({
    x: 52, z: 136, w: 26, d: 15, h: 5.6, doorSide: 'N', doorW: 4.4,
    wallMat: new THREE.MeshLambertMaterial({ color: 0x1b1727 }), roofMat: mCorr, floorMat: mWood, mapCol: '#7209b7',
    title: "BILLAR EL 011 • POOL CLUB", sub: "BOLA 8 • MESAS PRO • ENTRA (E)", signBg: "#3a0ca3",
    populate: (cx, cz) => {
      // Marco neón brillante en la fachada y el interior
      const neonMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.9 });
      neonMeshes.push(neonMat);
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(16, 0.18, 0.18), neonMat);
      neonBar.position.set(cx, 4.9, cz - 7.75); scene.add(neonBar);

      const neonWall = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.0), new THREE.MeshBasicMaterial({ map: signTex("POOL CLUB EL 011", "TORNEO BOLA 8 • HERMOSILLO", "#13111c", "#4cc9f0", "#ff4d8d") }));
      neonWall.position.set(cx, 3.2, cz + 7.1); neonWall.rotation.y = Math.PI; scene.add(neonWall);

      // 3 Mesas de Billar 3D ultra detalladas
      const ballCols = [0xffd166, 0x3a86ff, 0xe63946, 0x9b5de5, 0xf77f00, 0x06d6a0, 0x7b1e32, 0x111111];
      [-7.2, 0, 7.2].forEach((ox, idx) => {
        const tg = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.34, 5.4), mDarkWood); frame.position.y = 0.92; frame.castShadow = true; tg.add(frame);
        const felt = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.38, 4.95), mFelt); felt.position.y = 0.92; tg.add(felt);
        [[-1.3, -2.3], [1.3, -2.3], [-1.3, 2.3], [1.3, 2.3]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.85, 8), mDarkWood);
          leg.position.set(lx, 0.42, lz); tg.add(leg);
        });
        // 6 troneras negras
        [[-1.3, -2.35], [1.3, -2.35], [-1.35, 0], [1.35, 0], [-1.3, 2.35], [1.3, 2.35]].forEach(([px, pz]) => {
          const pk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.4, 8), new THREE.MeshBasicMaterial({ color: 0x050508 }));
          pk.position.set(px, 0.93, pz); tg.add(pk);
        });
        // Triángulo de bolas + bola blanca + taco
        const cueBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        cueBall.position.set(0, 1.22, -1.35); tg.add(cueBall);
        let bi = 0;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c <= r; c++) {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshLambertMaterial({ color: ballCols[bi++ % ballCols.length] }));
            b.position.set((c - r / 2) * 0.24, 1.22, 0.85 + r * 0.22); tg.add(b);
          }
        }
        const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 2.6, 6), mWood);
        cue.rotation.x = Math.PI / 2; cue.rotation.z = 0.15; cue.position.set(1.52, 1.15, -0.3); tg.add(cue);

        // Lámpara verde clásica colgando sobre cada mesa
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), mSteel); cord.position.y = 4.2; tg.add(cord);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.45, 10), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
        shade.position.y = 3.1; tg.add(shade);

        tg.position.set(cx + ox, 0.16, cz + 0.4);
        scene.add(tg);
        addCollider(cx + ox, cz + 0.4, 3.2, 5.4, 1.2);

        // Mesa central jugable interactiva
        if (idx === 1) {
          const poolTag = makeTag(tg, "Jugar Billar", "🎱");
          poolTag.position.y = 2.45;
          registerInteractiveProp({
            name: "Mesa de Billar Pro",
            role: "Billar El 011 • Minijuego Bola 8",
            tag: poolTag,
            pos: new THREE.Vector3(cx, 0.16, cz - 2.6),
            getDialogue: () => ({
              text: "¡Mesa lista en Billar El 011! Tienes la Bola 8 en línea. Elige tu tiro para apostar y ganar dinero y reputación:",
              choices: [
                {
                  label: "🎱 Tiro Seguro a la Esquina (75% éxito • +$45)",
                  action: () => {
                    audio.playClick();
                    if (Math.random() < 0.75) {
                      state.money += 45; state.rep += 6; gainXP(25); audio.playMoney(); updateHUD();
                      spawnParticles(new THREE.Vector3(cx, 1.5, cz + 0.4), 14, 0x06d6a0, 4, 3, 0.6, 0.15);
                      showToast("🎱 ¡BUEN TIRO! Embocaste la Bola 8 (+$45 y +6 Rep)", "#06d6a0");
                    } else { audio.playWrong(); showToast("🎱 ¡Casi! Rebotó en la banda.", "#ef476f"); }
                  }
                },
                {
                  label: "🔥 Carambola con Efecto (45% éxito • +$120)",
                  action: () => {
                    audio.playClick();
                    if (Math.random() < 0.45) {
                      state.money += 120; state.rep += 15; gainXP(55); audio.playFanfare(); updateHUD();
                      spawnParticles(new THREE.Vector3(cx, 1.5, cz + 0.4), 22, 0xffd166, 6, 4, 0.75, 0.18);
                      showToast("🏆 ¡TIRO DE FANTASÍA! Todo el billar aplaude (+$120 y +15 Rep)", "#ffd166");
                    } else { audio.playWrong(); showToast("🎱 Se fue la bola blanca a la tronera... ¡falta!", "#ef476f"); }
                  }
                },
                { label: "Salir de la mesa", close: true }
              ]
            })
          });
        }
      });

      // Barra lateral con bancos y rockola neón
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 8.5), mDarkWood); bar.position.set(cx - 11.4, 0.68, cz + 1.0); scene.add(bar);
      for (let bz = -2.2; bz <= 4.2; bz += 1.6) {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.75, 8), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
        stool.position.set(cx - 10.1, 0.52, cz + bz); scene.add(stool);
      }
      const juke = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 1.4), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
      juke.position.set(cx + 11.5, 1.2, cz - 4.2); scene.add(juke);

      addInteriorEgg('egg_billar', 'Bola 8 Mágica del 011', 'Billar El 011', cx + 11.0, 0.16, cz + 5.2, 0x9b5de5, 'Le preguntas si vas a pasar Cálculo y siempre responde: "¡Simón compa, con 10!"', 150);
    }
  });

  // Antena parabólica giratoria
  dishAntenna = new THREE.Group();
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.8, 8), mSteel);
  dBase.position.y = 0.9; dishAntenna.add(dBase);
  const dBowl = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), mStucco);
  dBowl.position.set(0, 2.2, 0); dBowl.rotation.x = Math.PI * 0.72; dishAntenna.add(dBowl);
  dishAntenna.position.set(60, 5.6, -18); scene.add(dishAntenna);

  // Nubes 3D desplazándose
  const mCloud = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 + j * 0.8, 1), mCloud);
      puff.position.set((j - 1) * 3.2, (j % 2) * 1.1, 0); puff.scale.set(1.3, 0.65, 1); cg.add(puff);
    }
    cg.position.set(-150 + i * 30, 48 + (i % 3) * 7, -110 + (i % 4) * 75);
    scene.add(cg); clouds.push(cg);
  }

  // Baliza de luz vertical 3D para objetivo activo
  objectiveBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.55, 28, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  objectiveBeacon.position.set(6, 14, 24);
  scene.add(objectiveBeacon);

  // Árboles frondosos, Jacarandas moradas y Palmeras de Hermosillo
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7a543e });
  const leafCols = [0x2d6a4f, 0x40916c, 0x52b788, 0x9b5de5].map(c => new THREE.MeshLambertMaterial({ color: c }));
  [
    [-22,10,1.3,0],[-22,-16,1.2,1],[24,-22,1.2,2],[24,-4,1.15,0],[-82,-10,1.35,1],[-82,56,1.3,2],[-26,56,1.2,0],[26,56,1.2,1],
    [82,-38,1.25,2],[82,30,1.2,0],[-62,-44,1.3,1],[10,-46,1.25,2],[-48,-92,1.3,0],[62,-92,1.25,1],[-66,86,1.35,3],[66,86,1.35,3],
    [-46,86,1.2,1],[46,86,1.2,2],[0,-24,1.3,0],[14,-28,1.2,3],[-86,10,1.35,3],[-86,38,1.3,1],[-40,-64,1.25,3],[84,-16,1.3,1],
    [84,12,1.25,2],[2,-48,1.2,3],[-68,122,1.15,3],[72,122,1.15,1]
  ].forEach(([tx,tz,sc,ci]) => {
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.48 * sc, 2.8 * sc, 7), trunkMat); tr.position.y = 1.4 * sc; tr.castShadow = true; g.add(tr);
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 * sc, 1), leafCols[ci % leafCols.length]); c.position.y = 3.8 * sc; c.castShadow = true; g.add(c);
    g.position.set(tx, 0, tz); scene.add(g); addCollider(tx, tz, 0.8 * sc, 0.8 * sc, 3.2);
  });

  // Palmeras altas en el acceso, jardines y Plaza Dila
  [[-20, 86], [20, 86], [-32, 86], [32, 86], [-10, -14], [20, -14], [-40, 102], [44, 102], [-64, 122], [68, 122], [6, 121]].forEach(([px, pz]) => {
    const pg = new THREE.Group();
    const pTr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 7.2, 8), trunkMat); pTr.position.y = 3.6; pTr.castShadow = true; pg.add(pTr);
    for (let a = 0; a < 6; a++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 2.8), leafCols[1]);
      frond.position.set(Math.sin(a * Math.PI / 3) * 1.2, 7.1, Math.cos(a * Math.PI / 3) * 1.2);
      frond.rotation.y = a * Math.PI / 3; frond.rotation.x = 0.35; pg.add(frond);
    }
    pg.position.set(px, 0, pz); scene.add(pg); addCollider(px, pz, 0.6, 0.6, 5.0);
  });

  // ==================== DIMENSIÓN INFIERNO ("EL INFRAMUNDO DEL 011") ====================
  const hX = 240, hZ = 0;
  hellLavaMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshBasicMaterial({ color: 0xff4800 }));
  hellLavaMesh.rotation.x = -Math.PI / 2; hellLavaMesh.position.set(hX, -0.35, hZ); scene.add(hellLavaMesh);

  const mObsidian = new THREE.MeshLambertMaterial({ color: 0x1e1624 });
  const mHellTrim = new THREE.MeshLambertMaterial({ color: 0x9d0208 });
  function addHellPlatform(px, pz, w, d) {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, d), mObsidian);
    plat.position.set(px, -0.1, pz); plat.receiveShadow = true; scene.add(plat);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.18, d + 0.3), mHellTrim);
    rim.position.set(px, 0.25, pz); scene.add(rim);
    addWalkable(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, () => 0.34);
  }
  addHellPlatform(hX, hZ + 12, 34, 34);
  addHellPlatform(hX, hZ - 14, 10, 22);
  addHellPlatform(hX, hZ - 32, 24, 18);
  addHellPlatform(hX - 23, hZ + 12, 16, 8);
  addHellPlatform(hX - 35, hZ + 12, 12, 12);
  addHellPlatform(hX + 23, hZ + 12, 16, 8);
  addHellPlatform(hX + 35, hZ + 12, 12, 12);

  [[hX - 14, hZ + 25], [hX + 14, hZ + 25], [hX - 14, hZ - 2], [hX + 14, hZ - 2], [hX - 10, hZ - 38], [hX + 10, hZ - 38]].forEach(([tx, tz]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), mObsidian); pil.position.set(tx, 2.6, tz); scene.add(pil);
    const fl = spawnVolumetricFire(tx, 5.2, tz, 0.85);
    hellTorches.push(fl);
  });

  [[hX - 35, hZ + 12], [hX + 35, hZ + 12], [hX, hZ - 36]].forEach(([sx, sz], idx) => {
    const sg = new THREE.Group();
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 10), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    scroll.rotation.z = Math.PI / 4;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    sg.add(scroll, halo);
    sg.position.set(sx, 1.5, sz); scene.add(sg);
    const tag = makeTag(sg, `Boleta Perdida #${idx + 1}`, "📜");
    hellSouls.push({ mesh: sg, tag, pos: new THREE.Vector3(sx, 0.34, sz), collected: false });
  });

  hellPortalReturn = new THREE.Group();
  const rRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.2, 12, 26), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
  const rCore = new THREE.Mesh(new THREE.CircleGeometry(1.3, 22), new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  hellPortalReturn.add(rRing, rCore);
  hellPortalReturn.position.set(hX, 2.0, hZ + 25); scene.add(hellPortalReturn);
  makeTag(hellPortalReturn, "Volver al CBTIS 011", "🌀");

  hellPortalCampus = new THREE.Group();
  const cRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.2, 12, 24), new THREE.MeshBasicMaterial({ color: 0xff5400 }));
  const cCore = new THREE.Mesh(new THREE.CircleGeometry(1.25, 20), new THREE.MeshBasicMaterial({ color: 0xd00000, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
  hellPortalCampus.add(cRing, cCore);
  hellPortalCampus.position.set(-28, 1.9, -45); scene.add(hellPortalCampus);
  makeTag(hellPortalCampus, "Portal al Infierno", "🔥");

  [
    new THREE.Vector3(hX - 11, 0.34, hZ + 6),
    new THREE.Vector3(hX + 11, 0.34, hZ + 6),
    new THREE.Vector3(hX, 0.34, hZ - 12)
  ].forEach((ip, idx) => {
    const impProf = { name: `Diablillo #${idx + 1}`, isBully: true, hasHoodie: false, poloColor: "#9d0208", skinColor: "#e63946", scale: 0.85 };
    const im = buildCharMesh(impProf);
    const hornM = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    [-0.16, 0.16].forEach(hx => {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), hornM);
      h.position.set(hx, 0.42, 0.05); im.headG.add(h);
    });
    im.root.position.copy(ip);
    const tag = makeTag(im.root, `Diablillo #${idx + 1}`, "👿");
    scene.add(im.root);
    hellImps.push({ mesh: im, tag, pos: ip.clone(), hp: 75, alive: true, atkCD: 1.0 + idx * 0.4 });
  });

  const dProf = { name: "Demonio del Extraordinario", isBully: true, hasHoodie: true, hoodieColor: "#370617", skinColor: "#dc2f02", buildW: 1.35, scale: 1.35 };
  const dm = buildCharMesh(dProf);
  const hornM = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
  [-0.22, 0.22].forEach(hx => {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 7), hornM);
    h.position.set(hx, 0.48, 0.06); dm.headG.add(h);
  });
  const dPos = new THREE.Vector3(hX, 0.34, hZ - 31);
  dm.root.position.copy(dPos);
  const dTag = makeTag(dm.root, "Demonio del Extraordinario", "👹");
  scene.add(dm.root);
  hellDemon = { mesh: dm, tag: dTag, pos: dPos, hp: 340, maxHp: 340, alive: true, timer: 1.6 };

  // OVNI Jefe / Nave Nodriza
  ufoBoss = new THREE.Group();
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 9.5, 2.2, 24), new THREE.MeshStandardMaterial({ color: 0xadb5bd, metalness: 0.7, roughness: 0.25 }));
  ufoBoss.add(saucer);
  const domeU = new THREE.Mesh(new THREE.SphereGeometry(4.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.75 }));
  domeU.position.y = 1.0; ufoBoss.add(domeU);
  ufoShieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(10.8, 22, 16),
    new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.26, wireframe: true })
  );
  ufoShieldMesh.visible = false; ufoBoss.add(ufoShieldMesh);
  ufoBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 6.2, 24, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  ufoBeam.position.y = -12; ufoBoss.add(ufoBeam);
  ufoBoss.position.set(2, 22, 14); ufoBoss.visible = false; scene.add(ufoBoss);

  // Firulais (perrito callejero amigable)
  const fGroup = new THREE.Group();
  const mFur = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
  const mEar = new THREE.MeshLambertMaterial({ color: 0x8d5b3e });
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.9), mFur); fBody.position.y = 0.45; fBody.castShadow = true; fGroup.add(fBody);
  const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.44), mFur); fHead.position.set(0, 0.72, 0.46); fGroup.add(fHead);
  [-0.18, 0.18].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.12), mEar); ear.position.set(ex, 0.82, 0.42); fGroup.add(ear);
  });
  [[-0.16, 0.3], [0.16, 0.3], [-0.16, -0.3], [0.16, -0.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), mEar); leg.position.set(lx, 0.15, lz); fGroup.add(leg);
  });
  const fTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), mFur);
  fTail.position.set(0, 0.68, -0.48); fTail.rotation.x = -0.6; fGroup.add(fTail);
  fGroup.position.set(-6, 0, 26); scene.add(fGroup);
  firulais = { mesh: fGroup, tail: fTail, tag: makeTag(fGroup, "Firulais", "🐶"), pos: new THREE.Vector3(-6, 0, 26), following: false, petCooldown: 0 };

  if (!mapExtrasStarted) {
    mapExtrasStarted = true;
    animateMapExtras();
  }
}