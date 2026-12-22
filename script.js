'use strict';

const ROWS = 7;
const COLS = 9;
const START = 3 * COLS;
const GOAL = 3 * COLS + COLS - 1;
const maze = document.getElementById('maze');
const visitedCount = document.getElementById('visited-count');
const distance = document.getElementById('distance');
const status = document.getElementById('status');
const runButton = document.getElementById('run');
const randomizeButton = document.getElementById('randomize');
const clearButton = document.getElementById('clear');
const speed = document.getElementById('speed');
const speedValue = document.getElementById('speed-value');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let walls = new Set([2, 8, 11, 14, 17, 23, 24, 29, 32, 38, 47, 49, 50, 56, 59]);
let visited = new Set();
let route = new Set();
let running = false;
let generation = 0;
const cells = [];

function neighbours(index) {
  const x = index % COLS;
  const y = Math.floor(index / COLS);
  const result = [];
  if (x + 1 < COLS) result.push(index + 1);
  if (y + 1 < ROWS) result.push(index + COLS);
  if (x > 0) result.push(index - 1);
  if (y > 0) result.push(index - COLS);
  return result;
}

// Поиск в ширину: очередь, посещённые вершины и предшественники.
function breadthFirstSearch(blocked) {
  const queue = [START];
  const seen = new Set([START]);
  const previous = new Map();
  const order = [];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    order.push(current);
    if (current === GOAL) {
      const path = [GOAL];
      let vertex = GOAL;
      while (vertex !== START) {
        vertex = previous.get(vertex);
        path.push(vertex);
      }
      return {order, path: path.reverse()};
    }
    for (const next of neighbours(current)) {
      if (blocked.has(next) || seen.has(next)) continue;
      seen.add(next);
      previous.set(next, current);
      queue.push(next);
    }
  }
  return {order, path: []};
}

function updateCell(index) {
  const cell = cells[index];
  cell.className = 'cell';
  cell.textContent = '';
  let label = 'пустая';
  if (index === START) {
    cell.classList.add('origin'); cell.textContent = 'А'; label = 'старт';
  } else if (index === GOAL) {
    cell.classList.add('destination'); cell.textContent = 'Б'; label = 'цель';
  } else if (walls.has(index)) {
    cell.classList.add('wall'); label = 'стена';
  } else if (route.has(index)) {
    cell.classList.add('path'); label = 'кратчайший путь';
  } else if (visited.has(index)) {
    cell.classList.add('checked'); label = 'проверена';
  }
  cell.setAttribute('aria-label', 'Строка ' + (Math.floor(index / COLS) + 1) + ', столбец ' + (index % COLS + 1) + ': ' + label);
  if (index !== START && index !== GOAL) cell.setAttribute('aria-pressed', String(walls.has(index)));
  cell.disabled = running || index === START || index === GOAL;
}

function render() {
  for (let index = 0; index < ROWS * COLS; index++) updateCell(index);
}

function clearResult() {
  visited.clear(); route.clear();
  visitedCount.textContent = '0';
  distance.textContent = '—';
  status.textContent = 'Готов к поиску';
}

function cancelSearch() {
  generation++;
  running = false;
  runButton.textContent = 'Найти путь';
}

function toggleWall(index) {
  if (running || index === START || index === GOAL) return;
  clearResult();
  if (walls.has(index)) walls.delete(index);
  else walls.add(index);
  render();
}

for (let index = 0; index < ROWS * COLS; index++) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.addEventListener('click', () => toggleWall(index));
  cells.push(cell);
  maze.append(cell);
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function delay() {
  return reducedMotion.matches ? 0 : [70, 28, 8][Number(speed.value) - 1];
}

async function startSearch() {
  if (running) {
    cancelSearch();
    clearResult();
    render();
    status.textContent = 'Поиск остановлен';
    return;
  }

  clearResult();
  running = true;
  const token = ++generation;
  const result = breadthFirstSearch(walls);
  runButton.textContent = 'Остановить поиск';
  status.textContent = 'Идёт поиск…';
  render();

  for (const index of result.order) {
    if (token !== generation) return;
    visited.add(index);
    updateCell(index);
    visitedCount.textContent = String(visited.size);
    if (delay()) await wait(delay());
  }

  if (token !== generation) return;
  if (result.path.length) {
    for (const index of result.path) {
      if (token !== generation) return;
      route.add(index);
      updateCell(index);
      if (delay()) await wait(Math.min(delay(), 25));
    }
    distance.textContent = String(result.path.length - 1);
    status.textContent = 'Кратчайший путь найден';
  } else {
    distance.textContent = '—';
    status.textContent = 'Пути нет — убери стену';
  }
  running = false;
  runButton.textContent = 'Найти путь';
  render();
}

function newMaze() {
  cancelSearch();
  clearResult();
  // Случайные препятствия; проверка гарантирует существование маршрута.
  let candidate;
  let attempts = 0;
  do {
    candidate = new Set();
    for (let index = 0; index < ROWS * COLS; index++) {
      if (index !== START && index !== GOAL && Math.random() < 0.26) candidate.add(index);
    }
  } while (!breadthFirstSearch(candidate).path.length && ++attempts < 100);
  walls = breadthFirstSearch(candidate).path.length ? candidate : new Set();
  render();
}

randomizeButton.addEventListener('click', newMaze);
clearButton.addEventListener('click', () => {
  cancelSearch();
  walls.clear();
  clearResult();
  render();
});
runButton.addEventListener('click', startSearch);
speed.addEventListener('input', () => {
  speedValue.value = ['Медленная', 'Средняя', 'Быстрая'][Number(speed.value) - 1];
});
document.querySelectorAll('.print').forEach(button => button.addEventListener('click', () => window.print()));
render();
