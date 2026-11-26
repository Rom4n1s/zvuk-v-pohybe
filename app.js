const tones = [
  { note: 'C₄', name: 'Jemný', hz: 262, color: '#e9b49e' },
  { note: 'D₄', name: 'Teplý', hz: 294, color: '#e8c482' },
  { note: 'E₄', name: 'Jasný', hz: 330, color: '#d7dc87' },
  { note: 'F₄', name: 'Pokojný', hz: 349, color: '#9ac6a2' },
  { note: 'G₄', name: 'Zvonkohra', hz: 392, color: '#83c8c0' },
  { note: 'A₄', name: 'Krištáľ', hz: 440, color: '#8cb9dc' },
  { note: 'H₄', name: 'Iskrivý', hz: 494, color: '#a3a2d2' },
  { note: 'C₅', name: 'Vysoký', hz: 523, color: '#c89cca' },
  { note: 'D₅', name: 'Ľahký', hz: 587, color: '#df9eb4' },
  { note: 'E₅', name: 'Výrazný', hz: 659, color: '#e6a18a' },
];
const grid = document.querySelector('#tone-grid');
const noteLabel = document.querySelector('#selected-note');
const button = document.querySelector('#enable-button');
const buttonLabel = document.querySelector('#button-label');
const copy = document.querySelector('#action-copy');
const dot = document.querySelector('#permission-dot');
const toast = document.querySelector('#toast');
let selected = Number(localStorage.getItem('tone-index') || 4);
let audioContext;
let motionOn = false;
let lastShake = 0;
let previousAcceleration = null;
let toastTimer;

function drawTones() {
  grid.innerHTML = '';
  tones.forEach((tone, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'tone-option';
    item.setAttribute('role', 'radio');
    item.setAttribute('aria-checked', String(index === selected));
    item.setAttribute('aria-label', `${tone.name}, tón ${tone.note}, prehrať`);
    item.innerHTML = `<span class="note">${tone.note}</span><span class="label">${tone.name}</span>`;
    item.addEventListener('click', () => {
      selected = index;
      localStorage.setItem('tone-index', String(index));
      updateSelection();
      playTone();
    });
    grid.append(item);
  });
  updateSelection();
}
function updateSelection() {
  [...grid.children].forEach((item, index) => item.setAttribute('aria-checked', String(index === selected)));
  const tone = tones[selected];
  noteLabel.textContent = `Vybraný tón: ${tone.note} · ${tone.name}`;
}
function getAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}
function playTone() {
  const ctx = getAudio();
  if (!ctx) { showToast('Prehrávanie zvuku tento prehliadač nepodporuje.'); return; }
  const now = ctx.currentTime;
  const base = tones[selected].hz;
  // Jemné harmonické zložky vytvoria zvončekový dozvuk okolo jednej vybranej noty.
  [[1, 0.24], [2.01, 0.075], [3.9, 0.025]].forEach(([multiple, volume]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * multiple, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.5);
  });
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}
function handleMotion(event) {
  const a = event.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  const current = [a.x, a.y, a.z];
  const change = previousAcceleration ? Math.hypot(current[0] - previousAcceleration[0], current[1] - previousAcceleration[1], current[2] - previousAcceleration[2]) : 0;
  previousAcceleration = current;
  const now = Date.now();
  if (change > 10 && now - lastShake > 1250) {
    lastShake = now;
    playTone();
    if (navigator.vibrate) navigator.vibrate(35);
  }
}
async function enableMotion() {
  getAudio();
  if (!('DeviceMotionEvent' in window)) {
    copy.textContent = 'Tento prehliadač neposkytuje údaje o pohybe. Tón môžeš kedykoľvek prehrať ťuknutím na jeho políčko.';
    showToast('Pohyb nie je v tomto prehliadači dostupný.');
    return;
  }
  try {
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        showToast('Prístup k pohybu nebol povolený.');
        return;
      }
    }
    getAudio();
    window.addEventListener('devicemotion', handleMotion, { passive: true });
    motionOn = true;
    buttonLabel.textContent = 'Zatrasenie je zapnuté';
    copy.textContent = 'Hotovo. Pri zatrasení sa prehrá vybraný tón. Ak zvuk nepočuť, skontroluj hlasitosť telefónu.';
    button.disabled = true;
    button.style.opacity = '.88';
    dot.classList.add('active');
    document.querySelector('.live-indicator').innerHTML = '<i></i> POHYB ZAPNUTÝ';
    showToast('Zatrasenie je zapnuté.');
  } catch (error) {
    showToast('Povolenie sa nepodarilo. Skús to znova.');
  }
}
button.addEventListener('click', enableMotion);
drawTones();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}





