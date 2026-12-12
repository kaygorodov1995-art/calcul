'use strict';

function makeComplexCalc(panel) {
  const historyEl = panel.querySelector('.history');
  const display = panel.querySelector('.display');
  const hintEl = panel.querySelector('.hint');
  const trigEl = panel.querySelector('.trig');

  let cur = { re: '0', im: '0', part: 're' };
  let prev = null;
  let op = null;
  let waiting = false;
  let evaluated = false;
  let error = false;
  let trig = null;

  function reset() {
    cur = { re: '0', im: '0', part: 're' };
    prev = null;
    op = null;
    waiting = false;
    evaluated = false;
    error = false;
    trig = null;
  }

  function toComplex(c) {
    return { re: parseFloat(c.re), im: parseFloat(c.im) };
  }

  function fmtAngle(x) {
    return String(Math.round(x * 1e6) / 1e6);
  }

  function complexStr(z) {
    const re = formatNumber(z.re);
    const im = Math.round(z.im * 1e10) / 1e10;
    if (im === 0) return re;
    const imAbs = formatNumber(Math.abs(im));
    if (z.re === 0) return (im < 0 ? '−' : '') + imAbs + 'i';
    return re + ' ' + (im < 0 ? '−' : '+') + ' ' + imAbs + 'i';
  }

  function calc(a, b) {
    switch (op) {
      case '+': return { re: a.re + b.re, im: a.im + b.im };
      case '-': return { re: a.re - b.re, im: a.im - b.im };
      case '*': return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
      case '/': {
        const den = b.re * b.re + b.im * b.im;
        if (den === 0) return null;
        return {
          re: (a.re * b.re + a.im * b.im) / den,
          im: (a.im * b.re - a.re * b.im) / den,
        };
      }
    }
  }

  function update() {
    trigEl.hidden = !trig;
    if (trig) {
      trigEl.textContent =
        'r = ' + formatNumber(trig.r) + '\n' +
        'φ = ' + fmtAngle(trig.deg) + '° = ' + fmtAngle(trig.rad) + ' рад\n' +
        formatNumber(trig.r) + '·(cos ' + fmtAngle(trig.rad) + ' + i·sin ' + fmtAngle(trig.rad) + ')';
    }
    if (error) {
      display.textContent = 'Ошибка';
      historyEl.textContent = '';
      hintEl.textContent = 'деление на ноль';
      return;
    }
    display.textContent = complexStr(toComplex(cur));
    display.classList.toggle('small', display.textContent.length > 12);
    historyEl.textContent = prev && op ? complexStr(prev) + ' ' + OP_SYMBOLS[op] : '';
    hintEl.textContent = cur.part === 'im' ? 'ввод: мнимая часть (при i)' : 'ввод: действительная часть';
  }

  function inputDigit(d) {
    if (error) reset();
    trig = null;
    if (evaluated || waiting) {
      cur = { re: d, im: '0', part: 're' };
      evaluated = false;
      waiting = false;
    } else {
      const p = cur.part;
      if (cur[p].length < MAX_LEN) cur[p] = cur[p] === '0' ? d : cur[p] + d;
    }
    update();
  }

  function inputDot() {
    if (error) reset();
    trig = null;
    if (evaluated || waiting) {
      cur = { re: '0.', im: '0', part: 're' };
      evaluated = false;
      waiting = false;
    } else if (!cur[cur.part].includes('.')) {
      cur[cur.part] += '.';
    }
    update();
  }

  function switchPart() {
    if (error || evaluated) return;
    trig = null;
    if (cur.part === 're') {
      cur.part = 'im';
      update();
    }
  }

  function inputOp(o) {
    if (error) return;
    trig = null;
    const z = toComplex(cur);
    if (op && !waiting) {
      const r = calc(prev, z);
      if (!r) { error = true; update(); return; }
      prev = r;
    } else {
      prev = z;
    }
    op = o;
    waiting = true;
    evaluated = false;
    update();
  }

  function equals() {
    if (error || !op || !prev) return;
    trig = null;
    const r = calc(prev, toComplex(cur));
    if (!r) { error = true; update(); return; }
    cur = { re: formatNumber(r.re), im: formatNumber(r.im), part: 're' };
    prev = null;
    op = null;
    waiting = false;
    evaluated = true;
    update();
  }

  function negate() {
    if (error) return;
    trig = null;
    const p = cur.part;
    if (cur[p] === '0') return;
    cur[p] = cur[p].startsWith('-') ? cur[p].slice(1) : '-' + cur[p];
    update();
  }

  function backspace() {
    if (error) { reset(); update(); return; }
    if (evaluated || waiting) return;
    trig = null;
    const p = cur.part;
    cur[p] = cur[p].slice(0, -1);
    if (cur[p] === '' || cur[p] === '-') cur[p] = '0';
    update();
  }

  function toTrig() {
    if (error) return;
    const z = toComplex(cur);
    const r = Math.hypot(z.re, z.im);
    const rad = Math.atan2(z.im, z.re);
    trig = { r, rad, deg: rad * 180 / Math.PI };
    update();
  }

  const actions = {
    clear: () => { reset(); update(); },
    back: backspace,
    neg: negate,
    dot: inputDot,
    i: switchPart,
    trig: toTrig,
    '=': equals,
  };

  function key(k) {
    if (k >= '0' && k <= '9') inputDigit(k);
    else if (['+', '-', '*', '/'].includes(k)) inputOp(k);
    else if (actions[k]) actions[k]();
  }

  update();
  return { key };
}