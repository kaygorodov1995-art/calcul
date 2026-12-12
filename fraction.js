'use strict';

function makeFractionCalc(panel) {
  const historyEl = panel.querySelector('.history');
  const numEl = panel.querySelector('.frac-num');
  const denEl = panel.querySelector('.frac-den');
  const fracEl = panel.querySelector('.frac');
  const decEl = panel.querySelector('.sub');

  const PART_LEN = 12;
  let cur = { n: '0', d: null, part: 'n' };
  let prev = null;
  let op = null;
  let waiting = false;
  let evaluated = false;
  let error = false;

  function reset() {
    cur = { n: '0', d: null, part: 'n' };
    prev = null;
    op = null;
    waiting = false;
    evaluated = false;
    error = false;
  }

  function gcd(a, b) {
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }

  function norm(n, d) {
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n < 0n ? -n : n, d) || 1n;
    return { n: n / g, d: d / g };
  }

  function toFrac(c) {
    const d = BigInt(c.d === null ? '1' : c.d);
    if (d === 0n) return null;
    return norm(BigInt(c.n), d);
  }

  function fracStr(f) {
    return f.d === 1n ? String(f.n) : f.n + '/' + f.d;
  }

  function calc(a, b) {
    let n, d;
    switch (op) {
      case '+': n = a.n * b.d + b.n * a.d; d = a.d * b.d; break;
      case '-': n = a.n * b.d - b.n * a.d; d = a.d * b.d; break;
      case '*': n = a.n * b.n; d = a.d * b.d; break;
      case '/':
        if (b.n === 0n) return null;
        n = a.n * b.d; d = a.d * b.n;
        break;
    }
    return norm(n, d);
  }

  function update() {
    if (error) {
      fracEl.hidden = true;
      decEl.textContent = 'Ошибка: знаменатель не может быть нулём';
      historyEl.textContent = '';
      return;
    }
    fracEl.hidden = false;
    numEl.textContent = cur.n;
    denEl.textContent = cur.d === null ? '1' : cur.d;
    historyEl.textContent = prev && op ? fracStr(prev) + ' ' + OP_SYMBOLS[op] : '';
    const f = toFrac(cur);
    if (!f) {
      decEl.textContent = 'знаменатель = 0';
    } else if (f.d === 1n) {
      decEl.textContent = '= ' + formatNumber(Number(f.n));
    } else {
      decEl.textContent = '≈ ' + formatNumber(Number(f.n) / Number(f.d));
    }
  }

  function inputDigit(d) {
    if (error) reset();
    if (evaluated || waiting) {
      cur = { n: d, d: null, part: 'n' };
      evaluated = false;
      waiting = false;
    } else {
      const p = cur.part;
      const s = cur[p] === null ? '' : cur[p];
      if (s.length < PART_LEN) cur[p] = (s === '0' || s === '') ? d : s + d;
    }
    update();
  }

  function switchPart() {
    if (error || evaluated) return;
    if (cur.part === 'n') {
      cur.part = 'd';
      update();
    }
  }

  function inputOp(o) {
    if (error) return;
    const f = toFrac(cur);
    if (!f) { error = true; update(); return; }
    if (op && !waiting) {
      const r = calc(prev, f);
      if (!r) { error = true; update(); return; }
      prev = r;
    } else {
      prev = f;
    }
    op = o;
    waiting = true;
    evaluated = false;
    update();
  }

  function equals() {
    if (error || !op || !prev) return;
    const f = toFrac(cur);
    if (!f) { error = true; update(); return; }
    const r = calc(prev, f);
    if (!r) { error = true; update(); return; }
    cur = { n: String(r.n), d: r.d === 1n ? null : String(r.d), part: 'n' };
    prev = null;
    op = null;
    waiting = false;
    evaluated = true;
    update();
  }

  function negate() {
    if (error) return;
    const p = cur.part;
    const s = cur[p] === null ? '0' : cur[p];
    if (s === '0') return;
    cur[p] = s.startsWith('-') ? s.slice(1) : '-' + s;
    update();
  }

  function backspace() {
    if (error) { reset(); update(); return; }
    if (evaluated || waiting) return;
    const p = cur.part;
    let s = cur[p] === null ? '' : cur[p].slice(0, -1);
    if (s === '' || s === '-') s = p === 'n' ? '0' : null;
    cur[p] = s;
    update();
  }

  const actions = {
    clear: () => { reset(); update(); },
    back: backspace,
    neg: negate,
    frac: switchPart,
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