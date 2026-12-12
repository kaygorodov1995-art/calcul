'use strict';

const display = document.getElementById('display');
const history = document.getElementById('history');

const OP_SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const MAX_LEN = 15;

let current = '0';
let prev = null;
let op = null;
let waiting = false;
let evaluated = false;
let error = false;

function formatNumber(n) {
  if (!Number.isFinite(n)) return 'Ошибка';
  const rounded = Math.round(n * 1e10) / 1e10;
  const s = String(rounded);
  return s.length > MAX_LEN ? rounded.toExponential(6) : s;
}

function reset() {
  current = '0';
  prev = null;
  op = null;
  waiting = false;
  evaluated = false;
  error = false;
}

function update() {
  display.textContent = error ? 'Ошибка' : current;
  history.textContent = prev !== null && op ? formatNumber(prev) + ' ' + OP_SYMBOLS[op] : '';
  display.classList.toggle('small', current.length > 9);
}

function compute() {
  const a = prev;
  const b = parseFloat(current);
  let r;
  switch (op) {
    case '+': r = a + b; break;
    case '-': r = a - b; break;
    case '*': r = a * b; break;
    case '/':
      if (b === 0) { error = true; return; }
      r = a / b;
      break;
  }
  current = formatNumber(r);
}

function inputDigit(d) {
  if (error) reset();
  if (evaluated || waiting) {
    current = d;
    evaluated = false;
    waiting = false;
  } else if (current.length < MAX_LEN) {
    current = current === '0' ? d : current + d;
  }
  update();
}

function inputDot() {
  if (error) reset();
  if (evaluated || waiting) {
    current = '0.';
    evaluated = false;
    waiting = false;
  } else if (!current.includes('.')) {
    current += '.';
  }
  update();
}

function inputOp(o) {
  if (error) return;
  if (op && !waiting) {
    compute();
    if (error) { update(); return; }
    prev = parseFloat(current);
  } else if (prev === null) {
    prev = parseFloat(current);
  }
  op = o;
  waiting = true;
  evaluated = false;
  update();
}

function equals() {
  if (error || op === null || prev === null) return;
  compute();
  prev = null;
  op = null;
  waiting = false;
  evaluated = !error;
  update();
}

function percent() {
  if (error) return;
  current = formatNumber(parseFloat(current) / 100);
  evaluated = false;
  update();
}

function negate() {
  if (error || current === '0') return;
  current = current.startsWith('-') ? current.slice(1) : '-' + current;
  update();
}

function backspace() {
  if (error) { reset(); update(); return; }
  if (evaluated || waiting) return;
  current = current.slice(0, -1);
  if (current === '' || current === '-') current = '0';
  update();
}

const actions = {
  clear: () => { reset(); update(); },
  backspace,
  percent,
  negate,
  dot: inputDot,
  equals,
};

document.querySelectorAll('.key').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.digit !== undefined) inputDigit(btn.dataset.digit);
    else if (btn.dataset.op) inputOp(btn.dataset.op);
    else actions[btn.dataset.action]();
  });
});

document.addEventListener('keydown', e => {
  if (e.key >= '0' && e.key <= '9') inputDigit(e.key);
  else if (e.key === '.' || e.key === ',') inputDot();
  else if (['+', '-', '*', '/'].includes(e.key)) inputOp(e.key);
  else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); }
  else if (e.key === 'Backspace') backspace();
  else if (e.key === 'Escape') actions.clear();
  else if (e.key === '%') percent();
});

update();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}