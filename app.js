'use strict';

const MAX_LEN = 15;
const OP_SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };

function formatNumber(n) {
  if (!Number.isFinite(n)) return 'Ошибка';
  const rounded = Math.round(n * 1e10) / 1e10;
  const s = String(rounded);
  return s.length > MAX_LEN ? rounded.toExponential(6) : s;
}

function makeRealCalc(panel) {
  const display = panel.querySelector('.display');
  const history = panel.querySelector('.history');

  let current = '0';
  let prev = null;
  let op = null;
  let waiting = false;
  let evaluated = false;
  let error = false;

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
      case '^':
        r = Math.pow(a, b);
        break;
    }
    if (!Number.isFinite(r)) { error = true; return; }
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

  function unary(kind) {
    if (error) return;
    const x = parseFloat(current);
    let r;
    switch (kind) {
      case 'sq': r = x * x; break;
      case 'sqrt':
        if (x < 0) { error = true; update(); return; }
        r = Math.sqrt(x);
        break;
      case 'ln':
        if (x <= 0) { error = true; update(); return; }
        r = Math.log(x);
        break;
      case 'log':
        if (x <= 0) { error = true; update(); return; }
        r = Math.log10(x);
        break;
    }
    if (!Number.isFinite(r)) { error = true; update(); return; }
    current = formatNumber(r);
    evaluated = true;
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
    back: backspace,
    pct: percent,
    neg: negate,
    dot: inputDot,
    '=': equals,
    sq: () => unary('sq'),
    sqrt: () => unary('sqrt'),
    ln: () => unary('ln'),
    log: () => unary('log'),
  };

  function key(k) {
    if (k >= '0' && k <= '9') inputDigit(k);
    else if (['+', '-', '*', '/', '^'].includes(k)) inputOp(k);
    else if (actions[k]) actions[k]();
  }

  update();
  return { key };
}

const modes = {
  basic: makeRealCalc(document.getElementById('panel-basic')),
  sci: makeRealCalc(document.getElementById('panel-sci')),
  frac: makeFractionCalc(document.getElementById('panel-frac')),
  cplx: makeComplexCalc(document.getElementById('panel-cplx')),
};

let activeMode = 'basic';

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    activeMode = tab.dataset.mode;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + activeMode));
  });
});

document.querySelectorAll('.key').forEach(btn => {
  btn.addEventListener('click', () => modes[activeMode].key(btn.dataset.key));
});

document.addEventListener('keydown', e => {
  let k = null;
  if (e.key >= '0' && e.key <= '9') k = e.key;
  else if (e.key === '.' || e.key === ',') k = 'dot';
  else if (['+', '-', '*', '/', '^'].includes(e.key)) k = e.key;
  else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); k = '='; }
  else if (e.key === 'Backspace') k = 'back';
  else if (e.key === 'Escape') k = 'clear';
  else if (e.key === '%') k = 'pct';
  if (k !== null) modes[activeMode].key(k);
});

if ('serviceWorker' in navigator) {
  // в APK страница открыта по file://, где service worker недоступен; офлайн там обеспечивают assets
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}