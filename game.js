// 3. Sınıflar Ekspresi — oyun motoru
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ART = window.ART || {};
  const art = k => ART[k] ? 'art/' + ART[k] : null;
  const LINES = { 'Matematik': '#ff8a3d', 'Türkçe': '#ff5fa2', 'Fen': '#2fbf8f' };

  // Yedek emojiler (görsel yoksa)
  const EMO = { silgi:'🧽', kalem:'✏️', kitap:'📘', agac:'🌳', ev:'🏠', saha:'🏟️', yol:'🛣️', kapi:'🚪', atas:'📎', tuy:'🪶', seker:'🍬', karpuz:'🍉', un:'🌾', canta:'🎒', fil:'🐘', elma:'🍎', kedi:'🐱', kaykay:'🛹', bisiklet:'🚲', otobus:'🚌', tren:'🚂', ugur:'🐞', el:'🖐️', takvim:'📅', orumcek:'🕷️', gul:'🌹', gulen:'😄', araba:'🚗', akarsu:'🏞️', caybardak:'🍵', yuz100:'💯', surat:'🙂', yuzen:'🏊', ayakkabi:'👟', alarm:'⏰', firca:'🪥', kahvalti:'🍳', okul:'🏫', yagmur:'🌧️', gokkusagi:'🌈', kardanadam:'⛄', bilet:'🎫', ray:'🛤️', istasyon:'🚉', goz:'👀', kulak:'👂', burun:'👃', dil:'👅', kus:'🐦', limon:'🍋', bal:'🍯', tursu:'🥒', ekmek:'🍞', gozluk:'🕶️', sabun:'🧼', hoparlor:'🔊', k_yumurta:'⚪', tirtil:'🐛', pupa:'🫘', kelebek:'🦋', kur_yumurta:'🫧', iribas:'〰️', yavrukurbaga:'🐸', kurbaga:'🐸', t_yumurta:'🥚', civciv:'🐥', pilic:'🐤', tavuk:'🐔', buzagi:'🐮', inek:'🐄', kaplumbaga:'🐢', tohum:'🌰', filiz:'🌱', fidan:'🪴', bitki:'🌻', amonit:'🐚', yaprakfosil:'🍂', balikfosil:'🦴', anahtar:'🔑', dinozor:'🦕', kemikfosil:'🦴', balik:'🐟', egrelti:'🌿', kuvars:'💎', tuz:'🧂', mermer:'⬜', granit:'🪨', cam:'🍾', top:'⚽', ruzgar:'🌬️', altin:'🥇', pirit:'🟨', tebesir:'🖍️', kil:'🟫', kirectasi:'🪨', deretasi:'🪨', cakil:'🪨', sungertasi:'🧽', kaya:'🪨', bakir:'🟠', kablo:'🔌', yuzuk:'💍', demir:'⚙️', kopru:'🌉', yildiz:'⭐', elmas:'💎', madalya:'🏅', fener:'🔦', cekic:'🔨', tas:'🪨' };
  function icon(k, cls = '') {
    const a = art(k);
    if (a) return `<img class="${cls}" src="${a}" alt="" draggable="false">`;
    return `<span class="emo ${cls}">${EMO[k] || '✨'}</span>`;
  }
  const hostImg = (h, happy) => art(h + (happy ? '_mutlu' : '')) || art(h) || '';

  /* ───── Kayıt ───── */
  const KEY = 'ekspres3_v1';
  let save = { name: '', stars: 0, crystals: 0, done: {}, music: true, sfx: true, voice: true, unlockAll: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  // Eski sürümde kum kazısı takılabiliyordu: son görevde kalan yolcunun durağı bir kereliğine bitmiş sayılır
  if (!save.v2) { save.v2 = 1; const q = (save.prog || {}).fosil; if (q && q.k >= 5) { save.done.fosil = { stars: 3 }; save.prog.fosil = undefined; if (save.last === 8) save.last = -1; } }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  SND.setSfx(save.sfx);

  /* ───── Ses: karakter konuşması ───── */
  const VOICE = window.VOICE || {}; // metin anahtarı → ses dosyası (Duru: kız, Doruk: erkek sesi)
  let curAudio = null, voices = [], speakId = 0;
  const loadVoices = () => { try { voices = speechSynthesis.getVoices().filter(v => /tr/i.test(v.lang)); } catch (e) { } };
  try { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; } catch (e) { }
  function vkey(text) { let h = 0; for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); }
  // Bütün sözler tek çalardan çıkar: telefonlar çok sayıda çalar açılınca sesi susturuyor
  const voiceEl = new Audio(); voiceEl.preload = 'auto'; let sayEnd = null, sayWait = null;
  function stopSpeak() {
    speakId++; curAudio = null; sayWait = null; voiceEl.onended = voiceEl.onerror = null; try { voiceEl.pause(); } catch (e) { }
    SND.duck(false); talking(false); const e = sayEnd; sayEnd = null; if (e) e();
  }
  function speak(text, host) {
    stopSpeak(); if (!save.voice || !text) return Promise.resolve();
    const file = VOICE[vkey((host || '') + '|' + text)]; if (!file) return Promise.resolve();
    SND.duck(true); talking(true);
    const id = ++speakId; let tries = 0;
    return new Promise(res => {
      sayEnd = res;
      const end = () => { if (id !== speakId) return; sayEnd = null; SND.duck(false); talking(false); res(); };
      const go = () => {
        if (id !== speakId) return; curAudio = voiceEl; voiceEl.src = 'voice/' + file; voiceEl.onended = end; voiceEl.onerror = again;
        const p = voiceEl.play(); if (p) p.catch(e => { if (id !== speakId) return; if (e && e.name === 'NotAllowedError') sayWait = go; else again(); });
      };
      let busy = false; // açılamayan ses iki kez daha denenir
      const again = () => { if (busy || id !== speakId) return; if (tries++ >= 2) return end(); busy = true; setTimeout(() => { busy = false; go(); }, 400); };
      go(); setTimeout(end, 30000);
    });
  }
  // Tarayıcı sesi ilk dokunuşa kadar bekletirse söz o dokunuşta çalar
  ['pointerup', 'click'].forEach(n => document.addEventListener(n, () => { const w = sayWait; sayWait = null; if (w) w(); }, true));
  function talking(on) { const h = $('.hostWrap img.host'); if (h) h.classList.toggle('talk', on); }

  /* ───── Efekt katmanı ───── */
  const fx = $('#fx'), g = fx.getContext('2d'); let P = [], W = 0, H = 0, DPR = 1;
  function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; fx.width = W * DPR; fx.height = H * DPR; g.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener('resize', resize); resize();
  const COLORS = ['#ffd84d', '#ff6fae', '#5bb8ff', '#3fd6b7', '#b28cff', '#ff9f1c', '#ffffff'];
  function burst(x, y, n = 26, kind = 'spark') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (kind === 'confetti' ? 4 : 2.5) + Math.random() * 5;
      P.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'confetti' ? 5 : 1.5), life: 1, decay: .012 + Math.random() * .02, kind, size: kind === 'confetti' ? 6 + Math.random() * 6 : 2 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, c: COLORS[i % COLORS.length] });
    }
  }
  function confettiRain(n = 140) { for (let i = 0; i < n; i++) P.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, life: 1, decay: .004, kind: 'confetti', size: 7 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - .5) * .25, c: COLORS[i % COLORS.length] }); }
  let motes = []; for (let i = 0; i < 40; i++) motes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.5, s: .0004 + Math.random() * .0012, p: Math.random() * 6 });
  let lightPos = null; // fener
  function loop(t) {
    g.clearRect(0, 0, W, H);
    // süzülen ışık tozları
    for (const m of motes) { m.y -= m.s; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); } const a = .35 + .35 * Math.sin(t / 700 + m.p); g.fillStyle = `rgba(255,248,210,${a})`; g.beginPath(); g.arc(m.x * W + Math.sin(t / 2000 + m.p) * 12, m.y * H, m.r, 0, 7); g.fill(); }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.kind === 'confetti') { p.vy += .12; p.vx *= .99; p.rot += p.vr; } else { p.vy += .05; p.vx *= .97; p.vy *= .97; }
      if (p.life <= 0 || p.y > H + 40) { P.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, p.life * 1.5);
      if (p.kind === 'confetti') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore(); }
      else { g.fillStyle = p.c; g.beginPath(); const s = p.size * (0.6 + p.life); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.lineTo(p.x + Math.cos(a) * s * 2, p.y + Math.sin(a) * s * 2); g.lineTo(p.x + Math.cos(a + .78) * s * .6, p.y + Math.sin(a + .78) * s * .6); } g.fill(); }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  const centerOf = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function plus(e, txt) { const [x, y] = centerOf(e); const f = el('div', 'plusFloat', txt); f.style.left = x + 'px'; f.style.top = y + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 1300); }
  function banner(txt) { const b = el('div', 'banner', txt); document.body.appendChild(b); setTimeout(() => b.remove(), 1900); }
  function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  /* ───── Arka plan ve paralaks ───── */
  const bgEl = $('#bg');
  function setBg(key) { const a = art(key); bgEl.style.backgroundImage = a ? `url(${a})` : 'linear-gradient(#8fd3ff,#fff3e0)'; bgEl.classList.add('kb'); ambience(key); }
  // Her diyarın kendi havası: kapı rengi ve havada süzülenler
  const WORLD = {
    bg_saat: [['#7a4bd0', '#b18cff'], ['⚙️', '⏳', '🕰️']], bg_olcu: [['#c4571b', '#ffa45c'], ['📏', '⚖️', '🎈']], bg_tekcift: [['#1c6fb8', '#6cc4ff'], ['🐞', '🎈', '✨']],
    bg_kelime: [['#c23d8f', '#ff93cc'], ['🌸', 'A', 'b', 'Ç']], bg_hikaye: [['#a3431f', '#f2935a'], ['📖', '📜', '🍃']], bg_cumle: [['#b8305f', '#ff8aa8'], ['⚙️', '?', '!', '✏️']],
    bg_duyu: [['#1f7a4d', '#64d694'], ['🍃', '✨', '🎵']], bg_kelebek: [['#2f8f5b', '#a5e06a'], ['🦋', '🌼', '🦋']], bg_fosil: [['#8a5426', '#dba766'], ['🦴', '🐚', '🍂']], bg_kristal: [['#3b3aa8', '#7fb2ff'], ['💎', '🔮', '✨']]
  };
  function ambience(key) {
    let a = $('#amb'); if (!a) { a = el('div', 'layer'); a.id = 'amb'; a.setAttribute('aria-hidden', 'true'); $('#bgShade').after(a); }
    if (a.dataset.k === key) return; a.dataset.k = key; a.innerHTML = '';
    const w = WORLD[key]; if (!w) return;
    for (let i = 0; i < 11; i++) { const m = el('span', '', w[1][i % w[1].length]); const d = 11 + Math.random() * 12; m.style.cssText = `left:${Math.random() * 100}%;font-size:calc(var(--u)*${(2 + Math.random() * 2.6).toFixed(1)});animation-duration:${d}s;animation-delay:${-Math.random() * d}s;--dx:${(Math.random() * 24 - 12).toFixed(0)}vw`; a.appendChild(m); }
  }
  addEventListener('pointermove', e => { const dx = (e.clientX / W - .5), dy = (e.clientY / H - .5); bgEl.style.translate = `${-dx * 14}px ${-dy * 10}px`; });

  /* ───── HUD ───── */
  const scene = $('#scene'), hud = $('#hud');
  function hudFor(st, idx, total) {
    hud.innerHTML = '';
    const home = el('button', 'iconbtn', '🏠'); home.onclick = () => { SND.tap(); stopSpeak(); showMap(); }; hud.appendChild(home);
    if (st) {
      const t = el('div'); t.innerHTML = `<div class="stTitle">${st.name}</div><div class="dots">${Array.from({ length: total }, (_, i) => `<i class="${i < idx ? 'on' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>`; hud.appendChild(t);
    }
    hud.appendChild(el('div', 'grow'));
    hud.appendChild(el('div', 'pill', `<span class="ic">⭐</span><span id="hStars">${save.stars}</span>`));
    hud.appendChild(el('div', 'pill', `<span class="ic">💎</span><span id="hCrys">${save.crystals}</span>`));
    const mus = el('button', 'iconbtn', save.music ? '🎵' : '🔇'); mus.onclick = () => { save.music = !save.music; store(); SND.setMusic(save.music); mus.textContent = save.music ? '🎵' : '🔇'; }; hud.appendChild(mus);
  }
  function addStars(n, crys = 0) { save.stars += n; save.crystals += crys; store(); const s = $('#hStars'), c = $('#hCrys'); if (s) { s.textContent = save.stars; s.parentElement.classList.remove('pop'); void s.offsetWidth; s.parentElement.classList.add('pop'); } if (c) c.textContent = save.crystals; }
  function seaScene(on) {
    const old = $('#sea'); if (!on) { SND.seaStop(); if (old) old.remove(); const am = $('#amb'); if (am) am.style.visibility = ''; return; } if (old) return;
    const e = el('div', 'layer'); e.id = 'sea'; e.setAttribute('aria-hidden', 'true');
    // Yüzen canlılar: [görsel, yükseklik %, boy, süre, hareket]
    const life = [['yetiskinBalik', 20, 11, 19, 'swim'], ['yavruBalik', 33, 7, 25, 'swim'], ['yavruBalik', 12, 6, 29, 'swim'], ['yunus', 8, 20, 23, 'swim'], ['kaplumbaga', 26, 14, 38, 'swim'], ['yetiskinBalik', 44, 8, 31, 'swim'],
      ['denizanasi', 14, 11, 9, 'float', 12], ['denizati', 40, 9, 7, 'float', 90], ['ahtapot', 74, 13, 8, 'float', 4]].filter(x => art(x[0]));
    e.innerHTML = `<div class="seaBg" style="background-image:url(${art('bg_deniz')})"></div><div class="beams"></div>` +
      life.map(([k, y, w, d, m, x], i) => `<div class="${m}" style="top:${y}%;--w:${w};animation-duration:${d}s;animation-delay:${-(i * 7.3) % d}s${m === 'float' ? `;left:${x}%` : ''}"><img src="${art(k)}" alt=""></div>`).join('') +
      Array.from({ length: 16 }, () => { const z = 8 + Math.random() * 22, d = 5 + Math.random() * 7; return `<i class="bub" style="left:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-duration:${d}s;animation-delay:${-Math.random() * d}s"></i>`; }).join('');
    $('#bgShade').after(e); SND.splash(); SND.seaStart(); const am = $('#amb'); if (am) am.style.visibility = 'hidden';
  }
  function clearScene() { seaScene(false); if (gateOff) gateOff(); scene.innerHTML = ''; stopSpeak(); }

  /* ───── Başlık ekranı ───── */
  const half = () => { const st = STATIONS[save.last]; return !!(st && save.seenStory && (save.prog || {})[st.id]); };
  // İlerlemeyi sıfırlar; ad ve ses ayarları kalır
  function restart() { const keep = { name: save.name, seenStory: save.seenStory, music: save.music, sfx: save.sfx, voice: save.voice }; save = Object.assign({ name: '', stars: 0, crystals: 0, done: {}, unlockAll: false, v2: 1 }, keep); RUN = null; store(); }
  function askRestart() {
    const ov = overlayPanel(`<h2>🔄 Yeniden oyna</h2><p>Yıldızların, biletlerin ve bitirdiğin duraklar silinir. Oyun ilk duraktan yeniden başlar. Emin misin?</p><div class="menuRow"><button class="btn" id="yes">Evet, yeniden oyna</button><button class="btn blue" id="no">Vazgeç</button></div>`);
    $('#no', ov).onclick = () => { SND.tap(); ov.remove(); };
    $('#yes', ov).onclick = () => { restart(); SND.whistle(); travel(0); };
  }
  let endShown = false; // son sayfa her girişte bir kez açılır
  const played = () => Object.keys(save.done).length || Object.keys(save.seen || {}).length;
  function showTitle() {
    endShown = false;
    clearScene(); hud.innerHTML = ''; setBg('bg_baslik');
    const s = el('div', 'screen');
    s.innerHTML = `
      <div class="logo">3. Sınıflar<br>Ekspresi<small>Bilgi Diyarlarına Büyülü Yolculuk</small></div>
      <div class="nameBox">🎫 Yolcunun adı: <input id="nm" maxlength="18" placeholder="Adını yaz" value="${save.name || ''}"></div>
      <button class="btn" id="go">${half() ? 'Kaldığın Yerden Devam Et' : 'Yolculuğa Başla'}</button>
      <div class="menuRow">
        ${played() ? '<button class="chip" id="mAgain">🔄 Yeniden oyna</button>' : ''}
        <button class="chip" id="mTickets">🎫 Biletlerim</button>
        <button class="chip" id="mHow">❓ Nasıl oynanır?</button>
        <button class="chip" id="mSet">🎓 Öğretmen paneli</button>
      </div>
      <div class="trio"><div style="display:flex;align-items:flex-end;gap:1vw"><img class="bob" src="${hostImg('duru')}" alt=""><img class="buki bob" style="animation-delay:.4s" src="${hostImg('buki')}" alt=""></div><img class="bob" style="animation-delay:.8s" src="${hostImg('doruk')}" alt=""></div>
      <div class="credit">Hazırlayan: A. Pınar VERDİ ♡</div>`;
    scene.appendChild(s);
    const nm = $('#nm', s);
    nm.addEventListener('pointerdown', e => e.stopPropagation());
    $('#go', s).onclick = () => {
      SND.init(); SND.whistle(); if (save.music) SND.startMusic();
      save.name = (nm.value || '').trim(); store();
      if (!save.seenStory) showStory(); else if (half()) runStation(save.last); else showMap();
    };
    if ($('#mAgain', s)) $('#mAgain', s).onclick = () => { SND.init(); SND.tap(); askRestart(); };
    $('#mTickets', s).onclick = () => { SND.init(); SND.tap(); showTickets(); };
    $('#mHow', s).onclick = () => { SND.init(); SND.tap(); showHow(); };
    $('#mSet', s).onclick = () => { SND.init(); SND.tap(); showTeacher(); };
  }

  /* ───── Hikâye girişi ───── */
  async function showStory() {
    clearScene(); setBg('bg_baslik'); hudFor(null);
    let i = 0;
    const st = el('div', 'stage intro'); scene.appendChild(st);
    const render = () => {
      const s = STORY[i];
      st.innerHTML = `<div class="hostWrap"><img class="host pop" src="${hostImg(s.host, i === 2)}"><img class="buki bob" src="${hostImg('buki')}"></div>
        <div class="bubble pop"><div class="who">${HOSTS[s.host]}</div>${s.t}</div>
        <div class="taskArea"><button class="btn" id="nx">${i < STORY.length - 1 ? 'Devam' : 'Biletimi al!'}</button></div>`;
      speak(s.t, s.host);
      $('#nx', st).onclick = () => { SND.tap(); i++; if (i < STORY.length) render(); else { save.seenStory = 1; store(); printTicket(); } };
    };
    render();
  }
  function ticketHTML(stIdx, stamped, anim) {
    const st = stIdx != null ? STATIONS[stIdx] : null;
    return `<div class="ticket ${stIdx != null && !stamped ? 'locked' : ''}"><div class="l">
      <div><div class="k">3. SINIFLAR EKSPRESİ · YOLCU</div><div class="v">${save.name || 'Gezgin'}</div></div>
      <div><div class="k">${st ? 'DURAK ' + (stIdx + 1) : 'BİLET'}</div><div class="h">${st ? st.name : 'Bütün duraklar'}</div></div></div>
      <div class="r">${art('tren') ? `<img src="${art('tren')}">` : '🚂'}${stamped ? `<div class="stampMark ${anim ? 'anim' : ''}">${st ? st.badge.toUpperCase() : 'GEÇERLİ'}<br>✓</div>` : ''}</div></div>`;
  }
  async function printTicket() {
    const ov = el('div', 'overlay'); ov.innerHTML = `<div class="col"><div class="pop">${ticketHTML(null, false)}</div><button class="btn green" style="margin-top:2em">Trene bin!</button></div>`;
    scene.appendChild(ov); SND.coin(); await sleep(700); const r = $('.ticket .r', ov); r.insertAdjacentHTML('beforeend', `<div class="stampMark anim">GEÇERLİ<br>✓</div>`); SND.stamp(); burst(...centerOf(r), 30);
    $('button', ov).onclick = () => { SND.tap(); showMap(); };
  }

  /* ───── Harita ───── */
  // Yeni durak ancak önceki durak bitince açılır
  const visited = i => i >= 0 && !!save.done[STATIONS[i].id];
  const unlocked = i => save.unlockAll || i === 0 || visited(i) || visited(i - 1);
  function mapPoints() {
    const portrait = innerHeight > innerWidth, n = STATIONS.length, pts = [];
    if (portrait) { for (let i = 0; i < n; i++) pts.push([i % 2 ? 70 : 30, 19 + i * (70 / (n - 1))]); }
    else { const cols = 5; for (let i = 0; i < n; i++) { const row = Math.floor(i / cols), c = i % cols, cc = row % 2 ? cols - 1 - c : c; pts.push([12 + cc * 19, row ? 74 : 34]); } }
    return pts;
  }
  function showMap() {
    clearScene(); setBg('bg_harita'); hudFor(null);
    const w = el('div', 'mapWrap'); scene.appendChild(w);
    const pts = mapPoints();
    let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const my = (y0 + y1) / 2; d += ` C${x0} ${my},${x1} ${my},${x1} ${y1}`; }
    w.innerHTML = `<svg class="rails" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="${d}" fill="none" stroke="rgba(90,60,30,.45)" stroke-width="2.6" vector-effect="non-scaling-stroke" style="stroke-width:22px"/>
      <path d="${d}" fill="none" stroke="#ffd27a" stroke-width="2" vector-effect="non-scaling-stroke" style="stroke-width:14px"/>
      <path d="${d}" fill="none" stroke="#8a5a3c" stroke-dasharray="3 9" vector-effect="non-scaling-stroke" style="stroke-width:18px"/>
      <path d="${d}" fill="none" stroke="#fff" stroke-dasharray="6 14" vector-effect="non-scaling-stroke" style="stroke-width:3px;opacity:.8"><animate attributeName="stroke-dashoffset" from="40" to="0" dur="1.5s" repeatCount="indefinite"/></path></svg>`;
    let nextIdx = STATIONS.findIndex((s, i) => !visited(i) && unlocked(i)); if (nextIdx < 0) nextIdx = STATIONS.findIndex((s, i) => !save.done[s.id] && unlocked(i)); if (nextIdx < 0) nextIdx = STATIONS.length - 1;
    STATIONS.forEach((st, i) => {
      const [x, y] = pts[i], lock = !unlocked(i), dn = save.done[st.id];
      const s = el('div', 'stop' + (lock ? ' locked' : '') + (i === nextIdx && !dn ? ' next' : ''));
      s.style.left = x + '%'; s.style.top = y + '%'; s.style.setProperty('--line', LINES[st.line]);
      s.innerHTML = `<button class="disc" style="background-image:url(${art(st.bg) || ''})"><span class="num">${i + 1}</span></button><div class="nm">${st.name}</div><div class="st">${dn ? '⭐'.repeat(dn.stars) + '☆'.repeat(3 - dn.stars) : ''}</div>`;
      $('.disc', s).onclick = () => { if (lock) { SND.wrong(); s.classList.add('shake'); setTimeout(() => s.classList.remove('shake'), 500); return; } SND.tap(); SND.whistle(); SND.steam(); travel(i); };
      w.appendChild(s);
    });
    if (art('tren')) { const t = el('img', 'mapTrain'); t.src = art('tren'); t.style.left = pts[nextIdx][0] + '%'; t.style.top = (pts[nextIdx][1] - 9) + '%'; w.appendChild(t); }
    const tk = el('button', 'iconbtn', '🎫'); tk.title = 'Biletlerim'; tk.onclick = () => { SND.tap(); showTickets(); }; hud.insertBefore(tk, hud.children[2]); const hm = $('.iconbtn', hud); hm.onclick = () => { SND.tap(); stopSpeak(); showTitle(); };
    if (!endShown && STATIONS.every((_, i) => visited(i))) endPanel();
  }

  /* ───── Yolculuk: bulutların içinden sihirli kapıya ───── */
  async function travel(i) {
    const st = STATIONS[i]; clearScene(); hud.innerHTML = '';
    // Bulutlar uzaktan büyüyerek gelir ve ekranın yanlarından geçer: tren içlerinden uçuyor gibi
    const t = el('div', 'travel'); let h = ''; const N = 16;
    for (let k = 0; k < N; k++) {
      const a = k * 2.4 + Math.random() * .5, back = k % 4 === 0, far = 62 + Math.random() * 26;
      h += `<img class="bl${back ? ' back' : ''}" src="${art('bulut' + (k % 3 + 1))}" style="--x:${(Math.cos(a) * far).toFixed(1)}vmax;--y:${(Math.sin(a) * far * .8).toFixed(1)}vmax;animation-delay:${(-1.4 + k * .24).toFixed(2)}s">`;
    }
    t.innerHTML = `<div class="sky" style="background-image:url(${art('bg_baslik')})"></div>${h}${art('tren') ? `<img class="tr" src="${art('tren')}">` : ''}<div class="next">${st.name}</div><div class="puff">${[1, 2, 3, 1, 2, 3, 1].map((n, q) => `<img src="${art('bulut' + n)}" style="left:${[0, 50, 100, 25, 75, 10, 90][q]}%;top:${[20, 8, 25, 55, 60, 90, 95][q]}%">`).join('')}</div>`;
    scene.appendChild(t); SND.chug(); setTimeout(() => SND.whoosh(), 900); setTimeout(() => SND.whoosh(), 2300);
    requestAnimationFrame(() => t.classList.add('go'));
    const iv = setInterval(() => { const tr = $('img.tr', t); if (tr) { const r = tr.getBoundingClientRect(); burst(r.left + r.width * .86, r.top + r.height * .1, 4); } }, 90);
    await sleep(3300); clearInterval(iv); if (t.isConnected) showGate(i);
  }

  /* ───── Sihirli kapı: dokun, uyandır, iki yana aç ───── */
  let gateOff = null;
  function showGate(i) {
    const st = STATIONS[i]; clearScene(); setBg('bg_harita'); hudFor(null);
    const G = el('div', 'gate asleep');
    G.innerHTML = `<div class="rays"></div>
      <div class="gHost hostWrap"><img class="host" src="${hostImg(st.host)}" alt=""></div>
      <div class="gSay"><div class="who">${HOSTS[st.host]}</div><span></span></div>
      <button class="door" aria-label="Sihirli kapı: ${st.name}">
        <div class="arch"><div class="beyond" style="background-image:url(${art(st.bg) || ''})"></div><div class="light"></div>
          <div class="leaf l"><img src="${art('kapi_kanat')}" alt="" draggable="false"><i></i></div><div class="leaf r"><img src="${art('kapi_kanat')}" alt="" draggable="false"><i></i></div></div>
        <img class="frame" src="${art('kapi_cerceve')}" alt="" draggable="false"><div class="orbH l"></div><div class="orbH r"></div><div class="hand">👆</div>
      </button>
      <div class="gName">${st.name}</div><div class="gBar"><i></i></div>`;
    const [c1, c2] = WORLD[st.bg][0]; G.style.setProperty('--c1', c1); G.style.setProperty('--c2', c2); scene.appendChild(G);
    const door = $('.door', G), sayEl = $('.gSay span', G), hand = $('.hand', G);
    const pts = new Map(); let p = 0, awake = false, done = false, idle = 0, lastFx = 0;
    const tell = t => { sayEl.textContent = t; speak(t, st.host); };
    const remind = () => { clearInterval(idle); idle = setInterval(() => { if (!pts.size && !done) tell(awake ? OPEN : WAKE); }, 9000); };
    const WAKE = 'Kapıya dokun!', OPEN = 'Kapıyı iki yana iyice aç!';
    const glow = setInterval(() => { if (!G.isConnected || document.hidden) return; const r = door.getBoundingClientRect(); burst(r.left + r.width * (.5 + (Math.random() - .5) * (.12 + p * .6)), r.top + r.height * (.25 + Math.random() * .6), awake ? 3 + Math.round(p * 6) : 1); }, 130);
    gateOff = () => { clearInterval(idle); clearInterval(glow); SND.gateStop(); gateOff = null; };
    const set = v => {
      p = Math.max(0, Math.min(1, v)); G.style.setProperty('--p', p.toFixed(3)); SND.gateLevel(p);
      const n = performance.now(); if (n - lastFx > 70) { lastFx = n; G.querySelectorAll('.orbH').forEach(o => burst(...centerOf(o), 2 + Math.round(p * 5))); }
      if (p >= .98 && !done) enter();
    };
    function wake() {
      awake = true; G.classList.replace('asleep', 'awake'); hand.remove();
      SND.gateWake(); burst(...centerOf(door), 70); setTimeout(() => { if (awake && !done && G.isConnected) SND.gateStart(); }, 500);
      tell(OPEN); remind();
    }
    async function enter() {
      done = true; pts.clear(); clearInterval(idle); G.style.setProperty('--p', 1); G.classList.add('enter');
      SND.gateStop(); SND.fanfare(); SND.whoosh(); burst(...centerOf(door), 90); confettiRain(40);
      tell('Kapı açıldı! Hadi içeri girelim!');
      await sleep(1700); if (!G.isConnected) return;
      SND.flash(); flash(); await sleep(350); if (!G.isConnected) return;
      runStation(i);
    }
    // Tek parmak, iki parmak ya da fare: merkezden dışa çekilen yol kapıyı açar
    G.addEventListener('pointerdown', e => {
      if (done) return; e.preventDefault();
      if (!awake) { if (e.target.closest('.door')) wake(); return; }
      const [cx] = centerOf(door); pts.set(e.pointerId, { x: e.clientX, dir: e.clientX < cx ? -1 : 1 });
      try { G.setPointerCapture(e.pointerId); } catch (err) { }
      SND.pick(); G.classList.add('held');
    });
    G.addEventListener('pointermove', e => {
      const q = pts.get(e.pointerId); if (!q || done) return;
      const d = (e.clientX - q.x) * q.dir; q.x = e.clientX; set(p + d / (door.offsetWidth * .85));
    });
    const up = e => { if (pts.delete(e.pointerId) && !done) remind(); };
    G.addEventListener('pointerup', up); G.addEventListener('pointercancel', up);
    door.addEventListener('keydown', e => {
      if (done || !['Enter', ' ', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault(); if (!awake) wake(); else set(p + .12);
    });
    tell(WAKE); remind();
  }

  /* ───── Durak ───── */
  let RUN = null;
  async function runStation(i) {
    const st = STATIONS[i];
    const old = (save.prog || {})[st.id], go = old && old.k > 0 && old.k <= st.tasks.length; // yarım kalan durak kaldığı yerden sürer
    RUN = Object.assign({ i, st, k: 0, first: 0, total: 0, combo: 0, flawless: 0 }, go ? old : {}); const again = visited(i); save.last = i; (save.seen = save.seen || {})[st.id] = 1; store();
    clearScene(); setBg(st.bg); hudFor(st, go ? RUN.k : -1, st.tasks.length);
    const stage = el('div', 'stage intro'); scene.appendChild(stage);
    stage.innerHTML = `<div class="hostWrap"><img class="host pop" src="${hostImg(st.host)}"><img class="buki bob" src="${hostImg('buki')}"></div>
      <div class="bubble pop"><div class="who">${HOSTS[st.host]}</div>${st.intro}<button class="spk">🔊</button></div>
      <div class="taskArea"><button class="btn" id="bs">${go ? 'Kaldığım yerden devam' : 'Başlayalım'}</button>${again ? '<button class="btn blue skipB" id="sk">🚂 Sonraki durağa geç</button>' : ''}</div>`;
    $('.spk', stage).onclick = () => speak(st.intro, st.host);
    speak(st.intro, st.host);
    $('#bs', stage).onclick = () => { SND.tap(); nextTask(); };
    if (again) $('#sk', stage).onclick = () => { SND.tap(); stopSpeak(); save.last = -1; store(); boardTrain(true); };
  }
  function buildStage() {
    const st = RUN.st;
    hudFor(st, RUN.k, st.tasks.length);
    scene.innerHTML = '';
    const stage = el('div', 'stage'); scene.appendChild(stage);
    stage.innerHTML = `<div class="hostWrap"><img class="host" src="${hostImg(st.host)}"><img class="buki bob" src="${hostImg('buki')}"></div>
      <div class="bubble"><div class="who">${HOSTS[st.host]}</div><span class="say"></span><button class="spk">🔊</button></div>
      <div class="taskArea"></div>`;
    return stage;
  }
  let sayText = '';
  function say(t, soft) { const b = $('.bubble'); if (!b) return; sayText = t; $('.say', b).textContent = t; b.classList.toggle('soft', !!soft); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); $('.spk', b).onclick = () => speak(sayText, RUN.st.host); return speak(t, RUN.st.host); }
  const GENTLE = ['Hımm, bir daha bakalım mı? Yapabilirsin!', 'Çok yaklaştın! Bir kez daha dene.', 'Olsun, hatalardan da öğreniriz. Tekrar dene!', 'Bir daha düşünelim mi? Sana güveniyorum!'];
  let lastPrompt = '';
  function oops(e, msg) {
    SND.wrong(); RUN.miss = true; if (e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
    const m = msg || GENTLE[Math.floor(Math.random() * GENTLE.length)];
    // Söz bitmeden (ve okunacak süre geçmeden) soruya dönme
    const id = oops.n = (oops.n || 0) + 1, spoken = say(m, true);
    Promise.all([Promise.race([spoken, sleep(12000)]), sleep(Math.max(2600, m.length * 70))]).then(() => { if (oops.n === id && sayText === m && $('.bubble')) say(lastPrompt); });
  }
  function good(e, pts = true) {
    SND.correct(); if (e) { burst(...centerOf(e), 22); }
    const ok = pts && !RUN.itemMiss; if (ok) { addStars(10); if (e) plus(e, '+10'); }
    RUN.itemMiss = false;
    const h = $('.hostWrap img.buki'); if (h) { h.classList.remove('jump'); void h.offsetWidth; h.classList.add('jump'); }
  }
  // tek tek nesne hatası: o nesneye puan yok
  function itemOops(e, msg) { RUN.itemMiss = true; oops(e, msg); }

  // Görev alanına sığmayan görevi ölçü birimini (--u) küçülterek sığdır
  function fitArea(area, first) {
    if (!area.isConnected) return;
    const base = Math.min(innerWidth, innerHeight > innerWidth ? innerWidth : innerHeight * 1.6) / 100, portrait = innerHeight > innerWidth;
    const u = portrait ? Math.min(innerWidth * .0155, innerHeight * .01) : base, A = area.getBoundingClientRect();
    if (first) area.classList.add('measuring');
    const over = () => { for (const e of area.querySelectorAll('*:not(svg *):not(canvas)')) { const r = e.getBoundingClientRect(); if (r.width && (r.top < A.top - 2 || r.bottom > A.bottom + 2 || r.left < A.left - 4 || r.right > A.right + 4)) return true; } return false; };
    for (let k = 1; k >= .5; k -= .05) { area.style.setProperty('--u', u * k + 'px'); if (!over()) break; }
    if (first) area.classList.remove('measuring');
    area.querySelectorAll('.bubbles').forEach(sizeOrbs);
  }
  // Yuvarlak kartların çapı: kutuya sığan en büyük ölçü
  function sizeOrbs(box) {
    const c = +box.style.getPropertyValue('--cols') || 2, r = +box.style.getPropertyValue('--rows') || 2, u = Math.min(innerWidth, innerHeight * 1.6) / 100;
    box.style.setProperty('--o', Math.max(24, Math.min(innerHeight > innerWidth ? innerWidth * .33 : u * 21, box.clientWidth * .84 / c, box.clientHeight * .86 / r)) + 'px');
  }
  // Panel ve rozet kartı: kaydırma olmadan ekrana sığdır
  function fitBox(b) {
    if (!b || !b.isConnected) return;
    b.style.zoom = 1;
    const wall = $('.ticketWall', b);
    if (wall) { b.classList.add('wide'); wall.style.setProperty('--tz', 1); const cols = getComputedStyle(wall).gridTemplateColumns.split(' ').length, gap = parseFloat(getComputedStyle(wall).columnGap) || 0, t = wall.firstElementChild; wall.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; wall.style.setProperty('--tz', Math.min(1, (wall.clientWidth - gap * (cols - 1)) / cols / t.offsetWidth * .98)); }
    const medal = $('.medal', b), H = innerHeight * (medal ? .8 : .95), W = innerWidth * .95;
    for (let k = 0; k < 4; k++) { const z = +b.style.zoom || 1, h = Math.max(b.scrollHeight, b.offsetHeight) * z, w = Math.max(b.scrollWidth, b.offsetWidth) * z, f = Math.min(1, H / h, W / w); if (f > .995) break; b.style.zoom = z * f * .99; }
  }
  addEventListener('resize', () => document.querySelectorAll('.panel,.badgeCard').forEach(b => { const w = $('.ticketWall', b); if (w) w.style.gridTemplateColumns = ''; fitBox(b); }));
  let areaObs = null, areaT = 0;
  function watchArea(area) {
    if (areaObs) areaObs.disconnect();
    areaObs = new MutationObserver(() => { clearTimeout(areaT); areaT = setTimeout(() => fitArea(area), 520); });
    areaObs.observe(area, { childList: true, subtree: true });
  }
  addEventListener('resize', () => { const a = $('.stage .taskArea'); if (a && RUN) fitArea(a); });

  async function nextTask() {
    if (RUN.k >= RUN.st.tasks.length) return finishStation();
    const t = RUN.st.tasks[RUN.k]; RUN.miss = false; RUN.itemMiss = false;
    seaScene(!!t.sea);
    const stage = buildStage(); const area = $('.taskArea', stage);
    lastPrompt = t.say; say(t.say);
    const T = TASKS[t.type]; if (!T) { console.warn('görev yok', t.type); RUN.k++; return nextTask(); }
    const playing = T(t, area); fitArea(area, true); watchArea(area);
    const run = RUN; await playing; if (run !== RUN || !stage.isConnected) return;
    oops.n = (oops.n || 0) + 1;
    await taskDone(t);
  }
  async function taskDone(t) {
    RUN.total++; const flaw = !RUN.miss;
    let bonus = 0;
    if (flaw) { RUN.flawless++; RUN.combo++; addStars(0, 1); if (RUN.combo % 3 === 0) { bonus = 25; addStars(25); SND.combo(); banner('3 doğru üst üste! +25'); confettiRain(60); } }
    else RUN.combo = 0;
    const run = RUN, here = $('.stage'); (save.prog = save.prog || {})[run.st.id] = { k: run.k + 1, total: run.total, flawless: run.flawless, combo: run.combo }; store();
    const host = $('.hostWrap img.host'); if (host) { host.src = hostImg(RUN.st.host, true); host.classList.add('jump'); }
    await sleep(900); if (run !== RUN || !here.isConnected) return; // çocuk bu arada başka yere geçtiyse karışma
    const ov = el('div', 'overlay');
    ov.innerHTML = `<div class="factCard pop"><div class="ttl">💡 Biliyor muydun?</div><p>${t.fact}</p>
      <div class="gain">${flaw ? '<span>💎 +1 kristal</span>' : '<span>🌱 Tekrar deneyerek öğrendin!</span>'}${bonus ? '<span>🔥 +25 seri</span>' : ''}</div>
      <button class="btn green">${RUN.k < RUN.st.tasks.length - 1 ? 'Sonraki görev' : 'Durağı bitir'}</button>
      <img class="peek" src="${hostImg(RUN.st.host, true)}"><img class="peekL bob" src="${hostImg('buki', true)}"></div>`;
    scene.appendChild(ov); SND.sparkle();
    speak(t.fact, RUN.st.host);
    await new Promise(r => $('button', ov).onclick = () => { SND.tap(); r(); });
    RUN.k++; nextTask();
  }

  async function finishStation() {
    const st = RUN.st, ratio = RUN.flawless / RUN.total, stars = ratio >= .85 ? 3 : ratio >= .5 ? 2 : 1;
    const prev = save.done[st.id]; save.done[st.id] = { stars: Math.max(stars, prev ? prev.stars : 0) }; if (save.prog) delete save.prog[st.id]; save.last = -1; store();
    clearScene(); hudFor(st, st.tasks.length, st.tasks.length);
    const ov = el('div', 'overlay');
    ov.innerHTML = `<div class="badgeCard"><div class="medal">${art('madalya') ? `<img src="${art('madalya')}" style="width:80%">` : '🏅'}</div>
      <div style="font-weight:900;color:#c06a12">YENİ ROZET</div><h2>${st.badge}</h2>
      <div class="stars3"><span>⭐</span><span>⭐</span><span>⭐</span></div>
      ${stars < 3 ? '<p class="starTip">Soruları ilk denemede bilirsen 3 yıldız da dolar!</p>' : ''}
      <div class="statRow"><div><b>${RUN.flawless}/${RUN.total}</b>ilk denemede</div><div><b>${save.stars}</b>toplam yıldız</div><div><b>${save.crystals}</b>kristal</div></div>
      <div id="tk" style="display:flex;justify-content:center;margin:.6em 0 1.2em"></div>
      <button class="btn green" id="dv">🚂 Trene bin</button><br><button class="chip again" id="tk2">🔁 Bu durağı tekrar oyna</button></div>`;
    scene.appendChild(ov); fitBox($('.badgeCard', ov)); SND.fanfare(); confettiRain(160);
    // Düğmeler hemen çalışır; sertifika yalnız son durakta
    const at = RUN.i, all = at === STATIONS.length - 1 && STATIONS.every((_, i) => visited(i));
    if (all) $('#dv', ov).textContent = '🏆 Sertifikamı al';
    $('#dv', ov).onclick = () => { SND.tap(); stopSpeak(); all ? showCertificate() : boardTrain(); };
    $('#tk2', ov).onclick = () => { SND.tap(); stopSpeak(); runStation(at); };
    const ss = ov.querySelectorAll('.stars3 span');
    for (let k = 0; k < stars; k++) { await sleep(380); if (!ov.isConnected) return; ss[k].classList.add('on'); SND.coin(); burst(...centerOf(ss[k]), 16); }
    await sleep(400); if (!ov.isConnected) return; $('#tk', ov).innerHTML = ticketHTML(RUN.i, true, true); fitBox($('.badgeCard', ov)); SND.stamp();
    speak(`Tebrikler! ${st.badge} rozetini kazandın!`, st.host);
  }

  /* ───── Tren durağa geri gelir: dokun, bin, yola çık ───── */
  function endPanel() {
    endShown = true;
    const ov = overlayPanel(`<h2>🏆 Bütün durakları bitirdin!</h2><p>Sertifikana bakabilir, oyunu yeniden oynayabilir ya da istediğin durağa dokunup onu tekrar oynayabilirsin.</p><div class="menuRow"><button class="btn" id="eC">🏆 Sertifikam</button><button class="btn green" id="eR">🔄 Yeniden oyna</button><button class="btn blue" id="eM">Kapat</button></div>`);
    $('#eC', ov).onclick = () => { SND.tap(); showCertificate(); };
    $('#eR', ov).onclick = () => { ov.remove(); askRestart(); };
    $('#eM', ov).onclick = () => { SND.tap(); ov.remove(); };
  }
  async function boardTrain(skip) {
    const st = RUN.st, n = STATIONS.length; let nx = -1;
    for (let k = 1; k < n && nx < 0; k++) { const j = (RUN.i + k) % n; if (!visited(j) && unlocked(j)) nx = j; }
    if (RUN.i < n - 1) nx = RUN.i + 1; // tren her zaman sıradaki durağa gider
    if (nx < 0 && skip) return showCertificate();
    if (nx < 0) return showMap();
    clearScene(); setBg(st.bg); hudFor(st, st.tasks.length, st.tasks.length);
    const B = el('div', 'board');
    B.innerHTML = `<div class="gHost hostWrap"><img class="host" src="${hostImg(st.host, true)}" alt=""></div>
      <div class="gSay"><div class="who">${HOSTS[st.host]}</div><span></span></div>
      <button class="trainBtn" aria-label="Trene bin"><img src="${art('tren')}" alt="" draggable="false"><b class="hand">👆</b></button>
      <div class="gName">Sıradaki durak: ${STATIONS[nx].name}</div>`;
    scene.appendChild(B); const t = 'Bu durakta işimiz bitti! Haydi trene binelim!', tb = $('.trainBtn', B);
    SND.whistle(); SND.chug(); $('.gSay span', B).textContent = t;
    let early = false; B.onclick = () => { early = true; };
    await sleep(1500); if (!B.isConnected) return; SND.steam(); tb.classList.add('ready');
    const ride = async () => {
      if (!tb.classList.contains('ready')) return; tb.classList.remove('ready'); stopSpeak();
      SND.stamp(); SND.whistle(); burst(...centerOf(tb), 50); tb.classList.add('off'); SND.chug();
      await sleep(1100); if (B.isConnected) travel(nx);
    };
    B.onclick = ride; if (early) ride(); else speak(t, st.host);
  }

  /* ───── Sürükle-bırak (dokunmatik + fare) ───── */
  // opts: {targets: () => [elements], onDrop(item, target) → true/false, onTap}
  let tapSel = null;
  function draggable(item, opts) {
    item.style.touchAction = 'none';
    item.addEventListener('pointerdown', e => {
      if (item.dataset.locked) return;
      e.preventDefault(); SND.pick();
      const r = item.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      const ghost = item.cloneNode(true); ghost.classList.add('dragging'); Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 999, pointerEvents: 'none' });
      ghost.style.setProperty('--u', getComputedStyle(item).getPropertyValue('--u')); document.body.appendChild(ghost); item.style.opacity = .3;
      let moved = false, hot = null; const sx = e.clientX, sy = e.clientY;
      const mv = ev => {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) moved = true;
        ghost.style.left = ev.clientX - ox + 'px'; ghost.style.top = ev.clientY - oy + 'px';
        const t = opts.pick ? opts.pick(ev) : hit(ev.clientX, ev.clientY, opts.targets()); if (t !== hot) { if (hot) hot.classList.remove('hot'); hot = t; if (hot) hot.classList.add('hot'); }
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (hot) hot.classList.remove('hot');
        ghost.remove(); item.style.opacity = '';
        if (!moved) { // dokun-seç, sonra hedefe dokun
          if (tapSel) tapSel.classList.remove('sel');
          tapSel = item; item.classList.add('sel'); return;
        }
        if (hot) opts.onDrop(item, hot); else SND.tap();
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  function dropTarget(target, opts) {
    target.addEventListener('pointerup', () => { if (tapSel && opts.accepts(tapSel)) { const it = tapSel; tapSel.classList.remove('sel'); tapSel = null; opts.onDrop(it, target); } });
  }
  function hit(x, y, targets) { for (const t of targets) { const r = t.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return t; } return null; }

  function cardHTML(o, extra = '') {
    if (o.strip) return `<div class="card strip ${extra}"><img src="${o.strip}" draggable="false"><div>${o.t}</div></div>`;
    if (o.ic) return `<div class="card ${extra}">${icon(o.ic)}<div>${o.t}</div></div>`;
    if (/^\d+$/.test(o.t)) return `<div class="card num ${extra}">${o.t}</div>`;
    return `<div class="card txt ${extra}">${o.t}</div>`;
  }
  const frag = html => { const d = el('div'); d.innerHTML = html.trim(); return d.firstChild; };

  /* ───── Görev türleri ───── */
  const TASKS = {};

  // Seç / yakala
  TASKS.choose = (t, area, inner) => new Promise(res => {
    const need = t.multi || 1; let got = 0;
    const opts = shuffle(t.opts);
    const useOrbs = t.float || opts.every(o => o.ic || /^\d+$/.test(o.t)) && opts.length <= 6;
    const box = el('div', useOrbs ? 'bubbles' : 'col');
    if (useOrbs) {
      const n = opts.length, cols = n <= 3 ? n : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
      box.style.setProperty('--cols', cols); box.style.setProperty('--rows', rows);
      opts.forEach((o, i) => {
        const b = el('button', 'orb pop' + (t.float ? ' drift' : '') + (o.ic ? '' : ' num'), o.ic ? `${icon(o.ic)}<span class="lb">${o.t}</span>` : o.t);
        b.style.animationDelay = (i * .08) + 's, ' + (Math.random() * 2) + 's';
        b.onclick = () => pick(o, b); box.appendChild(b);
      });
    } else {
      const tray = el('div', 'tray'); opts.forEach(o => { const c = frag(cardHTML(o)); c.onclick = () => pick(o, c); tray.appendChild(c); }); box.appendChild(tray);
    }
    area.appendChild(box); if (useOrbs) sizeOrbs(box);
    function pick(o, b) {
      if (b.dataset.done) return;
      if (o.ok) { b.dataset.done = 1; good(b); if (useOrbs) { b.classList.add('popped'); } else b.classList.add('ok'); got++; if (got >= need) setTimeout(res, 700); }
      else oops(b);
    }
  });

  // Gruplara ayır
  TASKS.groups = (t, area) => new Promise(res => {
    const box = el('div', 'col'); const bins = el('div', 'bins');
    const binEls = t.bins.map((name, i) => { const b = el('div', 'bin', `<h4>${name}</h4><div class="in"></div>`); b.dataset.i = i; bins.appendChild(b); return b; });
    const tray = el('div', 'tray cmp');
    let left = t.items.length;
    shuffle(t.items).forEach(o => {
      const c = frag(cardHTML(o)); c.dataset.b = o.b; tray.appendChild(c);
      draggable(c, { targets: () => binEls, onDrop: drop });
    });
    binEls.forEach(b => dropTarget(b, { accepts: () => true, onDrop: drop }));
    function drop(item, bin) {
      if (item.dataset.b === bin.dataset.i) { item.dataset.locked = 1; item.classList.add('ok'); $('.in', bin).appendChild(item); good(item); SND.drop(); if (--left === 0) { tray.remove(); setTimeout(res, 800); } }
      else itemOops(item);
    }
    box.append(bins, tray); area.appendChild(box);
  });

  // Eşleştir
  TASKS.match = (t, area) => new Promise(res => {
    const box = el('div', 'col'); const grid = el('div', 'pairsGrid');
    const slots = t.pairs.map((p, i) => {
      const tg = el('div', 'target', `${p[2] ? icon(p[2]) : ''}<div>${p[0]}</div><div class="slot"></div>`);
      tg.dataset.i = i; grid.appendChild(tg); return tg;
    });
    const tray = el('div', 'tray cmp'); let left = t.pairs.length;
    shuffle(t.pairs.map((p, i) => ({ t: p[1], ic: p[3], i }))).forEach(o => {
      const c = frag(cardHTML({ t: o.t, ic: o.ic })); c.dataset.i = o.i; tray.appendChild(c);
      draggable(c, { targets: () => slots, onDrop: drop });
    });
    slots.forEach(s => dropTarget(s, { accepts: () => true, onDrop: drop }));
    function drop(item, tg) {
      if (item.dataset.i === tg.dataset.i && !tg.dataset.full) { tg.dataset.full = 1; item.dataset.locked = 1; item.classList.add('ok'); $('.slot', tg).appendChild(item); good(item); if (--left === 0) { tray.remove(); setTimeout(res, 800); } }
      else itemOops(item);
    }
    box.append(grid, tray); area.appendChild(box);
  });

  // Sırala
  TASKS.order = (t, area) => new Promise(res => {
    const box = el('div', 'col'); const row = el('div', 'orderRow' + (t.words ? ' words' : ''));
    const slots = t.items.map((o, i) => { const s = el('div', 'slot', `<b>${i + 1}</b>`); s.dataset.i = i; row.appendChild(s); return s; });
    const tray = el('div', 'tray cmp'); let next = 0, left = t.items.length;
    shuffle(t.items.map((o, i) => ({ ...o, i, strip: t.strip ? art(t.strip + '_' + (i + 1)) : null }))).forEach(o => {
      const c = frag(cardHTML(o.strip ? o : { t: o.t, ic: o.ic })); c.dataset.i = o.i; tray.appendChild(c);
      draggable(c, { targets: () => slots, onDrop: drop });
    });
    slots.forEach(s => dropTarget(s, { accepts: () => true, onDrop: drop }));
    // Birden çok doğru sıra olabilir (t.alts); yerleşenlerle uyuşan sıralar açık kalır
    let orders = [t.items.map((_, i) => i), ...(t.alts || [])];
    function drop(item, s) {
      if (s.dataset.full) return SND.tap();
      const fit = orders.filter(o => o[+s.dataset.i] === +item.dataset.i);
      if (fit.length) { orders = fit; s.dataset.full = 1; item.dataset.locked = 1; item.classList.add('ok'); s.appendChild(item); good(item); if (--left === 0) { tray.remove(); setTimeout(res, 900); } }
      else itemOops(item);
    }
    box.append(row, tray); area.appendChild(box);
  });

  // Pasta: çeyrek dilimleri yerleştir
  function wedgePath(cx, cy, r, a0, a1) { const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}Z`; }
  const CAKE = `<defs><radialGradient id="ck" cx="45%" cy="40%"><stop offset="0" stop-color="#ffe3f1"/><stop offset=".6" stop-color="#ff9ccb"/><stop offset="1" stop-color="#e9579b"/></radialGradient></defs>`;
  TASKS.fill = (t, area) => new Promise(res => {
    const n = t.parts, box = el('div', 'clockWrap');
    const A = i => -Math.PI / 2 + i * 2 * Math.PI / n;
    const tgtSet = new Set(Array.from({ length: t.target }, (_, i) => i));
    const svg = `<svg class="cake" viewBox="-110 -110 220 220">${CAKE}
      <circle r="104" fill="#fff" stroke="#e8d8c8" stroke-width="6"/>
      ${Array.from({ length: n }, (_, i) => `<path class="w" data-i="${i}" d="${wedgePath(0, 0, 92, A(i), A(i + 1))}" fill="${tgtSet.has(i) ? 'rgba(255,214,90,.25)' : 'rgba(0,0,0,.04)'}" stroke="${tgtSet.has(i) ? '#ff9f1c' : '#d9c9b5'}" stroke-width="3" stroke-dasharray="${tgtSet.has(i) ? '8 6' : '0'}"/>`).join('')}
      <text id="cakeTxt" y="8" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="22" fill="#7a3ab8"></text></svg>`;
    const cake = frag(svg);
    const tray = el('div', 'tray'); let filled = 0;
    for (let k = 0; k < n; k++) {
      const p = el('div', 'piece', `<svg viewBox="-10 -10 110 110">${CAKE}<path d="${wedgePath(0, 0, 92, 0, Math.PI / 2)}" fill="url(#ck)" stroke="#fff" stroke-width="4"/><circle cx="40" cy="40" r="6" fill="#ff3b6b"/></svg>`);
      tray.appendChild(p); draggable(p, { targets: () => [...cake.querySelectorAll('path.w:not(.full)')], onDrop: drop });
    }
    cake.querySelectorAll('path.w').forEach(w => dropTarget(w, { accepts: () => true, onDrop: drop }));
    function drop(item, w) {
      const i = +w.dataset.i;
      if (!tgtSet.has(i)) return itemOops(item);
      w.classList.add('full'); w.setAttribute('fill', 'url(#ck)'); w.setAttribute('stroke', '#fff'); w.setAttribute('stroke-dasharray', '0');
      item.remove(); good(w); filled++;
      if (filled === t.target) { tray.remove(); $('#cakeTxt', cake).textContent = ''; const tg = el('div', 'tag pop', t.done); box.appendChild(tg); SND.combo(); setTimeout(res, 1800); }
    }
    box.append(cake, tray); area.appendChild(box);
  });

  // Saat
  function clockSVG(h, m, opt = {}) {
    let marks = ''; for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, big = i % 5 === 0; marks += `<line x1="${Math.sin(a) * (big ? 80 : 86)}" y1="${-Math.cos(a) * (big ? 80 : 86)}" x2="${Math.sin(a) * 92}" y2="${-Math.cos(a) * 92}" stroke="#2b2146" stroke-width="${big ? 4 : 1.5}" stroke-linecap="round"/>`; }
    let nums = ''; for (let i = 1; i <= 12; i++) { const a = i * 30 * Math.PI / 180; nums += `<text x="${Math.sin(a) * 66}" y="${-Math.cos(a) * 66 + 8}" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="22" fill="#2b2146">${i}</text>`; }
    return `<svg class="clock" viewBox="-110 -110 220 220">
      <defs><radialGradient id="cf" cx="40%" cy="35%"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#ffe9c2"/></radialGradient></defs>
      <circle r="106" fill="#c98a2e"/><circle r="100" fill="#ffcf5a"/><circle r="96" fill="url(#cf)"/>${marks}${nums}
      <g class="hh" transform="rotate(${(h % 12) * 30 + m / 2})"><line y1="10" y2="-46" stroke="#2b2146" stroke-width="9" stroke-linecap="round"/>${opt.drag ? '<circle cy="-40" r="14" fill="rgba(255,111,174,.35)"/>' : ''}</g>
      <g class="mh" transform="rotate(${m * 6})"><line y1="14" y2="-78" stroke="#ff6fae" stroke-width="6" stroke-linecap="round"/>${opt.drag ? '<circle cy="-70" r="16" fill="rgba(91,184,255,.45)" stroke="#5bb8ff" stroke-width="3"/>' : ''}</g>
      <circle r="8" fill="#2b2146"/><circle r="3" fill="#ffcf5a"/></svg>`;
  }
  const pad = n => String(n).padStart(2, '0');
  TASKS.clockRead = (t, area) => {
    const box = el('div', 'clockWrap'); box.appendChild(frag(clockSVG(t.h, t.m)));
    const sub = el('div'); box.appendChild(sub); area.appendChild(box);
    return TASKS.choose({ opts: t.opts.map((o, i) => ({ t: o, ok: i === 0 })) }, sub).then(() => { });
  };
  TASKS.clockSet = (t, area) => new Promise(res => {
    let h = 12, m = 0;
    const box = el('div', 'clockWrap'); const c = frag(clockSVG(h, m, { drag: true }));
    const side = el('div', 'col'); side.innerHTML = `<div class="tag">${t.label}</div><div class="card digital" id="dg">12:00</div><button class="btn green">Kontrol et</button>`;
    box.append(c, side); area.appendChild(box);
    const mh = $('.mh', c), hh = $('.hh', c), dg = $('#dg', side);
    let drag = null, lastM = 0;
    const draw = () => { mh.setAttribute('transform', `rotate(${m * 6})`); hh.setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2})`); dg.textContent = `${pad(h)}:${pad(m)}`; };
    const ang = e => { const r = c.getBoundingClientRect(); const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); return { a: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, d: Math.hypot(x, y) / (r.width / 2) }; };
    c.addEventListener('pointerdown', e => { const { a, d } = ang(e); const ha = ((h % 12) * 30 + m / 2) % 360; const diffH = Math.min(Math.abs(a - ha), 360 - Math.abs(a - ha)); drag = (d < .55 && diffH < 40) ? 'h' : 'm'; c.setPointerCapture(e.pointerId); SND.pick(); move(e); });
    c.addEventListener('pointermove', e => drag && move(e));
    c.addEventListener('pointerup', () => drag = null);
    function move(e) {
      const { a } = ang(e);
      if (drag === 'm') { const nm = Math.round(a / 30) * 5 % 60; if (nm !== m) { if (m >= 45 && nm <= 15) h = h % 12 + 1; else if (m <= 15 && nm >= 45) h = (h + 10) % 12 + 1; m = nm; SND.tick(); draw(); } }
      else { const nh = Math.round((a - m / 2) / 30); const v = ((nh % 12) + 12) % 12 || 12; if (v !== h) { h = v; SND.tick(); draw(); } }
    }
    $('button', side).onclick = () => {
      if (h % 12 === t.h % 12 && m === t.m) { good(c); setTimeout(res, 900); }
      else oops(c, 'Tekrar dene! İpucu: Kısa ibre saati, uzun ibre dakikayı gösterir. Uzun ibreyi 3\'ün üzerine getir.');
    };
  });

  // Eşleştirerek tek/çift
  TASKS.pairs = (t, area) => new Promise(res => {
    const box = el('div', 'col'); const field = el('div', 'ladybugs'); const pairsRow = el('div', 'orderRow');
    let sel = null, free = t.n;
    for (let i = 0; i < t.n; i++) {
      const b = el('button', 'bug pop', icon(t.ic)); b.style.animationDelay = i * .06 + 's';
      b.onclick = () => {
        if (b.dataset.paired) return; SND.tap();
        if (!sel) { sel = b; b.classList.add('sel'); return; }
        if (sel === b) { b.classList.remove('sel'); sel = null; return; }
        const pb = el('div', 'pairBox pop'); sel.classList.remove('sel'); sel.dataset.paired = b.dataset.paired = 1; pb.append(sel, b); pairsRow.appendChild(pb); SND.drop(); burst(...centerOf(pb), 10); sel = null; free -= 2;
        if (free < 2) { [...field.children].forEach(x => x.classList.add('alone')); setTimeout(ask, 600); }
      };
      field.appendChild(b);
    }
    box.append(pairsRow, field); area.appendChild(box);
    function ask() { const sub = el('div'); box.appendChild(sub); say(free ? `Bir uğur böceği eşsiz kaldı! Peki ${t.n} tek mi, çift mi?` : `Hepsi eşleşti! ${t.n} tek mi, çift mi?`); TASKS.choose({ opts: t.opts }, sub).then(res); }
  });

  // Sis silme
  TASKS.fog = (t, area) => new Promise(res => {
    const box = el('div', 'revealBox'); box.innerHTML = `<div class="under">${icon(t.show.ic)}<div>${t.show.t}</div></div><canvas></canvas>`;
    area.appendChild(box);
    const cv = $('canvas', box), cx = cv.getContext('2d');
    requestAnimationFrame(() => {
      const r = cv.getBoundingClientRect(); cv.width = r.width; cv.height = r.height;
      const gr = cx.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, '#f4f0ff'); gr.addColorStop(1, '#d7e6f5'); cx.fillStyle = gr; cx.fillRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < 90; i++) { const x = Math.random() * cv.width, y = Math.random() * cv.height, rr = 30 + Math.random() * 80; const g2 = cx.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(255,255,255,.9)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g2; cx.beginPath(); cx.arc(x, y, rr, 0, 7); cx.fill(); }
      cx.fillStyle = 'rgba(120,110,160,.55)'; cx.font = `800 ${cv.height * .09}px Nunito`; cx.textAlign = 'center'; cx.fillText('👆 Parmağınla sil', cv.width / 2, cv.height / 2);
    });
    let down = false, strokes = 0, done = false;
    const wipe = e => { const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; cx.globalCompositeOperation = 'destination-out'; const g2 = cx.createRadialGradient(x, y, 0, x, y, r.width * .09); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g2; cx.beginPath(); cx.arc(x, y, r.width * .09, 0, 7); cx.fill(); cx.globalCompositeOperation = 'source-over'; if (++strokes % 6 === 0) { SND.wipe(); check(); } };
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); wipe(e); });
    cv.addEventListener('pointermove', e => down && wipe(e));
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { down = false; check(); }));
    function check() {
      if (done) return; const d = cx.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, tot = 0; for (let i = 3; i < d.length; i += 64) { tot++; if (d[i] < 60) clear++; }
      if (clear / tot > .36) { done = true; cv.style.opacity = 0; SND.sparkle(); burst(...centerOf(box), 40); setTimeout(async () => { cv.remove(); const sub = el('div', 'subTask'); box.classList.add('mini'); area.style.flexDirection = 'column'; area.appendChild(sub); lastPrompt = t.then.say; say(t.then.say); await TASKS.choose({ opts: t.then.opts, multi: t.then.multi }, sub); res(); }, 900); }
    }
  });

  // Fener (karanlıkta bul)
  TASKS.lamp = (t, area) => new Promise(res => {
    const cave = el('div', 'cave'); if (art(RUN.st.bg)) cave.style.backgroundImage = `url(${art(RUN.st.bg)})`;
    const spots = shuffle([[18, 30], [45, 22], [78, 30], [28, 72], [60, 70], [86, 72], [50, 48]]);
    let need = t.items.filter(o => o.ok).length;
    t.items.forEach((o, i) => { const it = el('div', 'item', `${icon(o.ic)}<div class="lb">${o.t}</div>`); it.style.left = spots[i][0] + '%'; it.style.top = spots[i][1] + '%'; it.onclick = () => tap(o, it); cave.appendChild(it); });
    const cv = el('canvas'); cave.appendChild(cv); area.appendChild(cave);
    let lx = .5, ly = .5;
    const draw = () => {
      const r = cave.getBoundingClientRect(); if (cv.width !== Math.round(r.width)) { cv.width = r.width; cv.height = r.height; }
      const c = cv.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = 'rgba(8,5,20,.94)'; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'destination-out'; const R = cv.width * .16; const gg = c.createRadialGradient(lx * cv.width, ly * cv.height, R * .2, lx * cv.width, ly * cv.height, R); gg.addColorStop(0, 'rgba(0,0,0,1)'); gg.addColorStop(.7, 'rgba(0,0,0,.85)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.beginPath(); c.arc(lx * cv.width, ly * cv.height, R, 0, 7); c.fill();
      c.globalCompositeOperation = 'source-over'; const gl = c.createRadialGradient(lx * cv.width, ly * cv.height, 0, lx * cv.width, ly * cv.height, R); gl.addColorStop(0, 'rgba(255,240,180,.18)'); gl.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = gl; c.beginPath(); c.arc(lx * cv.width, ly * cv.height, R, 0, 7); c.fill();
    };
    const mv = e => { const r = cave.getBoundingClientRect(); lx = (e.clientX - r.left) / r.width; ly = (e.clientY - r.top) / r.height; draw(); };
    cave.addEventListener('pointermove', mv); cave.addEventListener('pointerdown', mv);
    requestAnimationFrame(draw); addEventListener('resize', draw);
    function tap(o, it) {
      const r = cave.getBoundingClientRect(), ir = it.getBoundingClientRect(); const dx = (ir.left + ir.width / 2 - r.left) / r.width - lx, dy = (ir.top + ir.height / 2 - r.top) / r.height - ly;
      if (Math.hypot(dx, dy * r.height / r.width) > .2) return; // karanlıkta görünmüyor
      if (it.classList.contains('found')) return;
      if (o.ok) { it.classList.add('found'); good(it); if (--need === 0) { setTimeout(() => { cv.style.transition = 'opacity 1s'; cv.style.opacity = 0; }, 400); setTimeout(res, 1500); } }
      else { it.classList.add('found'); itemOops(it, `Bu bir ${o.t.toLocaleLowerCase('tr')}! Fosil değil, aramaya devam et.`); setTimeout(() => it.classList.remove('found'), 1500); }
    }
  });

  // Taş kırma
  const ROCK = (side) => `<svg viewBox="0 0 100 90"><defs><linearGradient id="rk${side}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9a593"/><stop offset=".6" stop-color="#8a7461"/><stop offset="1" stop-color="#5e4c3e"/></linearGradient></defs>
    <path d="${side === 1 ? 'M50 4 L22 10 L6 34 L4 62 L20 84 L50 88 L44 60 L54 38 L46 20Z' : 'M50 4 L76 8 L94 30 L97 60 L82 84 L50 88 L44 60 L54 38 L46 20Z'}" fill="url(#rk${side})" stroke="#4a3a2e" stroke-width="2"/>
    <circle cx="${side === 1 ? 24 : 74}" cy="30" r="4" fill="rgba(255,255,255,.25)"/><circle cx="${side === 1 ? 30 : 70}" cy="62" r="3" fill="rgba(0,0,0,.15)"/></svg>`;
  TASKS.crack = (t, area) => new Promise(res => {
    const box = el('div', 'col'); const row = el('div', 'rocks'); box.appendChild(row); area.appendChild(box);
    const ham = el('div', 'hammer', art('cekic') ? `<img src="${art('cekic')}" style="width:1.4em">` : '🔨'); document.body.appendChild(ham);
    let opened = 0;
    t.rocks.forEach((o, i) => {
      const r = el('div', 'rock pop'); r.style.animationDelay = i * .1 + 's';
      r.innerHTML = `<div class="inside">${icon(o.ic)}<div>${o.t}</div></div><div class="half h1">${ROCK(1)}</div><div class="half h2">${ROCK(2)}</div><svg class="cracks" viewBox="0 0 100 90"></svg>`;
      let hits = 0;
      r.onpointerdown = e => {
        if (r.classList.contains('open')) return;
        ham.style.left = e.clientX - 20 + 'px'; ham.style.top = e.clientY - 70 + 'px'; ham.classList.remove('hit'); void ham.offsetWidth; ham.classList.add('hit');
        hits++; SND.crack(); burst(e.clientX, e.clientY, 8);
        r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake');
        const cr = $('.cracks', r); const paths = ['M50 6 L46 24 L54 40', 'M54 40 L44 60 L50 86', 'M46 24 L30 30 M54 40 L72 46'];
        if (hits <= 3) cr.innerHTML += `<path d="${paths[hits - 1]}" stroke="#2a1d14" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
        if (hits >= 3) { setTimeout(() => { r.classList.add('open'); cr.innerHTML = ''; SND.breakRock(); burst(...centerOf(r), 30); if (++opened === t.rocks.length) { ham.remove(); setTimeout(sortThem, 1400); } }, 150); }
      };
      row.appendChild(r);
    });
    function sortThem() {
      box.innerHTML = ''; lastPrompt = t.then.say; say(t.then.say);
      TASKS.groups({ bins: t.then.bins, items: t.rocks.map((o, i) => ({ t: o.t, ic: o.ic, b: t.then.map[i] })) }, box).then(res);
    }
  });

  // Deniz dibinde kumu kazı, fosilleri ortaya çıkar
  TASKS.dig = (t, area) => new Promise(res => {
    const box = el('div', 'cave dig'); const xs = shuffle(t.items.length > 3 ? [[17, 34], [40, 64], [63, 30], [84, 62]] : [[20, 36], [51, 62], [81, 34]]);
    const its = t.items.map((o, i) => { const e = el('div', 'item', `${icon(o.ic)}<div class="lb">${o.t}</div>`); e.style.left = xs[i][0] + '%'; e.style.top = xs[i][1] + '%'; box.appendChild(e); return { o, e, x: xs[i][0] / 100, y: xs[i][1] / 100 }; });
    const cv = el('canvas'); box.appendChild(cv); area.appendChild(box); const cx = cv.getContext('2d', { willReadFrequently: true });
    requestAnimationFrame(() => {
      const w = cv.width = Math.round(box.clientWidth), h = cv.height = Math.round(box.clientHeight), R = Math.random;
      const gr = cx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f7e2ae'); gr.addColorStop(1, '#dcb671'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) { cx.fillStyle = R() < .5 ? 'rgba(150,105,50,.28)' : 'rgba(255,250,225,.55)'; cx.fillRect(R() * w, R() * h, 2, 2); }
      cx.strokeStyle = 'rgba(165,115,55,.28)'; cx.lineWidth = 3; for (let y = h * .12; y < h; y += h * .15) { cx.beginPath(); for (let x = 0; x <= w; x += 8) cx.lineTo(x, y + Math.sin(x / w * 14 + y) * h * .02); cx.stroke(); }
      its.forEach(q => { const g2 = cx.createRadialGradient(q.x * w, q.y * h, 0, q.x * w, q.y * h, w * .1); g2.addColorStop(0, 'rgba(120,80,35,.4)'); g2.addColorStop(1, 'rgba(120,80,35,0)'); cx.fillStyle = g2; cx.fillRect(0, 0, w, h); });
      cx.fillStyle = 'rgba(110,70,30,.8)'; cx.font = `800 ${h * .08}px Nunito`; cx.textAlign = 'center'; cx.fillText('👆 Kumu parmağınla kaz', w / 2, h * .93);
    });
    let down = false, n = 0, left = its.length, last = null;
    const rub = e => {
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
      cx.globalCompositeOperation = 'destination-out'; cx.lineCap = 'round'; cx.lineWidth = cv.width * .11; cx.beginPath(); cx.moveTo(last ? last[0] : x, last ? last[1] : y); cx.lineTo(x + .1, y); cx.stroke(); cx.globalCompositeOperation = 'source-over'; const from = last || [x, y]; last = [x, y];
      if (++n % 5 === 0) { SND.dig(); burst(e.clientX, e.clientY, 2); } look(from[0], from[1], x, y);
    };
    function look(x0, y0, x, y) {
      its.forEach(q => {
        if (q.done) return; // parmağın son çizgisi fosilin üstünden geçtiyse bulundu
        const px = q.x * cv.width, py = q.y * cv.height, dx = x - x0, dy = y - y0, k = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(x0 + dx * k - px, y0 + dy * k - py) > cv.width * .085) return; q.done = true; q.e.classList.add('found');
        cx.globalCompositeOperation = 'destination-out'; cx.beginPath(); cx.arc(q.x * cv.width, q.y * cv.height, cv.width * .125, 0, 7); cx.fill(); cx.globalCompositeOperation = 'source-over';
        good(q.e); const sp = say(`Harika! ${q.o.t} buldun! ${q.o.info}`); if (--left === 0) Promise.all([Promise.race([sp, sleep(12000)]), sleep(4000)]).then(res);
      });
    }
    cv.addEventListener('pointerdown', e => { down = true; last = null; try { cv.setPointerCapture(e.pointerId); } catch (x) { } rub(e); });
    cv.addEventListener('pointermove', e => down && rub(e));
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { down = false; last = null; }));
  });

  // Duyu organları: ders kitabı şeması. o/o2: organın yeri, r/r2: çevresi, b: kutunun ortası, l: çizgi (520 x 330 birim)
  const ORGANS = {
    el: { o: [36, 122], r: [35, 38], b: [56, 42], l: [50, 78, 42, 86] },
    burun: { o: [291, 208], r: [19, 12], b: [250, 42], l: [264, 78, 285, 196] },
    goz: { o: [314, 173], r: [26, 26], o2: [234, 192], r2: [28, 27], b: [461, 85], l: [410, 95, 338, 160] },
    kulak: { o: [172, 248], r: [28, 33], o2: [366, 207], r2: [16, 33], b: [58, 285], l: [108, 280, 145, 260] },
    dil: { o: [291, 247], r: [38, 20], b: [461, 245], l: [410, 248, 329, 249] } };
  const ORGAN_AD = { el: 'Deri', kulak: 'Kulak', goz: 'Göz', burun: 'Burun', dil: 'Dil' };
  function faceBox(full) {
    const ring = ([x, y], [a, c]) => ['e0', 'e1'].map(n => `<ellipse class="${n}" cx="${x}" cy="${y}" rx="${a}" ry="${c}"/>`).join(''), W = 520, H = 330;
    const b = el('div', 'faceBox', `<img src="${art('doruk_yuz')}" alt="Doruk" draggable="false"><svg viewBox="0 0 ${W} ${H}">` + Object.entries(ORGANS).map(([k, g]) => {
      const [bx, by, ox, oy] = g.l;
      return `<g data-k="${k}"><path class="ln0" d="M${bx} ${by}L${ox} ${oy}"/><path class="ln" d="M${bx} ${by}L${ox} ${oy}"/>${ring(g.o, g.r)}${g.o2 ? ring(g.o2, g.r2) : ''}</g>`; }).join('') + '</svg>');
    const spots = Object.entries(ORGANS).map(([k, g]) => { const s = el('div', 'oslot', full ? `${icon(k)}<b>${ORGAN_AD[k]}</b>` : '<i>?</i>'); s.style.left = g.b[0] / W * 100 + '%'; s.style.top = g.b[1] / H * 100 + '%'; s.dataset.k = k; b.appendChild(s); return s; });
    // Kutuya da organın kendisine de bırakılabilir / dokunulabilir
    const near = e => {
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let best = null, bd = 1;
      spots.forEach(s => { const g = ORGANS[s.dataset.k]; if (Math.abs(x - g.b[0]) < 56 && Math.abs(y - g.b[1]) < 48) { best = s; bd = -1; } if (bd < 0) return; [[g.o, g.r], [g.o2, g.r2]].forEach(([o, q]) => { if (!o) return; const d = Math.hypot((x - o[0]) / (q[0] + 12), (y - o[1]) / (q[1] + 10)); if (d < bd) { bd = d; best = s; } }); });
      return best;
    };
    const mark = (k, on) => { b.querySelectorAll(`[data-k=${k}]`).forEach(x => x.classList.toggle('found', on)); };
    return { b, near, mark };
  }
  TASKS.organs = (t, area) => new Promise(res => {
    const wrap = el('div', 'clockWrap faceWrap'), { b, near, mark } = faceBox(); wrap.appendChild(b);
    const tray = el('div', 'tray cmp'); let left = t.organs.length;
    shuffle(t.organs).forEach(o => { const c = frag(cardHTML({ t: o.t, ic: o.k })); c.dataset.k = o.k; c._o = o; tray.appendChild(c); draggable(c, { pick: near, onDrop: drop }); });
    b.addEventListener('pointerup', e => { if (!tapSel || !tapSel.isConnected) return; const s = near(e); if (!s) return; const it = tapSel; tapSel.classList.remove('sel'); tapSel = null; drop(it, s); });
    function drop(item, s) {
      if (s.classList.contains('found')) return;
      if (item.dataset.k !== s.dataset.k) return itemOops(item);
      const o = item._o; s.innerHTML = `${icon(o.k)}<b>${o.t}</b>`; mark(o.k, true);
      item.remove(); good(s); setTimeout(() => SND.organ(o.k), 260); lastPrompt = o.say; const sp = say(o.say);
      if (--left === 0) { tray.style.visibility = 'hidden'; setTimeout(() => { SND.combo(); burst(...centerOf(b), 50); }, 400); Promise.all([Promise.race([sp, sleep(9000)]), sleep(3200)]).then(res); }
    }
    wrap.appendChild(tray); area.appendChild(wrap);
  });
  TASKS.touch = (t, area) => new Promise(async res => {
    const wrap = el('div', 'clockWrap faceWrap'), { b, near, mark } = faceBox(true); wrap.appendChild(b); area.appendChild(wrap);
    for (const q of t.qs) {
      await new Promise(r2 => {
        lastPrompt = q.q; say(q.q); let ok = false;
        b.onclick = e => {
          const s = near(e); if (!s || ok) return;
          if (s.dataset.k !== q.k) { RUN.itemMiss = true; oops(s); return; }
          ok = true; stopSpeak(); mark(q.k, true); good(s); setTimeout(() => SND.organ(q.k), 260); setTimeout(() => { mark(q.k, false); r2(); }, 1700);
        };
      });
    }
    res();
  });

  /* ───── Biletler, sertifika, öğretmen ───── */
  function overlayPanel(html) { const ov = el('div', 'overlay'); ov.innerHTML = `<div class="panel pop" style="position:relative">${html}<button class="iconbtn closeX">✕</button></div>`; scene.appendChild(ov); fitBox($('.panel', ov)); $('.closeX', ov).onclick = () => { SND.tap(); ov.remove(); }; return ov; }
  function showTickets() {
    const all = STATIONS.every(s => save.done[s.id]);
    const ov = overlayPanel(`<h2>🎫 Biletlerim</h2><p>Her durağı bitirdiğinde biletin damgalanır. Hepsini topla, Altın Sertifikanı al!</p>
      <div class="ticketWall">${STATIONS.map((s, i) => ticketHTML(i, !!save.done[s.id])).join('')}</div>
      <div style="text-align:center;margin-top:1em">${all ? '<button class="btn" id="crt">🏆 Sertifikamı göster</button>' : `<b>${Object.keys(save.done).length} / ${STATIONS.length} bilet damgalandı</b>`}</div>`);
    const c = $('#crt', ov); if (c) c.onclick = () => { ov.remove(); showCertificate(); };
  }
  function showHow() {
    overlayPanel(`<h2>❓ Nasıl oynanır?</h2><ul>
      <li>Adını yaz, <b>Yolculuğa Başla</b>'ya dokun.</li>
      <li>Haritada durağa dokun, tren bulutlara dalsın. <b>Kapıya dokun ve iki yana iyice aç!</b></li>
      <li>Kartları parmağınla <b>sürükle</b> ya da önce karta sonra kutuya <b>dokun</b>.</li>
      <li>İlk denemede doğru bilirsen <b>+10 yıldız</b> kazanırsın. Yanılırsan üzülme, tekrar dene!</li>
      <li>Üst üste 3 görevi hatasız yaparsan <b>+25 seri ödülü</b>!</li>
      <li>Her durağın sonunda <b>rozet</b> kazanır, biletini damgalatırsın. 10 bilet = <b>Altın Sertifika</b>.</li>
      <li>🔊 düğmesine dokunursan karakter yeniden okur.</li></ul>`);
  }
  function showTeacher() {
    const ov = overlayPanel(`<h2>🎓 Öğretmen paneli</h2>
      <div class="row">Karakterler konuşsun <button class="tog ${save.voice ? 'on' : ''}" data-k="voice"></button></div>
      <div class="row">Fon müziği <button class="tog ${save.music ? 'on' : ''}" data-k="music"></button></div>
      <div class="row">Ses efektleri <button class="tog ${save.sfx ? 'on' : ''}" data-k="sfx"></button></div>
      <div class="row">Bütün durakları aç (ders için) <button class="tog ${save.unlockAll ? 'on' : ''}" data-k="unlockAll"></button></div>
      <div class="row">Bu cihazdaki ilerlemeyi sıfırla <button class="btn small blue" id="rs">Sıfırla</button></div>
      <p style="opacity:.8">Konular: bütün-yarım-çeyrek, zaman ölçüleri, analog/dijital saat, uzunluk ve kütle (km, ton), tek-çift sayılar, eş/zıt/eş sesli kelimeler, olayların oluş sırası, kurallı/kuralsız ve olumlu/olumsuz cümleler, duyu organları, yaşam döngüsü, fosiller, kayaç-maden-mineral.</p>
      <p style="text-align:center;font-weight:900">Hazırlayan: A. Pınar VERDİ ♡</p>`);
    ov.querySelectorAll('.tog').forEach(b => b.onclick = () => { const k = b.dataset.k; save[k] = !save[k]; b.classList.toggle('on', save[k]); store(); SND.tap(); if (k === 'music') SND.setMusic(save.music); if (k === 'sfx') SND.setSfx(save.sfx); if (k === 'voice' && !save.voice) stopSpeak(); });
    let armed = false; $('#rs', ov).onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Emin misin? Tekrar dokun'; return; } const keep = { music: save.music, sfx: save.sfx, voice: save.voice }; save = Object.assign({ name: '', stars: 0, crystals: 0, done: {}, unlockAll: false, v2: 1 }, keep); store(); ov.remove(); showTitle(); };
  }
  function showCertificate() {
    clearScene(); setBg('bg_baslik'); hud.innerHTML = ''; confettiRain(200); SND.fanfare();
    const cv = el('canvas'); cv.width = 1600; cv.height = 1100; const c = cv.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 1600, 1100); gr.addColorStop(0, '#fff8e6'); gr.addColorStop(1, '#ffe3f1'); c.fillStyle = gr; c.fillRect(0, 0, 1600, 1100);
    c.strokeStyle = '#ffb627'; c.lineWidth = 26; c.strokeRect(30, 30, 1540, 1040); c.strokeStyle = '#7a5cff'; c.lineWidth = 6; c.strokeRect(62, 62, 1476, 976);
    c.textAlign = 'center'; c.fillStyle = '#7a3ab8'; c.font = '800 64px "Baloo 2", sans-serif'; c.fillText('3. Sınıflar Ekspresi', 800, 190);
    c.fillStyle = '#c06a12'; c.font = '800 110px "Baloo 2", sans-serif'; c.fillText('ALTIN SERTİFİKA', 800, 330);
    c.fillStyle = '#2b2146'; c.font = '800 96px "Baloo 2", sans-serif'; c.fillText(save.name || 'Gezgin', 800, 500);
    c.font = '700 40px Nunito, sans-serif'; c.fillText('Bilgi Diyarları yolculuğunun 10 durağını başarıyla tamamladı!', 800, 590);
    c.fillText(`⭐ ${save.stars} yıldız   ·   💎 ${save.crystals} kristal`, 800, 670);
    const badges = STATIONS.map(s => s.badge); c.font = '700 30px Nunito, sans-serif'; c.fillText(badges.slice(0, 5).join(' · '), 800, 760); c.fillText(badges.slice(5).join(' · '), 800, 810);
    c.font = '800 38px Nunito, sans-serif'; c.fillStyle = '#7a3ab8'; c.fillText('Hazırlayan: A. Pınar VERDİ ♡', 800, 950);
    const d = new Date(); c.font = '700 28px Nunito, sans-serif'; c.fillStyle = '#2b2146'; c.fillText(`${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, 800, 1000);
    const url = cv.toDataURL('image/png');
    const s = el('div', 'screen'); s.innerHTML = `<img src="${url}" style="max-width:88%;max-height:58%;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.45)" class="pop"><div class="menuRow"><button class="btn green" id="ag">🔄 Yeniden oyna</button></div><div class="tag" style="font-size:calc(var(--u)*2.2);margin-top:1em">📸 Ekran görüntüsü alarak sertifikanı saklayabilirsin.</div>`;
    scene.appendChild(s); $('#ag', s).onclick = () => { stopSpeak(); restart(); SND.whistle(); travel(0); };
    speak('Tebrikler! Bütün durakları tamamladın. Sen gerçek bir bilgi gezginisin!', 'duru');
  }

  // Başla
  document.addEventListener('pointerdown', () => SND.init(), { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeak(); SND.stopMusic(); } else if (save.music && RUN !== undefined) SND.startMusic(); });
  window.GAME = { jump(i, k) { RUN = { i, st: STATIONS[i], k, first: 0, total: 0, combo: 0, flawless: 0 }; setBg(STATIONS[i].bg); nextTask(); }, finish() { finishStation(); }, showTitle, showMap, runStation, travel, showGate, save: () => save };
  // Oyun güncellenip sayfa yenilenirse çocuk bulunduğu görevde kalır
  let booted = false;
  const boot = d => { if (booted) return; booted = true; const i = d && Number.isInteger(d.at) ? d.at : -1; if (STATIONS[i]) { const o = (save.prog || {})[STATIONS[i].id]; RUN = Object.assign({ i, st: STATIONS[i], k: 0, first: 0, total: 0, combo: 0, flawless: 0 }, o || {}); setBg(STATIONS[i].bg); nextTask(); } else showTitle(); };
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ at: RUN && $('.stage:not(.intro)') ? RUN.i : -1 })); } catch (e) { }
  if (hot && hot.ready) { try { hot.ready(boot); } catch (e) { boot(); } setTimeout(boot, 1500); } else boot(hot && hot.data);
})();
