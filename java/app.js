{
const C = window.COURSE;
const MODS = C.modules;
const KEY = 'curso-java-v1';
const EXAM_MIN = 30;
let state = null;
let CODES = [];
let SAYS = [];
let timerId = null;

const fresh = () => ({ read: {}, quiz: {}, ex: {}, exam: { ans: {}, endsAt: null, submitted: false, best: null, last: null }, rate: 0.95 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => String(s ?? '').replace(/\{\{([\s\S]+?)\}\}(?!\})/g, (_, c) => '<code>' + esc(c) + '</code>');
const $ = sel => document.querySelector(sel);
// Stable shuffled order of options per question, so the right answer is not always in the same place.
function order(q) {
  const idx = q.o.map((_, i) => i);
  if (q.keep) return idx;
  let h = 2166136261;
  for (const ch of q.q + q.o.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  for (let i = idx.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
}
function load() {
  try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
function normalize(s) {
  const f = fresh();
  if (!s || typeof s !== 'object') return f;
  return { ...f, ...s, exam: { ...f.exam, ...(s.exam || {}) } };
}

/* ---------- progress ---------- */
function quizDone(m) { const q = state.quiz[m.id]; return !!q && Object.keys(q.ans || {}).length >= m.quiz.length; }
function modProgress(m) {
  const total = m.lessons.length + 1 + m.ex.length;
  let done = m.lessons.filter(l => state.read[m.id + '/' + l.id]).length;
  if (quizDone(m)) done++;
  done += m.ex.filter((_, i) => state.ex[m.id + '/' + i]?.mark).length;
  return { done, total, pct: Math.round(done / total * 100) };
}
function overall() {
  let d = 0, t = 0;
  MODS.forEach(m => { const p = modProgress(m); d += p.done; t += p.total; });
  t += 1; if (state.exam.best != null) d += 1;
  return Math.round(d / t * 100);
}

/* ---------- pieces ---------- */
function codebox({ title, code, lang = 'java', out, outLabel, badge }) {
  const id = CODES.push(code) - 1;
  return `<div class="codebox">
  <div class="ttl"><span>${esc(title || 'Código')}</span><span class="row" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${badge ? `<span class="badge">${esc(badge)}</span>` : ''}<button class="small" data-act="copy" data-id="${id}">Copiar</button></span></div>
  <pre><code class="language-${esc(lang)}">${esc(code)}</code></pre>
  ${out != null ? `<div class="out"><b>${esc(outLabel || 'Salida (ejecutado con Java 21)')}</b><pre>${esc(out)}</pre></div>` : ''}
</div>`;
}
function badgeFor(b) {
  if (b.chk) return b.test ? 'Test ejecutado: pasa' : 'Compila con Spring Boot 3.4';
  if (b.run) return 'Verificado con Java 21';
  return '';
}
function sayBtn(text) {
  const id = SAYS.push(text) - 1;
  return `<button class="say small" data-act="say" data-id="${id}" aria-label="Escuchar en inglés">Escuchar</button>`;
}
function enList(items) {
  if (!items || !items.length) return '';
  return `<h3 style="font-size:19px;margin-top:24px">Decilo en inglés</h3><ul class="en-list">${items.map(([e, s]) =>
    `<li>${sayBtn(e)}<span class="e">${esc(e)}</span><span class="s">${esc(s)}</span></li>`).join('')}</ul>`;
}
function withSay(html) {
  // add a listen button before every English model answer paragraph
  return html.replace(/<p class="en">([\s\S]*?)<\/p>/g, (all, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/^"|"$/g, '');
    return `<div style="margin:10px 0">${sayBtn(text)}</div>` + all;
  });
}

/* ---------- nav ---------- */
function renderNav(active) {
  const items = [`<a href="#inicio" class="${active === 'inicio' ? 'on' : ''}"><span>Inicio</span></a>`]
    .concat(MODS.map((m, i) => {
      const p = modProgress(m);
      return `<a href="#m-${m.id}" class="${active === m.id ? 'on' : ''}"><span>${i + 1}. ${esc(m.short)}</span><small>${p.pct}%</small><span class="bar"><i style="width:${p.pct}%"></i></span></a>`;
    }))
    .concat([`<a href="#examen" class="${active === 'examen' ? 'on' : ''}"><span>Examen final</span><small>${state.exam.best != null ? state.exam.best + '/' + C.exam.length : ''}</small></a>`]);
  $('#side').innerHTML = items.join('');
  $('#toppct').textContent = `Progreso total: ${overall()}%`;
}

/* ---------- home ---------- */
function renderHome() {
  const lessons = MODS.reduce((a, m) => a + m.lessons.length, 0);
  const read = Object.keys(state.read).length;
  const quizzes = MODS.filter(quizDone).length;
  const exTotal = MODS.reduce((a, m) => a + m.ex.length, 0);
  const exDone = Object.values(state.ex).filter(x => x.mark).length;
  const next = MODS.find(m => modProgress(m).pct < 100);
  return `
<div class="hero">
  <div>
    <h1>Java profesional, de punta a punta</h1>
    <p>Once módulos con lecciones cortas, código que podés copiar, cuestionarios con la explicación de cada respuesta y ejercicios como los de las entrevistas técnicas: predecir la salida, encontrar el bug, completar el método y comparar respuestas de una IA. Cierra con un examen cronometrado.</p>
    <div class="row" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">
      ${next ? `<a href="#m-${next.id}"><button class="primary">${read ? 'Seguir con' : 'Empezar por'} ${esc(next.short)}</button></a>` : ''}
      <a href="#examen"><button>Ir al examen final</button></a>
    </div>
  </div>
  <div class="ring" aria-label="Tu progreso">
    <div class="big">${overall()}%</div>
    <div>Lecciones leídas: <b>${read} de ${lessons}</b></div>
    <div>Cuestionarios completos: <b>${quizzes} de ${MODS.length}</b></div>
    <div>Ejercicios hechos: <b>${exDone} de ${exTotal}</b></div>
    <div>Mejor examen: <b>${state.exam.best != null ? state.exam.best + ' de ' + C.exam.length : 'sin rendir'}</b></div>
  </div>
</div>
<div class="grid">${MODS.map((m, i) => { const p = modProgress(m); return `
  <a class="card" href="#m-${m.id}"><span class="n">Módulo ${i + 1}</span><h3>${esc(m.title)}</h3>
  <p>${m.lessons.length} lecciones · ${m.quiz.length} preguntas · ${m.ex.length} ejercicios</p>
  <span class="bar"><i style="width:${p.pct}%"></i></span></a>`; }).join('')}
  <a class="card" href="#examen"><span class="n">Cierre</span><h3>Examen final simulado</h3><p>${C.exam.length} preguntas mezcladas · ${EXAM_MIN} minutos</p><span class="bar"><i style="width:${state.exam.best != null ? 100 : 0}%"></i></span></a>
</div>
<div class="note">
  <div><h2>Qué cubre</h2>
  <p>Java orientado a objetos, Java moderno (17 y 21), aplicaciones enterprise con Spring Boot y JPA, integración con APIs, JSON y mensajería, testing, revisión de código generado por IA y cómo explicar tu código en inglés. Sirve para aprender, para repasar y para preparar entrevistas o pruebas técnicas.</p></div>
  <div><h2>Cómo usarlo</h2>
  <ul><li>Leé la lección, copiá el código y correlo vos.</li>
  <li>Hacé el cuestionario sin mirar la lección.</li>
  <li>En los ejercicios, escribí tu respuesta antes de ver la solución.</li>
  <li>Decí en voz alta las frases en inglés: explicar código hablando se practica.</li></ul></div>
  <div><h2>Código verificado</h2>
  <p>Cada ejemplo marcado "Verificado con Java 21" se ejecutó y la salida que ves es la real. El código de Spring, JPA, Jackson y Kafka se compiló con Spring Boot 3.4, y los tests de JUnit y Mockito se ejecutaron y pasan. Tu progreso se guarda solo en este navegador.</p></div>
</div>`;
}

/* ---------- module ---------- */
function renderQuiz(m) {
  const qs = state.quiz[m.id] || { ans: {}, best: null };
  const answered = Object.keys(qs.ans).length;
  const correct = m.quiz.filter((q, i) => qs.ans[i] === q.a).length;
  const items = m.quiz.map((q, i) => {
    const pick = qs.ans[i];
    const done = pick != null;
    return `<div class="q"><div class="qt">${i + 1}. ${md(q.q)}</div>
    ${q.code ? codebox({ title: 'Código', code: q.code }) : ''}
    <div class="opts">${order(q).map((j, pos) => {
      let cls = 'opt';
      if (done && j === q.a) cls += ' right';
      else if (done && j === pick) cls += ' wrong';
      return `<button class="${cls}" data-act="ans" data-m="${m.id}" data-q="${i}" data-o="${j}" ${done ? 'disabled' : ''}>${String.fromCharCode(65 + pos)}. ${md(q.o[j])}</button>`;
    }).join('')}</div>
    ${done ? `<div class="why"><span class="tag ${pick === q.a ? 'ok">Correcto.' : 'no">Incorrecto.'}</span> ${md(q.e)}</div>` : ''}
    </div>`;
  }).join('');
  const fin = answered >= m.quiz.length ? `<div class="score"><span class="num">${correct}/${m.quiz.length}</span>
    <span>${correct === m.quiz.length ? 'Perfecto.' : correct >= m.quiz.length * 0.7 ? 'Bien. Repasá las que fallaste.' : 'Conviene releer las lecciones y volver a intentarlo.'} Mejor resultado: ${qs.best ?? correct}/${m.quiz.length}.</span>
    <button data-act="retry" data-m="${m.id}">Reintentar</button></div>` : `<p style="color:var(--muted)">Respondidas ${answered} de ${m.quiz.length}.</p>`;
  return `<section class="block" id="quiz-${m.id}"><h2>Cuestionario</h2><p style="color:var(--muted)">Elegí una opción: vas a ver enseguida si es correcta y por qué.</p>${items}${fin}</section>`;
}

const KIND = { output: '¿Qué imprime?', bug: 'Encontrá el bug', complete: 'Completá el código', design: 'Analizá y proponé', english: 'Práctica oral en inglés', compare: 'Compará dos respuestas de IA', review: 'Revisá la respuesta de IA' };

function renderEx(m, x, i) {
  const k = m.id + '/' + i;
  const st = state.ex[k] || {};
  const parts = [`<div class="ex" id="ex-${m.id}-${i}"><div class="kind">${KIND[x.t] || 'Ejercicio'}</div><h3>${esc(x.title)}</h3><div>${md(x.prompt)}</div>`];
  if (x.t === 'compare') {
    parts.push(`<div class="cmp">${codebox({ title: 'Respuesta A', code: x.a })}${codebox({ title: 'Respuesta B', code: x.b })}</div>
    <div class="row"><button data-act="pick" data-k="${k}" data-v="A" class="${st.pick === 'A' ? 'primary' : ''}">A es mejor</button><button data-act="pick" data-k="${k}" data-v="B" class="${st.pick === 'B' ? 'primary' : ''}">B es mejor</button></div>`);
  } else if (x.code) {
    parts.push(codebox({ title: x.t === 'review' ? 'Respuesta del modelo' : 'Código', code: x.code, lang: x.t === 'review' ? 'plaintext' : 'java' }));
  }
  const ph = x.t === 'english' ? 'Notas o lo que dijiste (opcional)' : x.t === 'compare' || x.t === 'review' ? 'Tu justificación en inglés' : 'Tu respuesta o tu código';
  parts.push(`<label style="display:block;margin-top:12px;font-size:14px;color:var(--muted)" for="d-${m.id}-${i}">${ph}</label>
  <textarea id="d-${m.id}-${i}" data-act="draft" data-k="${k}" spellcheck="false">${esc(st.draft || '')}</textarea>
  <div class="row"><button data-act="toggle" data-k="${k}" class="${st.open ? '' : 'primary'}">${st.open ? 'Ocultar solución' : x.t === 'english' ? 'Ver respuesta modelo' : x.t === 'compare' ? 'Ver evaluación' : 'Ver solución'}</button></div>`);
  if (st.open) {
    let sol = '<div class="sol">';
    if (x.t === 'compare') {
      sol += `<p class="verdict">${st.pick ? (st.pick === x.better ? 'Elegiste bien: ' : 'No: ') : ''}la mejor es la respuesta ${x.better}.</p>`;
    }
    if (x.t === 'output' && x.out != null) {
      sol += `<p><b>Salida real (ejecutado con Java 21):</b></p><pre class="mini">${esc(x.out)}</pre>`;
    }
    sol += withSay(md(x.sol));
    if (x.solCode) {
      const isCheck = x.t === 'compare';
      sol += codebox({
        title: isCheck ? 'Cómo lo comprobé' : 'Solución',
        code: x.solCode,
        out: x.run === 'sol' ? x.out : null,
        badge: x.chk ? (x.test ? 'Test ejecutado: pasa' : 'Compila con Spring Boot 3.4') : x.run ? 'Verificado con Java 21' : ''
      });
    }
    sol += `<div class="self"><span>¿Cómo te fue?</span>
      <button class="small ${st.mark === 'ok' ? 'on ok' : ''}" data-act="mark" data-k="${k}" data-v="ok">Lo resolví</button>
      <button class="small ${st.mark === 'rev' ? 'on rev' : ''}" data-act="mark" data-k="${k}" data-v="rev">Lo tengo que repasar</button></div></div>`;
    parts.push(sol);
  }
  parts.push('</div>');
  return parts.join('');
}

function renderModule(m) {
  const idx = MODS.indexOf(m);
  const p = modProgress(m);
  const H = m.groups ? 'h3' : 'h2';
  const lesson = (l, solo) => { // solo: el bloque ya lleva el título de su única lección
    const k = m.id + '/' + l.id;
    const on = !!state.read[k];
    return `<section class="lesson" id="l-${m.id}-${l.id}">${solo === true ? '' : `<${H} class="lt">${esc(l.title)}</${H}>`}<div class="body">${md(l.body)}</div>
    ${(l.code || []).map(b => codebox({ title: b.title, code: b.code, lang: b.lang || 'java', out: b.out, badge: badgeFor(b) })).join('')}
    ${enList(l.en)}
    <button class="done-btn ${on ? 'on' : ''}" data-act="read" data-k="${k}">${on ? 'Lección leída' : 'Marcar como leída'}</button></section>`;
  };
  const chip = l => `<a href="#m-${m.id}" data-act="jump" data-to="l-${m.id}-${l.id}">${esc(l.title)}</a>`;
  // Bloques de lecciones (opcional): una lección que no esté en ningún bloque se muestra al final
  const groups = (m.groups || []).map(g => ({ ...g, ls: g.lessons.map(id => m.lessons.find(l => l.id === id)).filter(Boolean) }))
    .map(g => ({ ...g, solo: g.ls.length === 1 && g.ls[0].title === g.title }));
  const loose = m.lessons.filter(l => !groups.some(g => g.ls.includes(l)));
  const lessons = groups.map((g, i) => `<div class="group" id="g-${m.id}-${i + 1}"><h2>${esc(g.title)}</h2>${g.intro ? `<p>${md(g.intro)}</p>` : ''}</div>${g.ls.map(l => lesson(l, g.solo)).join('')}`).join('') + loose.map(l => lesson(l)).join('');
  const jumps = `<a href="#m-${m.id}" data-act="jump" data-to="quiz-${m.id}">Cuestionario</a><a href="#m-${m.id}" data-act="jump" data-to="ex-${m.id}">Ejercicios</a>`;
  const toc = groups.length
    ? groups.map(g => `<div class="toc">${g.solo ? '' : `<b>${esc(g.title)}</b>`}${g.ls.map(chip).join('')}</div>`).join('') + `<div class="toc">${loose.map(chip).join('')}${jumps}</div>`
    : `<div class="toc">${m.lessons.map(l => chip(l)).join('')}${jumps}</div>`;
  const prev = MODS[idx - 1], nxt = MODS[idx + 1];
  return `<div class="mhead"><span class="tab" style="background:var(--red);color:#fff">Módulo ${idx + 1} · ${p.pct}% completo</span>
  <h1>${esc(m.title)}</h1><p>${md(m.intro)}</p>
  ${toc}
  <div class="row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px;font-size:14px;color:var(--muted)">Audio en inglés:
    <button class="small ${state.rate >= 0.9 ? 'primary' : ''}" data-act="rate" data-v="0.95">Normal</button>
    <button class="small ${state.rate < 0.9 ? 'primary' : ''}" data-act="rate" data-v="0.75">Lento</button></div>
  </div>
  ${lessons}
  ${renderQuiz(m)}
  <section class="block" id="ex-${m.id}"><h2>Ejercicios</h2>${m.ex.map((x, i) => renderEx(m, x, i)).join('')}</section>
  <div class="row" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
    ${prev ? `<a href="#m-${prev.id}"><button>Anterior: ${esc(prev.short)}</button></a>` : '<span></span>'}
    ${nxt ? `<a href="#m-${nxt.id}"><button class="primary">Siguiente: ${esc(nxt.short)}</button></a>` : `<a href="#examen"><button class="primary">Ir al examen final</button></a>`}
  </div>`;
}

/* ---------- exam ---------- */
function examRunning() { return state.exam.endsAt && !state.exam.submitted; }
function renderExam() {
  const E = C.exam, ex = state.exam;
  if (!ex.endsAt && !ex.submitted) {
    return `<div class="mhead"><span class="tab" style="background:var(--red);color:#fff">Cierre</span><h1>Examen final simulado</h1>
    <p>${E.length} preguntas de todos los módulos, distintas de las de los cuestionarios. Tenés ${EXAM_MIN} minutos. No vas a ver si acertaste hasta entregar; al final tenés la explicación de cada una y qué módulo repasar.</p></div>
    <div class="score"><span>${ex.best != null ? `Mejor resultado: <b>${ex.best}/${E.length}</b>. Último: ${ex.last}/${E.length}.` : 'Todavía no lo rendiste.'}</span>
    <button class="primary" data-act="examstart">Empezar el examen</button></div>`;
  }
  const qs = E.map((q, i) => {
    const pick = ex.ans[i];
    const after = ex.submitted;
    return `<div class="q"><div class="qt">${i + 1}. ${md(q.q)}</div>${q.code ? codebox({ title: 'Código', code: q.code }) : ''}
    <div class="opts">${order(q).map((j, pos) => {
      let cls = 'opt';
      if (after && j === q.a) cls += ' right';
      else if (after && j === pick) cls += ' wrong';
      else if (!after && j === pick) cls += ' picked';
      return `<button class="${cls}" data-act="examans" data-q="${i}" data-o="${j}" ${after ? 'disabled' : ''}>${String.fromCharCode(65 + pos)}. ${md(q.o[j])}</button>`;
    }).join('')}</div>
    ${after ? `<div class="why"><span class="tag ${pick === q.a ? 'ok">Correcto.' : 'no">' + (pick == null ? 'Sin responder.' : 'Incorrecto.')}</span> ${md(q.e)} <a href="#m-${q.m}">Repasar ${esc(MODS.find(x => x.id === q.m)?.short || '')}</a></div>` : ''}</div>`;
  }).join('');
  if (ex.submitted) {
    const score = E.filter((q, i) => ex.ans[i] === q.a).length;
    const weak = {};
    E.forEach((q, i) => { if (ex.ans[i] !== q.a) weak[q.m] = (weak[q.m] || 0) + 1; });
    const weakList = Object.entries(weak).sort((a, b) => b[1] - a[1]).map(([id, n]) => `<a href="#m-${id}">${esc(MODS.find(x => x.id === id)?.short || id)} (${n})</a>`).join(', ');
    return `<div class="mhead"><h1>Resultado: ${score} de ${E.length}</h1>
    <p>${score >= 21 ? 'Muy bien preparado.' : score >= 17 ? 'Buen nivel. Repasá los temas donde fallaste.' : 'Todavía hay temas flojos: repasalos y volvé a intentarlo.'}${weakList ? ' Para repasar: ' + weakList + '.' : ''}</p>
    <div class="row" style="display:flex;gap:8px;margin-top:14px"><button class="primary" data-act="examreset">Nuevo intento</button></div></div>${qs}`;
  }
  const answered = Object.keys(ex.ans).length;
  return `<div class="sticky-exam"><span class="timer" id="timer"></span><span>${answered} de ${E.length} respondidas</span><span style="flex:1"></span><button class="primary" data-act="examsubmit">Entregar</button></div>
  <h1 style="font-size:34px;margin:20px 0 6px">Examen final</h1>${qs}
  <div class="row" style="display:flex;margin-top:16px"><button class="primary" data-act="examsubmit">Entregar examen</button></div>`;
}
function submitExam() {
  const ex = state.exam;
  const score = C.exam.filter((q, i) => ex.ans[i] === q.a).length;
  ex.submitted = true; ex.last = score; ex.best = ex.best == null ? score : Math.max(ex.best, score);
  save(); render(); window.scrollTo(0, 0);
}
function tick() {
  const el = document.getElementById('timer');
  if (!examRunning()) { clearInterval(timerId); timerId = null; return; }
  const left = state.exam.endsAt - Date.now();
  if (left <= 0) { submitExam(); return; }
  if (el) { const s = Math.ceil(left / 1000); el.textContent = `Quedan ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
}

/* ---------- render & events ---------- */
function route() {
  const h = location.hash.replace('#', '');
  if (h.startsWith('m-')) { const m = MODS.find(x => x.id === h.slice(2)); if (m) return { view: 'mod', m }; }
  if (h === 'examen') return { view: 'exam' };
  return { view: 'home' };
}
function render(keepScroll) {
  const y = window.scrollY;
  CODES = []; SAYS = [];
  const r = route();
  renderNav(r.view === 'mod' ? r.m.id : r.view === 'exam' ? 'examen' : 'inicio');
  $('#main').innerHTML = r.view === 'mod' ? renderModule(r.m) : r.view === 'exam' ? renderExam() : renderHome();
  if (window.hljs) document.querySelectorAll('#main pre code[class^="language-"]').forEach(el => { try { window.hljs.highlightElement(el); } catch (e) { /* plain */ } });
  if (r.view === 'exam' && examRunning()) { tick(); if (!timerId) timerId = setInterval(tick, 1000); }
  if (keepScroll) window.scrollTo(0, y);
}
function speak(text) {
  try {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = state.rate || 0.95;
    const voices = synth.getVoices();
    const v = voices.find(x => x.lang === 'en-US') || voices.find(x => (x.lang || '').startsWith('en'));
    if (v) u.voice = v;
    synth.cancel(); synth.speak(u);
  } catch (e) { /* speech not available */ }
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'copy') {
    const txt = CODES[+b.dataset.id];
    Promise.resolve().then(() => navigator.clipboard.writeText(txt)).then(() => { b.textContent = 'Copiado'; }, () => { b.textContent = 'No se pudo copiar'; });
    return;
  }
  if (a === 'say') { speak(SAYS[+b.dataset.id]); return; }
  if (a === 'jump') { ev.preventDefault(); document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  if (a === 'draft') return;
  if (a === 'read') { const k = b.dataset.k; if (state.read[k]) delete state.read[k]; else state.read[k] = true; }
  if (a === 'ans') {
    const m = MODS.find(x => x.id === b.dataset.m);
    const qs = state.quiz[m.id] || (state.quiz[m.id] = { ans: {}, best: null });
    qs.ans[b.dataset.q] = +b.dataset.o;
    if (Object.keys(qs.ans).length >= m.quiz.length) {
      const c = m.quiz.filter((q, i) => qs.ans[i] === q.a).length;
      qs.best = qs.best == null ? c : Math.max(qs.best, c);
    }
  }
  if (a === 'retry') { const qs = state.quiz[b.dataset.m]; if (qs) qs.ans = {}; save(); render(); document.getElementById('quiz-' + b.dataset.m)?.scrollIntoView(); return; }
  if (a === 'toggle') { const st = state.ex[b.dataset.k] || (state.ex[b.dataset.k] = {}); st.open = !st.open; }
  if (a === 'pick') { const st = state.ex[b.dataset.k] || (state.ex[b.dataset.k] = {}); st.pick = b.dataset.v; }
  if (a === 'mark') { const st = state.ex[b.dataset.k] || (state.ex[b.dataset.k] = {}); st.mark = st.mark === b.dataset.v ? undefined : b.dataset.v; }
  if (a === 'rate') { state.rate = +b.dataset.v; }
  if (a === 'examstart') { state.exam = { ...state.exam, ans: {}, submitted: false, endsAt: Date.now() + EXAM_MIN * 60000 }; save(); render(); window.scrollTo(0, 0); return; }
  if (a === 'examans') { state.exam.ans[b.dataset.q] = +b.dataset.o; }
  if (a === 'examsubmit') { const n = Object.keys(state.exam.ans).length; if (n < C.exam.length && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Te faltan ${C.exam.length - n}. Tocá otra vez para entregar`; return; } submitExam(); return; }
  if (a === 'examreset') { state.exam = { ...state.exam, ans: {}, submitted: false, endsAt: null }; save(); render(); window.scrollTo(0, 0); return; }
  save(); render(true);
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset && t.dataset.act === 'draft') {
    const st = state.ex[t.dataset.k] || (state.ex[t.dataset.k] = {});
    st.draft = t.value; save();
  }
});
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

function start(data) {
  state = normalize(data && data.read ? data : load());
  window.claude?.hot?.snapshot?.(() => state);
  render();
}
const hot = window.claude?.hot;
if (hot && hot.ready) hot.ready(start); else start(hot?.data ?? null);
}
