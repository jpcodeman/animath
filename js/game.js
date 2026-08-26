/* Animath — a friendly multiplication game. Save the animals! */
(function () {
  'use strict';

  // ---- Animals (index + 1 == the level they first appear in) ----
  const ANIMALS = [
    { emoji: '🐶', name: 'Puppy' },
    { emoji: '🐱', name: 'Kitten' },
    { emoji: '🐰', name: 'Bunny' },
    { emoji: '🦊', name: 'Fox' },
    { emoji: '🐼', name: 'Panda' },
    { emoji: '🐨', name: 'Koala' },
    { emoji: '🦁', name: 'Lion' },
    { emoji: '🐯', name: 'Tiger' },
    { emoji: '🐸', name: 'Frog' },
    { emoji: '🐵', name: 'Monkey' },
    { emoji: '🐷', name: 'Piglet' },
    { emoji: '🐮', name: 'Calf' },
  ];
  const MAX_LEVEL = 12;
  const ANIMALS_PER_LEVEL = 10;

  // ---- Persistent state ----
  const STORE_KEY = 'animath.v1';
  const defaultState = () => ({ levels: {}, animals: {}, totalSaved: 0, muted: false });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  let state = loadState();
  const app = document.getElementById('app');
  const muteBtn = document.getElementById('muteBtn');
  let detachControls = null; // removes level key/swipe listeners when leaving a level

  // ---- Helpers ----
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const todayStr = () => new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  function firstInteraction() {
    if (!state.muted) Music.ensureStarted();
  }
  document.addEventListener('pointerdown', firstInteraction, { once: true });

  // ---- Music toggle ----
  function refreshMuteBtn() { muteBtn.textContent = state.muted ? '🔇' : '🔊'; }
  muteBtn.addEventListener('click', () => {
    state.muted = !state.muted;
    Music.setEnabled(!state.muted);
    saveState();
    refreshMuteBtn();
  });
  refreshMuteBtn();

  // ================= HOME =================
  function renderHome() {
    if (detachControls) { detachControls(); detachControls = null; }
    app.classList.remove('level-mode');
    app.innerHTML = '';

    const title = el('div', 'title');
    title.appendChild(el('h1', null, 'Animath'));
    title.appendChild(el('p', null, 'Solve the math and save the animals!'));
    title.appendChild(el('div', 'paws', '🐾 🐾 🐾'));
    app.appendChild(title);

    // Levels
    app.appendChild(el('div', 'section-title', '🗺️ Choose a Level'));
    const grid = el('div', 'level-grid');
    for (let lvl = 1; lvl <= MAX_LEVEL; lvl++) {
      const beats = (state.levels[lvl] && state.levels[lvl].beats) || [];
      const card = el('button', 'level-card tint' + (lvl % 5));
      if (beats.length) card.appendChild(el('div', 'star-badge', '⭐ ' + beats.length));
      card.appendChild(el('div', 'lvl-num', String(lvl)));
      card.appendChild(el('div', 'lvl-range', lvl + '× table'));
      const variety = ANIMALS.slice(0, lvl).map(a => a.emoji).slice(0, 6).join(' ');
      card.appendChild(el('div', 'lvl-animals', variety + (lvl > 6 ? ' …' : '')));
      card.appendChild(el('div', 'lvl-beats', beats.length ? 'beaten ' + beats.length + '×' : 'not yet beaten'));
      card.addEventListener('click', () => startLevel(lvl));
      grid.appendChild(card);
    }
    app.appendChild(grid);

    // Stats
    app.appendChild(el('div', 'section-title', '🏆 Your Rescues'));
    const statRow = el('div', 'stat-row');
    const totalBeats = Object.values(state.levels).reduce((s, l) => s + (l.beats ? l.beats.length : 0), 0);
    const kinds = Object.values(state.animals).filter(v => v > 0).length;
    statRow.appendChild(statPill(state.totalSaved, 'animals saved'));
    statRow.appendChild(statPill(totalBeats, 'levels beaten'));
    statRow.appendChild(statPill(kinds + '/' + ANIMALS.length, 'kinds found'));
    app.appendChild(statRow);

    // Collection
    app.appendChild(el('div', 'section-title', '🐾 Animal Friends'));
    const coll = el('div', 'collection');
    ANIMALS.forEach(a => {
      const count = state.animals[a.emoji] || 0;
      const chip = el('div', 'animal-chip' + (count ? '' : ' locked'));
      chip.appendChild(el('div', 'emoji', count ? a.emoji : '❓'));
      chip.appendChild(el('div', 'name', a.name));
      chip.appendChild(el('div', 'count', count ? '×' + count : '—'));
      coll.appendChild(chip);
    });
    app.appendChild(coll);

    // History
    app.appendChild(el('div', 'section-title', '📅 Level History'));
    const hist = el('div', 'history');
    const rows = [];
    for (let lvl = 1; lvl <= MAX_LEVEL; lvl++) {
      const beats = (state.levels[lvl] && state.levels[lvl].beats) || [];
      if (!beats.length) continue;
      const row = el('div', 'history-row');
      row.appendChild(el('div', 'lv', 'Level ' + lvl));
      const counts = {};
      beats.forEach(d => { counts[d] = (counts[d] || 0) + 1; });
      const txt = Object.keys(counts).map(d => d + (counts[d] > 1 ? ' (×' + counts[d] + ')' : '')).join(' · ');
      row.appendChild(el('div', 'dates', txt));
      rows.push(row);
    }
    if (rows.length) rows.forEach(r => hist.appendChild(r));
    else hist.appendChild(el('div', 'history-empty', 'No levels beaten yet — pick a level above to start! 🌟'));
    app.appendChild(hist);

    // Reset
    const actions = el('div', 'small-actions');
    const reset = el('button', 'link-btn', 'Reset all progress');
    reset.addEventListener('click', () => {
      if (confirm('Reset all rescues and history? This cannot be undone.')) {
        state = defaultState();
        state.muted = Music.enabled ? false : state.muted;
        saveState();
        renderHome();
      }
    });
    actions.appendChild(reset);
    app.appendChild(actions);

    window.scrollTo(0, 0);
  }

  function statPill(big, lbl) {
    const p = el('div', 'stat-pill');
    p.appendChild(el('div', 'big', String(big)));
    p.appendChild(el('div', 'lbl', lbl));
    return p;
  }

  // ================= LEVEL PLAY =================
  const COLS = 12, ROWS = 5, VIEW_COLS = 6.5;
  const DECOY_BUSHES = 3, ROCKS = 7, CAM_MARGIN = 1.5;
  const FLOWERS = ['🌼', '🌷', '🌸', '🌻', '🍄', '🌿'];

  // True if any of the 8 surrounding cells already holds a rock.
  function hasRockNeighbor(cells, r, c) {
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const n = cells[(r + dr) + '_' + (c + dc)];
        if (n && n.type === 'rock') return true;
      }
    return false;
  }

  function startLevel(lvl) {
    firstInteraction();
    const variety = Math.min(lvl, ANIMALS.length);
    const pool = ANIMALS.slice(0, variety);

    // Fill 10 tiles from this level's variety. If there are more varieties than
    // tiles (levels 11–12), pick 10 at random so every animal can appear;
    // otherwise show each variety at least once and fill the rest randomly.
    const animalList = [];
    if (variety >= ANIMALS_PER_LEVEL) {
      animalList.push(...shuffle(pool.slice()).slice(0, ANIMALS_PER_LEVEL));
    } else {
      animalList.push(...pool);
      while (animalList.length < ANIMALS_PER_LEVEL) animalList.push(pool[rand(variety)]);
    }
    shuffle(animalList);

    // The girl starts in the bottom-left corner.
    const start = { c: 0, r: ROWS - 1 };
    const openCells = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (!(c === start.c && r === start.r)) openCells.push({ c, r });
    shuffle(openCells);

    const cells = {};
    let idx = 0;
    animalList.forEach((animal) => {
      const p = openCells[idx++];
      cells[p.r + '_' + p.c] = { type: 'animal', animal: animal, solved: false };
    });
    // A few empty bushes so finding an animal is a happy surprise.
    for (let i = 0; i < DECOY_BUSHES; i++) {
      const p = openCells[idx++];
      if (p) cells[p.r + '_' + p.c] = { type: 'bush', cleared: false };
    }
    // Rocks you cannot walk onto. Never placed next to another rock, so they
    // can't form a wall that traps an animal.
    let placedRocks = 0;
    const rest = [];
    for (let i = idx; i < openCells.length; i++) {
      const p = openCells[i];
      if (placedRocks < ROCKS && !hasRockNeighbor(cells, p.r, p.c)) {
        cells[p.r + '_' + p.c] = { type: 'rock' };
        placedRocks++;
      } else {
        rest.push(p);
      }
    }
    const flowers = {};
    rest.forEach((p) => {
      if (Math.random() < 0.26) flowers[p.r + '_' + p.c] = pick(FLOWERS);
    });

    const session = {
      lvl, cells, flowers,
      girl: { c: start.c, r: start.r }, facing: 'up',
      saved: 0, busy: false, scrollCells: 0, cellPx: 0,
    };
    renderLevel(session);
  }

  function renderLevel(session) {
    if (detachControls) { detachControls(); detachControls = null; }
    app.classList.add('level-mode');
    app.innerHTML = '';
    const { lvl } = session;

    const screen = el('div', 'level-screen');
    app.appendChild(screen);

    const header = el('div', 'play-header');
    const back = el('button', 'btn ghost', '←');
    back.addEventListener('click', renderHome);
    header.appendChild(back);
    header.appendChild(el('h2', null, 'Level ' + lvl));
    header.appendChild(el('div', 'spacer'));
    header.appendChild(el('div', 'lvl-range', lvl + '× table'));
    screen.appendChild(header);
    session.headerEl = header;

    // Rescue tray — its own bar above the board frame.
    const panel = el('div', 'rescue-panel');
    session.panelEl = panel;
    const trayTitle = el('div', 'rescue-title', '');
    panel.appendChild(trayTitle);
    const tray = el('div', 'rescue-tray');
    session.slotEls = [];
    for (let i = 0; i < ANIMALS_PER_LEVEL; i++) {
      const slot = el('div', 'slot', '🐾');
      slot.style.opacity = '0.35';
      session.slotEls.push(slot);
      tray.appendChild(slot);
    }
    panel.appendChild(tray);
    screen.appendChild(panel);
    session.trayTitle = trayTitle;

    const hint = el('div', 'field-hint', 'Tap the arrows to walk 👣 — find the animals hiding in the bushes!');
    screen.appendChild(hint);
    session.hintEl = hint;

    // Board + arrows frame: fills the remaining space; its children are positioned
    // absolutely by layoutField.
    const frame = el('div', 'board-frame');
    screen.appendChild(frame);
    session.frameEl = frame;

    // Field viewport + scrolling world
    const field = el('div', 'field');
    const world = el('div', 'field-world');
    const grid = el('div', 'field-grid');
    session.cellEls = {};
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const key = r + '_' + c;
        const cell = el('div', 'field-cell' + ((r + c) % 2 ? ' shade' : ''));
        const info = session.cells[key];
        if (info && (info.type === 'animal' || info.type === 'bush')) {
          cell.appendChild(el('div', 'cell-bush', '🌳'));
        } else if (info && info.type === 'rock') {
          cell.appendChild(el('div', 'cell-rock', '🪨'));
        } else if (session.flowers[key]) {
          cell.appendChild(el('div', 'cell-deco', session.flowers[key]));
        }
        session.cellEls[key] = cell;
        grid.appendChild(cell);
      }
    }
    world.appendChild(grid);

    const girl = el('div', 'girl');
    girl.dataset.dir = session.facing;
    girl.appendChild(el('div', 'girl-sprite'));
    session.girlEl = girl;
    world.appendChild(girl);

    field.appendChild(world);
    const toast = el('div', 'toast');
    session.toastEl = toast;
    field.appendChild(toast);
    session.fieldEl = field;
    session.worldEl = world;
    session.gridEl = grid;
    frame.appendChild(field);

    // Arrow pad
    const dpad = el('div', 'dpad');
    session.dpadEl = dpad;
    const mk = (cls, glyph, dc, dr) => {
      const b = el('button', cls, glyph);
      b.addEventListener('click', (e) => { e.preventDefault(); move(session, dc, dr); });
      return b;
    };
    dpad.appendChild(mk('up', '⬆️', 0, -1));
    dpad.appendChild(mk('left', '⬅️', -1, 0));
    dpad.appendChild(el('div', 'dpad-center', '🌼'));
    dpad.appendChild(mk('right', '➡️', 1, 0));
    dpad.appendChild(mk('down', '⬇️', 0, 1));
    frame.appendChild(dpad);

    // Keyboard + swipe controls
    const onKey = (e) => {
      const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (m) { e.preventDefault(); move(session, m[0], m[1]); }
    };
    window.addEventListener('keydown', onKey);

    let sx = 0, sy = 0;
    const onTouchStart = (e) => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; };
    const onTouchEnd = (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) move(session, dx > 0 ? 1 : -1, 0);
      else move(session, 0, dy > 0 ? 1 : -1);
    };
    field.addEventListener('touchstart', onTouchStart, { passive: true });
    field.addEventListener('touchend', onTouchEnd, { passive: true });

    const onResize = () => layoutField(session);
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(() => layoutField(session));
    ro.observe(frame);
    detachControls = () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };

    layoutField(session);
    updateTray(session);
    window.scrollTo(0, 0);
  }

  // Lay out the board (a rectangle with ratio VIEW_COLS:ROWS) and the arrows (a
  // fixed square) inside the frame that fills the remaining space. The board fills
  // the frame; the arrows sit below until the board becomes height-limited and
  // there's room to place them on the right. The group stays centered.
  function layoutField(session) {
    const frame = session.frameEl;
    const W = frame.clientWidth;
    const H = frame.clientHeight;
    if (W < 4 || H < 4) return;

    const square = Math.max(session.dpadEl.offsetWidth, session.dpadEl.offsetHeight) || 200;
    const AR = VIEW_COLS / ROWS;
    const GAP = 16; // 1rem gap between the board and the arrows

    // Reference sizing with the arrows below.
    const rectWBottom = Math.min(W, Math.max(0, H - GAP - square) * AR);
    const heightConstrained = rectWBottom < W - 0.5;
    const canSide = heightConstrained && W >= rectWBottom + GAP + square;

    let rectW, rectH, groupW, groupH, groupLeft, groupTop, boardLeft, boardTop, sqLeft, sqTop;
    if (canSide) {
      rectW = Math.min(W - GAP - square, H * AR);
      rectH = rectW / AR;
      groupW = rectW + GAP + square;
      groupH = Math.max(rectH, square);
      groupLeft = (W - groupW) / 2;
      groupTop = (H - groupH) / 2;
      boardLeft = groupLeft;
      boardTop = groupTop + (groupH - rectH) / 2;
      sqLeft = groupLeft + rectW + GAP;
      sqTop = groupTop + (groupH - square) / 2;
    } else {
      rectW = rectWBottom;
      rectH = rectW / AR;
      groupW = Math.max(rectW, square);
      groupH = rectH + GAP + square;
      groupLeft = (W - groupW) / 2;
      groupTop = (H - groupH) / 2;
      boardLeft = groupLeft + (groupW - rectW) / 2;
      boardTop = groupTop;
      sqLeft = groupLeft + (groupW - square) / 2;
      sqTop = groupTop + rectH + GAP;
    }

    const cell = rectW / VIEW_COLS;
    session.cellPx = cell;

    const f = session.fieldEl;
    f.style.left = boardLeft + 'px';
    f.style.top = boardTop + 'px';
    f.style.width = rectW + 'px';
    f.style.height = rectH + 'px';

    // Center the arrow pad within its square slot.
    const d = session.dpadEl;
    d.style.left = (sqLeft + (square - d.offsetWidth) / 2) + 'px';
    d.style.top = (sqTop + (square - d.offsetHeight) / 2) + 'px';

    session.worldEl.style.width = (COLS * cell) + 'px';
    session.worldEl.style.height = (ROWS * cell) + 'px';
    session.gridEl.style.gridTemplateColumns = 'repeat(' + COLS + ', ' + cell + 'px)';
    session.gridEl.style.gridTemplateRows = 'repeat(' + ROWS + ', ' + cell + 'px)';
    session.gridEl.style.fontSize = (cell * 0.52) + 'px';
    session.girlEl.style.width = cell + 'px';
    session.girlEl.style.height = cell + 'px';
    positionGirl(session);
    updateCamera(session, false);
  }

  function positionGirl(session) {
    const cell = session.cellPx;
    session.girlEl.style.transform = 'translate(' + (session.girl.c * cell) + 'px,' + (session.girl.r * cell) + 'px)';
    session.girlEl.dataset.dir = session.facing;
  }

  // Camera follows the girl, scrolling only when she nears a visible edge.
  function updateCamera(session, animate) {
    const cell = session.cellPx;
    const maxScroll = Math.max(0, COLS - VIEW_COLS);
    let s = session.scrollCells;
    if (session.girl.c < s + CAM_MARGIN) s = session.girl.c - CAM_MARGIN;
    else if (session.girl.c > s + VIEW_COLS - CAM_MARGIN) s = session.girl.c - (VIEW_COLS - CAM_MARGIN);
    s = Math.min(maxScroll, Math.max(0, s));
    session.scrollCells = s;
    session.worldEl.style.transition = animate ? 'transform .18s ease-out' : 'none';
    session.worldEl.style.transform = 'translateX(' + (-s * cell) + 'px)';
  }

  function move(session, dc, dr) {
    if (session.busy) return;
    session.facing = dc < 0 ? 'left' : dc > 0 ? 'right' : dr < 0 ? 'up' : 'down';
    session.girlEl.dataset.dir = session.facing;

    const nc = Math.min(COLS - 1, Math.max(0, session.girl.c + dc));
    const nr = Math.min(ROWS - 1, Math.max(0, session.girl.r + dr));
    const targetKey = nr + '_' + nc;
    const target = session.cells[targetKey];
    // Rocks block the way.
    if (target && target.type === 'rock') { showToast(session, 'A rock! 🪨'); return; }
    if (nc === session.girl.c && nr === session.girl.r) return;

    session.girl.c = nc; session.girl.r = nr;
    positionGirl(session);
    updateCamera(session, true);

    const cellEl = session.cellEls[targetKey];
    if (target && target.type === 'animal' && !target.solved) {
      session.busy = true;
      setTimeout(() => {
        openProblem(session, target.animal, () => {
          target.solved = true;
          session.busy = false;
          cellEl.innerHTML = '';
          cellEl.appendChild(el('div', 'cell-saved', target.animal.emoji));
          onAnimalSaved(session, target.animal);
        }, () => { session.busy = false; });
      }, 180);
    } else if (target && target.type === 'bush' && !target.cleared) {
      target.cleared = true;
      cellEl.innerHTML = '';
      showToast(session, pick(['Just leaves 🍃', 'Rustle rustle… 🍂', 'Nothing here!']));
    }
  }

  function showToast(session, msg) {
    const t = session.toastEl;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(session._toastT);
    session._toastT = setTimeout(() => t.classList.remove('show'), 1100);
  }

  function updateTray(session) {
    session.trayTitle.textContent = 'Rescued ' + session.saved + ' / ' + ANIMALS_PER_LEVEL + ' animals 🐾';
  }

  function onAnimalSaved(session, animal) {
    session.saved++;
    state.animals[animal.emoji] = (state.animals[animal.emoji] || 0) + 1;
    state.totalSaved++;
    saveState();
    const slot = session.slotEls[session.saved - 1];
    if (slot) { slot.textContent = animal.emoji; slot.style.opacity = '1'; slot.classList.add('filled'); }
    updateTray(session);
    burstConfetti([animal.emoji, '✨', '⭐']);
    if (session.saved >= ANIMALS_PER_LEVEL) {
      setTimeout(() => finishLevel(session), 650);
    }
  }

  // 4th-grade fast-fact strategies (from the classroom sheet), shown on a wrong
  // answer. n is the level's number, k is the 1–10 factor from the problem.
  function factFor(n, k) {
    const ans = n * k;
    const t = (title, body) => ({ title, body });
    switch (n) {
      case 1: return t('The 1s — identity!', 'Anything times 1 is itself. So <b>1 × ' + k + ' = ' + k + '</b>.');
      case 2: return t('The 2s — doubles!', 'Times 2 is just double it: <b>2 × ' + k + ' = ' + k + ' + ' + k + ' = ' + ans + '</b>.');
      case 3: return t('The 3s — double, add one more!', '<b>3 × ' + k + '</b>: double ' + k + ' (' + (2 * k) + '), then add one more ' + k + ' → <b>' + ans + '</b>.');
      case 4: return t('The 4s — double the double!', '<b>4 × ' + k + '</b>: double ' + k + ' is ' + (2 * k) + ', then double again → <b>' + ans + '</b>.');
      case 5: return t('The 5s — skip count by 5!', 'The answers end in 0 or 5. <b>5 × ' + k + ' = ' + ans + '</b>.');
      case 6: return t('The 6s — five, plus one more group!', '<b>6 × ' + k + '</b>: 5 × ' + k + ' = ' + (5 * k) + ', then add one more ' + k + ' → <b>' + ans + '</b>.');
      case 7: return t('The 7s — five and two, then add!', '<b>7 × ' + k + '</b>: 5 × ' + k + ' = ' + (5 * k) + ', and 2 × ' + k + ' = ' + (2 * k) + ', add them → <b>' + ans + '</b>.');
      case 8: return t('The 8s — almost there!', 'You already know most 8s from the other tables. <b>8 × ' + k + ' = ' + ans + '</b>. (Keep practicing 8 × 8 = 64!)');
      case 9: return t('The 9s — ten, take one away!', '<b>9 × ' + k + '</b>: 10 × ' + k + ' = ' + (10 * k) + ', then take away one ' + k + ' → <b>' + ans + '</b>.');
      case 10: return t('The 10s — add a zero!', 'Just put a 0 after it: <b>10 × ' + k + ' = ' + ans + '</b>.');
      case 11: return k < 10
        ? t('The 11s — same digit twice!', 'Write the digit twice: <b>11 × ' + k + ' = ' + ('' + k + k) + '</b>.')
        : t('The 11s!', '<b>11 × 10 = 110</b>. (And memorize 11 × 11 = 121 and 11 × 12 = 132.)');
      case 12: return t('The 12s — ten and two, then add!', '<b>12 × ' + k + '</b>: 10 × ' + k + ' = ' + (10 * k) + ', and 2 × ' + k + ' = ' + (2 * k) + ', add → <b>' + ans + '</b>.');
      default: return t('Keep going!', '<b>' + n + ' × ' + k + ' = ' + ans + '</b>.');
    }
  }

  function showFact(n, k) {
    document.querySelectorAll('.fact-overlay').forEach(o => o.remove());
    const f = factFor(n, k);
    const overlay = el('div', 'overlay fact-overlay');
    const modal = el('div', 'modal fact-card');
    modal.appendChild(el('div', 'fact-emoji', '💡'));
    modal.appendChild(el('div', 'fact-title', f.title));
    modal.appendChild(el('div', 'fact-body', f.body));
    const ok = el('button', 'btn green', 'Got it! 👍');
    ok.addEventListener('click', () => overlay.remove());
    modal.appendChild(ok);
    overlay.appendChild(modal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  // ---- Math problem modal ----
  function openProblem(session, animal, onSolved, onClose) {
    const lvl = session.lvl;
    // One side is always this level's number; the other is 1–10 (the N× table).
    const other = 1 + rand(10);
    const a = rand(2) ? lvl : other;
    const b = a === lvl ? other : lvl;
    const answer = lvl * other;

    const overlay = el('div', 'overlay');
    const modal = el('div', 'modal');
    modal.appendChild(el('div', 'animal-in-need', animal.emoji));
    modal.appendChild(el('div', 'say', 'Help me! Solve it to set me free!'));
    modal.appendChild(el('div', 'problem', a + ' × ' + b + ' = ?'));

    const opts = el('div', 'options');
    const choices = makeOptions(answer, lvl);
    const feedback = el('div', 'feedback');

    choices.forEach(val => {
      const btn = el('button', 'opt', String(val));
      btn.addEventListener('click', () => {
        if (val === answer) {
          btn.classList.add('right');
          overlay.querySelectorAll('.opt').forEach(o => o.classList.add('disabled'));
          feedback.className = 'feedback good';
          feedback.textContent = pick(['Yay! You did it! 🎉', 'Amazing! 🌈', 'Rescued! 💛', 'Woohoo! 🎊']);
          Music.chime('good');
          setTimeout(() => {
            overlay.remove();
            onSolved();
          }, 700);
        } else {
          btn.classList.add('wrong');
          btn.classList.add('disabled');
          feedback.className = 'feedback try';
          feedback.textContent = pick(['Try again! You can do it! 💪', 'Almost — keep going!', 'Nearly there!']);
          Music.buzz();
          showFact(lvl, other);
        }
      });
      opts.appendChild(btn);
    });

    modal.appendChild(opts);
    modal.appendChild(feedback);

    const closeRow = el('div', 'small-actions');
    const skip = el('button', 'link-btn', 'Walk away');
    skip.addEventListener('click', () => { overlay.remove(); if (onClose) onClose(); });
    closeRow.appendChild(skip);
    modal.appendChild(closeRow);

    overlay.appendChild(modal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { overlay.remove(); if (onClose) onClose(); } });
    document.body.appendChild(overlay);
  }

  function makeOptions(answer, lvl) {
    const set = new Set([answer]);
    let guard = 0;
    while (set.size < 4 && guard++ < 60) {
      const offsets = [1, -1, 2, -2, lvl, -lvl, 3, -3];
      let cand = answer + offsets[rand(offsets.length)] * (1 + rand(2));
      if (cand > 0 && cand !== answer) set.add(cand);
    }
    // ensure 4 options even for tiny answers
    let n = answer + 1;
    while (set.size < 4) { if (n > 0 && !set.has(n)) set.add(n); n++; }
    return shuffle([...set]);
  }

  const pick = (arr) => arr[rand(arr.length)];

  // ---- Level complete ----
  function finishLevel(session) {
    const lvl = session.lvl;
    if (!state.levels[lvl]) state.levels[lvl] = { beats: [] };
    state.levels[lvl].beats.push(todayStr());
    saveState();

    burstConfetti(['🎉', '🌈', '⭐', '✨', '🐾', '🎊'], 40);
    Music.chime('win');

    const overlay = el('div', 'overlay');
    const modal = el('div', 'modal win-card');
    modal.appendChild(el('div', null, '<div style="font-size:3.4rem">🎉</div>'));
    modal.appendChild(el('h2', null, 'Level ' + lvl + ' Complete!'));
    modal.appendChild(el('p', 'say', 'You saved all 10 animals! You are a hero! 💛'));
    const saved = ANIMALS.slice(0, Math.min(lvl, ANIMALS.length)).map(a => a.emoji).join(' ');
    modal.appendChild(el('div', 'win-animals', saved));

    const times = state.levels[lvl].beats.length;
    modal.appendChild(el('p', 'say', 'You have beaten this level ' + times + (times === 1 ? ' time.' : ' times.')));

    const row = el('div', 'options');
    const again = el('button', 'opt', '🔁 Play again');
    again.style.fontSize = '1.1rem';
    again.addEventListener('click', () => { overlay.remove(); startLevel(lvl); });
    const home = el('button', 'opt', '🏠 Home');
    home.style.fontSize = '1.1rem';
    home.style.background = 'var(--pink)';
    home.addEventListener('click', () => { overlay.remove(); renderHome(); });
    row.appendChild(again);
    row.appendChild(home);
    modal.appendChild(row);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  // ---- Confetti ----
  function burstConfetti(emojis, count) {
    count = count || 16;
    for (let i = 0; i < count; i++) {
      const c = el('div', 'confetti', pick(emojis));
      c.style.left = rand(100) + 'vw';
      c.style.animationDuration = (1.4 + Math.random() * 1.6) + 's';
      c.style.animationDelay = (Math.random() * 0.3) + 's';
      c.style.fontSize = (1.1 + Math.random() * 1.4) + 'rem';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 3200);
    }
  }

  // ---- Service worker (PWA) ----
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  // Apply saved mute preference to audio engine.
  Music.setEnabled(!state.muted);

  renderHome();
})();
