(function () {
  const { Cube, parse, invert, solved, turn, isSolved } = window.CubeKit;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');
  const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

  /* ---------- Projects: one face, nine pieces ---------- */
  const gh = 'https://github.com/Ojas2095/';
  const projects = [
    { name: 'Lead Enrichment Agent', c: 'yellow', text: 'Reads a company’s website and returns a structured profile for about $0.003. Any name, email or link it can’t find on the site gets dropped, so it can’t invent a contact.', with: 'Python, Playwright, Gemini, Pydantic', link: gh + 'lead-enrichment-agent' },
    { name: 'VoiceShield', c: 'red', light: 1, text: 'Flags AI-cloned voices and scam patterns during live phone calls. Built for Smart India Hackathon 2026 by a team of six. I led the team and built the detection model.', with: 'PyTorch, FastAPI, WebSockets, Next.js', link: gh + 'voiceshield' },
    { name: 'MedImg', c: 'white', text: 'A research prototype for skin-lesion triage. It classifies and outlines lesions, then shows a heatmap of what drove the result. Not for clinical use.', with: 'PyTorch, ONNX, Gradio', link: gh + 'medimg' },
    { name: 'AI Software Compiler', c: 'green', light: 1, text: 'Turns a plain-English app idea into page, API and database definitions. When validation fails, the model gets the exact error and repairs only that part.', with: 'FastAPI, Gemini, Pydantic, React', link: gh + 'AI_COMPILER_TASK' },
    { name: 'NaviiGo', c: 'orange', text: 'The company I co-founded: trip itineraries, bookings and maps in one place. The website is live and the mobile app is being prepared for Google Play.', with: 'Next.js, TypeScript, Leaflet, Flutter', link: 'https://naviigo.in', label: 'Visit naviigo.in' },
    { name: 'MorphOS', c: 'blue', light: 1, text: 'A desktop that runs in the browser. Drop in a screenshot of an interface and it becomes a working window. Built for MLH AI Hackfest.', with: 'Next.js, Three.js, Gemini Vision', link: gh + 'morph-os' },
    { name: 'TracePack', c: 'blue', light: 1, text: 'Turns a folder of evidence into a searchable offline report with a timeline and a checksum for every file.', with: 'Python standard library only', link: 'https://ojas2095.github.io/tracepack/', label: 'Open the live demo' },
    { name: 'GradTrack', c: 'yellow', text: 'A student app for tracking grades, attendance and placements.', with: 'React Native, Expo, TypeScript', link: gh + 'GradTrack' },
    { name: 'DocVerify', c: 'red', light: 1, text: 'Reads ID cards, certificates and invoices with OCR, then pulls out the fields with a local language model. No document leaves your machine.', with: 'Python, Flask, OCR, local LLM', link: gh + 'doc-verify' }
  ];
  const face = $('face'), piece = $('piece');
  const tiles = projects.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile' + (p.light ? ' light' : '');
    b.id = 'tile' + i;
    b.style.setProperty('--c', `var(--${p.c})`);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'piece');
    b.textContent = p.name;
    b.addEventListener('click', () => { pick(i); piece.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); });
    face.appendChild(b);
    return b;
  });
  function pick(i) {
    const p = projects[i];
    tiles.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; });
    piece.setAttribute('aria-labelledby', 'tile' + i);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
    const go = el('p', 'go', ''), a = el('a', '', p.label || 'See the code on GitHub');
    a.href = p.link; a.target = '_blank'; a.rel = 'noopener';
    go.appendChild(a);
    piece.replaceChildren(el('h3', '', p.name), el('p', '', p.text), el('p', 'with', 'Built with ' + p.with), go);
  }
  face.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tiles.indexOf(document.activeElement) + step;
    if (tiles[next]) { pick(next); tiles[next].focus(); }
  });
  pick(4);

  /* ---------- The cube that solves as you scroll ---------- */
  const SOLUTION = "R U2 F' L D B2 R' U F2 L' U' R2 D' F U B' R U R' U'";
  const moves = parse(SOLUTION);
  const states = [parse(invert(SOLUTION)).reduce(turn, solved())];
  moves.forEach(m => states.push(turn(states[states.length - 1], m)));

  const wrap = $('cube'), canvas = $('cubeCanvas'), note = $('cubeNote'), hire = $('hire');
  const cube = new Cube(canvas);
  let shown = 0, spinX = 0, spinY = 0, running = false;

  const target = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    // Finish a little early so the solved cube has a moment on the last screen
    return end > 0 ? Math.min(1, Math.max(0, scrollY / (end - innerHeight * .25))) : 0;
  };
  function paint() {
    const at = shown * moves.length, i = Math.min(moves.length, Math.floor(at + 1e-6)), part = at - i;
    cube.state = states[i];
    cube.active = null;
    if (i < moves.length && part > .001) {
      const t = calm.matches ? 0 : ease(Math.min(1, part / .82));
      cube.active = { axis: moves[i].axis, layer: moves[i].layer, angle: moves[i].angle * t };
    }
    cube.setView(-.62 + shown * Math.PI * 2 + spinX, .5 + spinY);
    cube.draw();
    note.textContent = i >= moves.length ? 'Solved in 20 moves' : at < .02 ? '20 moves to go' : `Move ${i + 1} of 20: ${moves[i].name.replace("'", '’')}`;
  }
  function place() {
    const dock = narrow.matches ? Math.min(1, Math.max(0, scrollY / (innerHeight * .55))) : 0;
    wrap.style.setProperty('--dock', dock);
    wrap.style.setProperty('--shrink', 1 - 66 / (wrap.offsetWidth || 300));
    document.body.classList.toggle('docked', dock > .02);
    const r = hire.getBoundingClientRect(), y = note.getBoundingClientRect().top + 12;
    document.body.classList.toggle('on-dark', r.top < y && r.bottom > y);
  }
  function loop() {
    const t = target();
    shown += (t - shown) * (calm.matches ? 1 : .14);
    if (Math.abs(t - shown) < .0004) shown = t;
    if (!grab) { spinX *= .92; spinY *= .92; if (Math.abs(spinX) + Math.abs(spinY) < .002) spinX = spinY = 0; }
    paint();
    if (shown !== t || spinX || spinY || grab) requestAnimationFrame(loop); else running = false;
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  let grab = null;
  canvas.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener('pointermove', e => {
    if (!grab) return;
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    grab = { x: e.clientX, y: e.clientY, far: grab.far + Math.abs(dx) + Math.abs(dy) };
    spinX += dx * .01;
    spinY = Math.max(-1, Math.min(1, spinY + dy * .01));
  });
  canvas.addEventListener('pointerup', () => { if (grab && grab.far < 6) openPlay(); grab = null; });
  canvas.addEventListener('pointercancel', () => { grab = null; });
  addEventListener('scroll', () => { place(); wake(); }, { passive: true });
  addEventListener('resize', () => { cube.resize(); place(); paint(); wake(); });
  shown = target(); place(); paint();

  /* ---------- Solve it yourself ---------- */
  const dlg = $('play'), clock = $('clock'), msg = $('playMsg');
  const MINE = 17.62;
  const toy = new Cube($('playCanvas'));
  toy.setView(-.62, .5);
  let queue = [], busy = false, phase = 'free', began = 0, tick = 0, best = null;
  try { best = parseFloat(localStorage.getItem('bestSolve')) || null; } catch (e) { /* storage is optional */ }

  const time = s => s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}` : s.toFixed(2);
  function runClock() {
    if (phase !== 'solving') return;
    clock.textContent = time((performance.now() - began) / 1000);
    tick = requestAnimationFrame(runClock);
  }
  function reset() {
    cancelAnimationFrame(tick);
    queue = []; phase = 'free'; clock.textContent = '0.00';
    msg.textContent = `My average is ${MINE} seconds on a real one.` + (best ? ` Your best here is ${time(best)}.` : '');
  }
  function openPlay() {
    if (dlg.open) return;
    toy.state = solved(); toy.active = null;
    reset();
    dlg.showModal();
    toy.resize(); toy.setView(-.62, .5); toy.draw();
    $('scramble').focus();
  }
  function push(m, quick) { queue.push({ m, ms: calm.matches ? 0 : quick ? 70 : 150 }); if (!busy) next(); }
  function next() {
    const job = queue.shift();
    if (!job) { busy = false; return; }
    busy = true;
    const { m, ms } = job, start = performance.now(), from = job.from || 0;
    (function step() {
      const t = ms ? Math.min(1, (performance.now() - start) / ms) : 1;
      toy.active = { axis: m.axis, layer: m.layer, angle: from + (m.angle - from) * ease(t) };
      if (t < 1) { toy.draw(); requestAnimationFrame(step); return; }
      toy.state = m.angle ? turn(toy.state, m) : toy.state;
      toy.active = null;
      toy.draw();
      settled();
      next();
    })();
  }
  function settled() {
    if (phase === 'scrambling' && !queue.length) {
      phase = 'ready';
      msg.textContent = 'The clock starts on your first turn.';
    } else if (phase === 'solving' && isSolved(toy.state)) {
      const s = (performance.now() - began) / 1000;
      phase = 'free';
      clock.textContent = time(s);
      const record = !best || s < best;
      if (record) { best = s; try { localStorage.setItem('bestSolve', s.toFixed(2)); } catch (e) { /* optional */ } }
      msg.textContent = s < MINE ? `You beat my ${MINE} average. Write to me, I want to know how.` : `Solved.${record ? ' That’s your best here.' : ''} My average is ${MINE} on a real one.`;
    }
  }
  function userMove(m) {
    if (phase === 'scrambling') return;
    if (phase === 'ready') { phase = 'solving'; began = performance.now(); msg.textContent = 'Go.'; runClock(); }
    push(m);
  }
  $('scramble').addEventListener('click', () => {
    reset();
    phase = 'scrambling';
    msg.textContent = 'Scrambling.';
    let last = '', before = '';
    const opposite = { R: 'L', L: 'R', U: 'D', D: 'U', F: 'B', B: 'F' };
    for (let i = 0; i < 20; i++) {
      let f;
      do f = 'RLUDFB'[Math.random() * 6 | 0]; while (f === last || (f === before && opposite[f] === last));
      before = last; last = f;
      push(parse(f + ['', "'", '2'][Math.random() * 3 | 0])[0], true);
    }
  });
  for (const suffix of ['', "'"]) for (const f of 'UDLRFB') {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = f + suffix.replace("'", '’');
    b.setAttribute('aria-label', `Turn ${{ U: 'top', D: 'bottom', L: 'left', R: 'right', F: 'front', B: 'back' }[f]} ${suffix ? 'anticlockwise' : 'clockwise'}`);
    b.addEventListener('click', () => userMove(parse(f + suffix)[0]));
    $('keys').appendChild(b);
  }
  dlg.addEventListener('keydown', e => {
    const f = e.key.toUpperCase();
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || f.length !== 1 || !'UDLRFB'.includes(f)) return;
    e.preventDefault();
    userMove(parse(f + (e.shiftKey ? "'" : ''))[0]);
  });
  const pc = $('playCanvas');
  let hold = null;
  pc.addEventListener('pointerdown', e => {
    const r = pc.getBoundingClientRect();
    hold = { x: e.clientX, y: e.clientY, hit: busy ? null : toy.hit(e.clientX - r.left, e.clientY - r.top), blocked: busy };
    pc.setPointerCapture(e.pointerId);
  });
  pc.addEventListener('pointermove', e => {
    if (!hold || hold.blocked) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (hold.hit) {
      if (Math.hypot(dx, dy) < 14) return;
      userMove(toy.dragMove(hold.hit, dx, dy));
      hold = null;
    } else {
      toy.orbit(dx * .01, dy * .01);
      hold.x = e.clientX; hold.y = e.clientY;
      if (!busy) toy.draw();
    }
  });
  pc.addEventListener('pointerup', () => { hold = null; });
  pc.addEventListener('pointercancel', () => { hold = null; });
  $('playClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', reset);
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', openPlay));
  addEventListener('resize', () => { if (dlg.open) { toy.resize(); toy.draw(); } });
})();
