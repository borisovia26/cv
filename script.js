'use strict';

// Тема интерфейса: выбор хранится только на устройстве пользователя.
const root = document.documentElement;
const themeButton = document.querySelector('.theme-button');
const themeSymbol = themeButton.querySelector('.theme-symbol');
const themeColor = document.querySelector('meta[name="theme-color"]');
let savedTheme;
try { savedTheme = localStorage.getItem('ivan-cv-theme'); } catch (_) {}

function setTheme(theme) {
  const dark = theme === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  themeSymbol.textContent = dark ? '◑' : '◐';
  themeColor.content = dark ? '#14161a' : '#f5f5f2';
}
setTheme(savedTheme === 'dark' ? 'dark' : 'light');
themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('ivan-cv-theme', next); } catch (_) {}
});

// Сохранить короткую печатную версию CV средствами браузера.
document.querySelectorAll('.print-trigger').forEach(button => button.addEventListener('click', () => window.print()));

// Интерактивная лаборатория: реальные вычисления вместо фонового видео.
const canvas = document.getElementById('visual');
const ctx = canvas.getContext('2d');
const modeButtons = [...document.querySelectorAll('.mode-button')];
const parameter = document.getElementById('parameter');
const parameterLabel = document.getElementById('parameter-label');
const parameterValue = document.getElementById('parameter-value');
const description = document.getElementById('visual-description');
const formula = document.getElementById('formula');
const playButton = document.getElementById('play');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

const modes = {
  curve: {
    min:1,max:6,step:1,value:3,label:'Частота',
    description:'Фигура Лиссажу: форма кривой меняется при изменении частоты.',
    alt:'Фигура Лиссажу на координатной сетке',
    formula: value => ['x = sin(' + value + 't + φ)', 'y = sin(2t)']
  },
  wave: {
    min:1,max:6,step:1,value:2,label:'Частота',
    description:'Синусоида: увеличение частоты добавляет колебания на том же интервале.',
    alt:'График синусоиды на координатной сетке',
    formula: value => ['y = sin(' + value + 'x + φ)']
  },
  data: {
    min:12,max:84,step:12,value:48,label:'Количество точек',
    description:'Синтетический набор точек на спирали: измените количество наблюдений.',
    alt:'Синтетические точки, образующие спираль на координатной сетке',
    formula: value => ['r ∝ √i', 'θ = i · 2.40 + φ', 'n = ' + value]
  }
};

let mode = 'curve';
let phase = 0.6;
let running = !motionPreference.matches;
let raf = 0, lastTime = 0;
let width = 0, height = 0;
let isVisible = true;

function updateControl() {
  const m = modes[mode];
  const value = Number(parameter.value);
  const fraction = (value - m.min) / (m.max - m.min);
  parameter.style.setProperty('--progress', (fraction * 100) + '%');
  parameterValue.value = String(value);
  formula.replaceChildren();
  m.formula(value).forEach((line, i) => {
    if (i) formula.append(document.createElement('br'));
    formula.append(document.createTextNode(line));
  });
  canvas.setAttribute('aria-label', m.alt + ', ' + m.label.toLowerCase() + ': ' + value);
  draw();
}

function selectMode(next) {
  mode = next;
  const m = modes[mode];
  modeButtons.forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  parameter.min = String(m.min);
  parameter.max = String(m.max);
  parameter.step = String(m.step);
  parameter.value = String(m.value);
  parameterLabel.textContent = m.label;
  description.textContent = m.description;
  updateControl();
}

modeButtons.forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
parameter.addEventListener('input', () => {
  modes[mode].value = Number(parameter.value);
  updateControl();
});

function setRunning(value) {
  running = value;
  const text = running ? 'Приостановить анимацию' : 'Запустить анимацию';
  playButton.setAttribute('aria-label', text);
  playButton.title = text;
  playButton.querySelector('span').textContent = running ? 'Ⅱ' : '▷';
  if (!running && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  lastTime = 0;
  schedule();
}

function schedule() {
  if (running && isVisible && !document.hidden && !raf && ctx) raf = requestAnimationFrame(frame);
}

function frame(time) {
  raf = 0;
  if (!running || !isVisible || document.hidden) { lastTime = 0; return; }
  const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  phase += elapsed * 0.45;
  draw();
  schedule();
}

function resizeCanvas() {
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function drawGrid() {
  ctx.clearRect(0,0,width,height);
  const step = Math.max(24, Math.min(37, width / 12));
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#30394a';
  ctx.beginPath();
  for(let x=width/2 % step; x<width; x+=step) { ctx.moveTo(x,0); ctx.lineTo(x,height); }
  for(let y=height/2 % step; y<height; y+=step) { ctx.moveTo(0,y); ctx.lineTo(width,y); }
  ctx.stroke();
  ctx.strokeStyle = '#657089';
  ctx.beginPath();
  ctx.moveTo(width/2,0); ctx.lineTo(width/2,height);
  ctx.moveTo(0,height/2); ctx.lineTo(width,height/2);
  ctx.stroke();
}

function dot(x,y,r,color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

function curve(value) {
  const scale = Math.min(width * .36, height * .37);
  const cx = width/2, cy = height/2;
  for(let trail=2; trail>=0; trail--) {
    ctx.beginPath();
    for(let i=0;i<=720;i++) {
      const t = i / 720 * Math.PI * 2;
      const x = cx + Math.sin(value*t + phase - trail*.13) * scale;
      const y = cy - Math.sin(2*t) * scale;
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.lineWidth = trail === 0 ? 2.5 : 1.2;
    ctx.strokeStyle = trail === 0 ? '#b7c1ff' : trail === 1 ? '#697ee580' : '#5362bf40';
    ctx.stroke();
  }
  const t = phase * 1.4;
  dot(cx+Math.sin(value*t+phase)*scale,cy-Math.sin(2*t)*scale,4,'#e1e8ff');
}

function wave(value) {
  const amp = height * .33;
  const cx = width / 2, cy = height / 2;
  for(let trail=2;trail>=0;trail--) {
    ctx.beginPath();
    for(let x=0;x<=width;x+=1.3) {
      const a = (x-cx)/width*Math.PI*2;
      const y = cy - Math.sin(value*a + phase-trail*.19) * amp;
      if (x===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=trail===0?'#b7c1ff':trail===1?'#697ee580':'#5362bf40';
    ctx.lineWidth=trail===0?2.5:1.1;
    ctx.stroke();
  }
  dot(cx,cy-Math.sin(phase)*amp,4,'#e1e8ff');
}

function data(value) {
  const scale = Math.min(width,height)*.41;
  const cx = width/2, cy = height/2;
  for(let i=0;i<value;i++) {
    const r = scale * Math.sqrt(i/Math.max(value-1,1));
    const a = i * 2.4 + phase*.25;
    const x = cx+Math.cos(a)*r, y = cy-Math.sin(a)*r;
    const hue = 220 + 38 * i / value;
    dot(x,y,3.1+(i%3)*.65,'hsl('+hue+' 92% '+(73+13*i/value)+'%)');
  }
}

function draw() {
  if (!ctx || width <= 0 || height <= 0) return;
  drawGrid();
  const value = Number(parameter.value);
  if (mode === 'curve') curve(value);
  else if (mode === 'wave') wave(value);
  else data(value);
}

playButton.addEventListener('click', () => setRunning(!running));
motionPreference.addEventListener?.('change', event => setRunning(!event.matches));
window.addEventListener('resize', resizeCanvas, {passive:true});
if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(canvas);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    isVisible = entries[0].isIntersecting;
    lastTime=0;
    schedule();
  }).observe(canvas);
}
document.addEventListener('visibilitychange', () => { lastTime=0; schedule(); });
resizeCanvas();
selectMode(mode);
setRunning(running);
