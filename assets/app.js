(function(){
  const D = window.DATA;
  const BUILD_VERSION = document.querySelector('meta[name="site-build"]')?.content || '';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const fmtDur = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return h ? h + ':' + p(m) + ':' + p(sec) : m + ':' + p(sec);
  };
  const fmtDate = (iso) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00Z'));
    } catch (e) { return iso; }
  };
  const fmtViews = (n) => {
    if (n >= 1000) return (Math.round(n / 100) / 10).toLocaleString('en-US') + ' ألف مشاهدة';
    return n.toLocaleString('en-US') + ' مشاهدة';
  };
  const thumb = (v) => v.kind === 'short'
    ? 'https://i.ytimg.com/vi/' + v.id + '/oar2.jpg'
    : 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg';
  const fb = (v) => v.kind === 'short'
    ? 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg'
    : 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
  const catName = (c) => (D.cats && D.cats[c]) || c;
  const byId = (id) => D.videos.find((v) => v.id === id);
  const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const escapeHTML = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const isNew = (v) => {
    if (!v.date) return false;
    const d = new Date(v.date + 'T12:00:00Z').getTime();
    return (Date.now() - d) < 7 * 864e5;
  };
  const playIcon = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  const clockIcon = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  const courses = () => D.videos.filter((v) => v.kind === 'course');
  const general = () => D.videos.filter((v) => v.kind === 'general');
  const shorts = () => D.videos.filter((v) => v.kind === 'short');
  const latest = () => D.videos.slice(0, 6);

  function cardHTML(v) {
    return `<a class="card" href="watch.html?v=${v.id}&b=${BUILD_VERSION}" data-search="${escapeAttr((v.title + ' ' + catName(v.cat)).toLowerCase())}">
      <div class="thumb">
        <img src="${thumb(v)}" onerror="this.src='${fb(v)}'" alt="${escapeAttr(v.title)}" loading="lazy">
        <span class="dur">${fmtDur(v.len)}</span>${isNew(v) ? '<span class="badge-new">جديد</span>' : ''}
        <span class="play">${playIcon}</span>
      </div>
      <div class="card-b">
        <h3>${escapeHTML(v.title)}</h3>
        <div class="meta">
          <span class="chip">${catName(v.cat)}</span>
          <span class="date">${fmtDate(v.date)}</span>
          <span class="dot"></span>
          <span>${fmtViews(v.views)}</span>
        </div>
      </div>
    </a>`;
  }

  function shortHTML(v) {
    return `<a class="short-card" href="watch.html?v=${v.id}&b=${BUILD_VERSION}" data-search="${escapeAttr((v.title + ' ' + catName(v.cat)).toLowerCase())}">
      <img src="${thumb(v)}" onerror="this.src='${fb(v)}'" alt="${escapeAttr(v.title)}" loading="lazy">
      <span class="splay">${playIcon}</span>
      <h4>${escapeHTML(v.title)}</h4>
    </a>`;
  }

  const topicSlug = document.body.getAttribute('data-topic');
  const topicVideos = () => {
    if (!topicSlug) return [];
    if (topicSlug === 'ai') return [byId('dJCcGjy3_V8')];
    return D.videos.filter((v) => v.kind === 'course' && v.cat === topicSlug)
      .sort((a, b) => (a.seq || 1) - (b.seq || 1));
  };

  const mounts = {
    'latest-rail': () => latest().map(cardHTML).join(''),
    'home-courses': () => courses().slice(0, 4).map(cardHTML).join(''),
    'home-general': () => general().map(cardHTML).join(''),
    'courses-grid': () => courses().map(cardHTML).join(''),
    'general-grid': () => general().map(cardHTML).join(''),
    'shorts-rail': () => shorts().slice(0, 10).map(shortHTML).join(''),
    'shorts-grid': () => shorts().map(shortHTML).join(''),
    'topic-videos': () => topicVideos().map(cardHTML).join('')
  };
  Object.keys(mounts).forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = mounts[id]();
  });

  /* ---------- stats ---------- */
  const stats = { courses: courses().length, shorts: shorts().length, hours: Math.round(courses().reduce((a, v) => a + v.len, 0) / 3600) };
  $$('[data-stat]').forEach((el) => {
    const k = el.getAttribute('data-stat');
    el.textContent = stats[k] !== undefined ? stats[k] : '';
  });

  /* ---------- filters ---------- */
  const filters = $('#filters');
  if (filters) {
    const kind = filters.getAttribute('data-kind');
    const list = kind === 'short' ? shorts() : (kind === 'general' ? general() : courses());
    const cats = [];
    list.forEach((v) => { if (cats.indexOf(v.cat) < 0) cats.push(v.cat); });
    filters.innerHTML = '<button class="on" data-cat="all">الكل</button>' +
      cats.map((c) => `<button data-cat="${c}">${catName(c)}</button>`).join('');
    filters.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('button', filters).forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      applyFilter(b.getAttribute('data-cat'));
    });
  }

  let activeCat = 'all';
  const qInputs = $$('.q-input');
  const qVal = () => { for (const el of qInputs) { if (el.value.trim()) return el.value.trim().toLowerCase(); } return ''; };

  function applyFilter(cat) {
    activeCat = cat || activeCat;
    const q = qVal();
    let shown = 0;
    $$('[data-search]').forEach((el) => {
      const chip = el.querySelector('.chip');
      const okCat = activeCat === 'all' || (chip && chip.textContent === catName(activeCat));
      const okQ = !q || el.getAttribute('data-search').indexOf(q) >= 0;
      const show = okCat && okQ;
      el.style.display = show ? '' : 'none';
      if (show) shown++;
    });
    const empty = $('#empty');
    if (empty) empty.style.display = shown ? 'none' : 'block';
  }

  /* ---------- search ---------- */
  const params = new URLSearchParams(location.search);
  const initial = params.get('q');
  if (initial) qInputs.forEach((el) => { el.value = initial; });
  qInputs.forEach((el) => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && el.getAttribute('data-redirect')) {
        location.href = 'courses.html' + (el.value.trim() ? '?q=' + encodeURIComponent(el.value.trim()) : '');
      }
    });
    el.addEventListener('input', () => {
      qInputs.forEach((o) => { if (o !== el) o.value = el.value; });
      if (el.getAttribute('data-redirect')) return;
      applyFilter('all');
    });
  });
  if (initial) applyFilter('all');

  /* ---------- watch page ---------- */
  const watchRoot = $('#watch-root');
  if (watchRoot) {
    const id = new URLSearchParams(location.search).get('v');
    const v = byId(id) || courses()[0];
    document.title = v.title + ' — محمد AI';
    const related = D.videos.filter((x) => x.id !== v.id && x.kind === v.kind).slice(0, 6);
    watchRoot.innerHTML = `
      <div class="watch-grid">
        <div>
          <div class="player${v.kind === 'short' ? ' player-v' : ''}" id="player">
            <img src="${thumb(v)}" onerror="this.src='${fb(v)}'" alt="${escapeAttr(v.title)}">
            <button class="bigplay" id="playbtn" aria-label="تشغيل">${playIcon}</button>
          </div>
          <h1>${escapeHTML(v.title)}</h1>
          <div class="watch-meta">
            <span class="wm">${clockIcon}${fmtDur(v.len)}</span>
            <span class="wm">${fmtDate(v.date)}</span>
            <span class="wm">${fmtViews(v.views)}</span>
            <span class="chip">${catName(v.cat)}</span>
          </div>
          <div class="actions">
            <a class="btn btn-p" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">شاهد على يوتيوب</a>
            <a class="btn btn-g" href="https://www.youtube.com/@Mohamed_AI_EG" target="_blank" rel="noopener">القناة</a>
          </div>
          <div class="desc clamped" id="desc">
            <h4>عن الفيديو</h4>
            <p>${(v.desc || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>
            <button id="more">اقرأ المزيد</button>
          </div>
        </div>
        <div>
          <div class="sec-hd"><h2>${v.kind === 'short' ? 'شورتس تانية' : 'فيديوهات تانية'}</h2></div>
          <div class="grid" style="grid-template-columns:1fr">${related.map(v.kind === 'short' ? shortHTML : cardHTML).join('')}</div>
        </div>
      </div>`;
    const play = $('#playbtn');
    if (play) play.addEventListener('click', () => {
      const p = $('#player');
      p.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0" title="${escapeAttr(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    });
    const more = $('#more');
    if (more) more.addEventListener('click', () => {
      const d = $('#desc');
      d.classList.toggle('clamped');
      more.textContent = d.classList.contains('clamped') ? 'اقرأ المزيد' : 'أقل';
    });
  }

  /* ---------- active nav ---------- */
  const path = location.pathname.split('/').pop() || 'index.html';
  $$('[data-page]').forEach((a) => { if (a.getAttribute('data-page') === path) a.classList.add('on'); });
})();

/* ---------- plan wizard ---------- */
(function () {
  const root = document.getElementById('wiz-body');
  if (!root) return;
  const D = window.DATA;
  const BUILD_VERSION = document.querySelector('meta[name="site-build"]')?.content || '';
  const escapeHTML = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const by = (id) => D.videos.find((v) => v.id === id);
  const LEVELS = [
    { id: 'zero', name: 'مبتدئ خالص', desc: 'أول مرة أتعلم برمجة' },
    { id: 'some', name: 'عارف أساسيات', desc: 'فاهم متغيرات وشروط ولوب' },
    { id: 'mid', name: 'متوسط', desc: 'عملت مشاريع صغيرة وعايز أتعمق' }
  ];
  const GOALS = [
    { id: 'basics', name: 'أساسيات برمجة', letter: '◎' },
    { id: 'python', name: 'بايثون', letter: 'Py' },
    { id: 'c', name: 'C', letter: 'C' },
    { id: 'cpp', name: 'C++', letter: 'C++' },
    { id: 'java', name: 'جافا', letter: 'Java' },
    { id: 'web', name: 'تطوير الويب', letter: 'Web' },
    { id: 'js', name: 'JavaScript', letter: 'JS' },
    { id: 'sql', name: 'SQL', letter: 'SQL' },
    { id: 'ai', name: 'ذكاء اصطناعي', letter: 'AI' },
    { id: 'projects', name: 'مشاريع عملية', letter: '⚙' }
  ];
  const PLANS = {
    basics: {
      zero: ['to_0bImdYeo', 'd3HD2PfajCM', 'aZQHtq-0crA', 'hctyAvkB2xo'],
      some: ['aZQHtq-0crA', 'yrBKKvA0Dgk', 'hctyAvkB2xo'],
      mid: ['yrBKKvA0Dgk', '2zP-czIlSrY', 'hctyAvkB2xo']
    },
    python: {
      zero: ['d3HD2PfajCM', 'aZQHtq-0crA', 'yrBKKvA0Dgk'],
      some: ['aZQHtq-0crA', 'yrBKKvA0Dgk'],
      mid: ['yrBKKvA0Dgk']
    },
    c: {
      zero: ['to_0bImdYeo', '2zP-czIlSrY'],
      some: ['2zP-czIlSrY'],
      mid: ['2zP-czIlSrY', 'De82PWMcNDg']
    },
    cpp: {
      zero: ['to_0bImdYeo', '2zP-czIlSrY', 'De82PWMcNDg', 'vr3rr5J0kzo'],
      some: ['2zP-czIlSrY', 'De82PWMcNDg', 'vr3rr5J0kzo'],
      mid: ['De82PWMcNDg', 'vr3rr5J0kzo']
    },
    java: {
      zero: ['to_0bImdYeo', 'd3HD2PfajCM', 'Q5cLMgJSK7s'],
      some: ['aZQHtq-0crA', 'Q5cLMgJSK7s'],
      mid: ['Q5cLMgJSK7s']
    },
    web: {
      zero: ['bzccSFUhRpM', 'oWuOSC43dxk'],
      some: ['bzccSFUhRpM', 'oWuOSC43dxk', 'rBYA5F9nCsI'],
      mid: ['oWuOSC43dxk', 'rBYA5F9nCsI']
    },
    js: {
      zero: ['d3HD2PfajCM', 'oWuOSC43dxk'],
      some: ['oWuOSC43dxk'],
      mid: ['oWuOSC43dxk', 'bzccSFUhRpM']
    },
    sql: {
      zero: ['rBYA5F9nCsI'],
      some: ['rBYA5F9nCsI'],
      mid: ['rBYA5F9nCsI', 'bzccSFUhRpM']
    },
    ai: {
      zero: ['d3HD2PfajCM', 'dJCcGjy3_V8'],
      some: ['bzccSFUhRpM', 'dJCcGjy3_V8'],
      mid: ['dJCcGjy3_V8']
    },
    projects: {
      zero: ['d3HD2PfajCM', 'yrBKKvA0Dgk'],
      some: ['yrBKKvA0Dgk', 'vr3rr5J0kzo', 'bzccSFUhRpM'],
      mid: ['yrBKKvA0Dgk', 'vr3rr5J0kzo']
    }
  };

  const goalIds = new Set(GOALS.map((g) => g.id));
  Object.entries(D.cats || {}).forEach(([id, name]) => {
    if (goalIds.has(id) || !D.videos.some((v) => v.kind === 'course' && v.cat === id)) return;
    const letter = id === 'rust' ? 'Rs' : (name.length <= 3 ? name : name.slice(0, 2));
    GOALS.push({ id, name, letter });
    const ids = D.videos.filter((v) => v.kind === 'course' && v.cat === id)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .map((v) => v.id);
    PLANS[id] = { zero: ids, some: ids, mid: ids };
    goalIds.add(id);
  });

  const fmt = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    const hs = h === 1 ? 'ساعة' : (h === 2 ? 'ساعتين' : (h <= 10 ? h + ' ساعات' : h + ' ساعة'));
    if (h && m) return hs + ' و' + m + ' دقيقة';
    if (h) return hs;
    return m + ' دقيقة';
  };
  const dur = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return h ? h + ':' + p(m) + ':' + p(sec) : m + ':' + p(sec);
  };

  const params = new URLSearchParams(location.search);
  let goal = params.get('goal');
  let level = params.get('level');
  if (!PLANS[goal]) goal = null;
  if (level !== 'zero' && level !== 'some' && level !== 'mid') level = null;

  function steps(active) {
    const s = [['1', 'المستوى'], ['2', 'الهدف'], ['3', 'الخطة']];
    return '<div class="wiz-steps">' + s.map((x, i) =>
      `<span class="ws${active === i + 1 ? ' on' : ''}${active > i + 1 ? ' done' : ''}"><i>${x[0]}</i>${x[1]}</span>`).join('') + '</div>';
  }

  function render() {
    if (!level) {
      root.innerHTML = steps(1) + `
        <h2 class="wiz-q">إنت فين دلوقتي في البرمجة؟</h2>
        <div class="wiz-list">` + LEVELS.map((l) => `
          <a class="wiz-opt" href="?level=${l.id}${goal ? '&goal=' + goal : ''}&b=${encodeURIComponent(BUILD_VERSION)}">
            <span class="wo-body"><b>${l.name}</b><i>${l.desc}</i></span>
            <span class="wo-arrow">›</span>
          </a>`).join('') + '</div>';
      return;
    }
    if (!goal) {
      root.innerHTML = steps(2) + `
        <h2 class="wiz-q">عايز توصل لإيه؟</h2>
        <div class="wiz-grid">` + GOALS.map((g) => `
          <a class="wiz-goal" href="?level=${level}&goal=${g.id}&b=${encodeURIComponent(BUILD_VERSION)}">
            <span class="tletter">${g.letter}</span><b>${g.name}</b>
          </a>`).join('') + '</div>';
      return;
    }
    const ids = PLANS[goal][level];
    const vids = ids.map(by);
    const total = vids.reduce((a, v) => a + v.len, 0);
    const gname = GOALS.find((g) => g.id === goal).name;
    const lname = LEVELS.find((l) => l.id === level).name;
    root.innerHTML = steps(3) + `
      <div class="plan-head">
        <span class="chip">${gname}</span>
        <span class="chip chip-g">${lname}</span>
      </div>
      <h2 class="wiz-q">خطتك جاهزة</h2>
      <p class="plan-sub">${vids.length === 1 ? 'فيديو واحد' : (vids.length === 2 ? 'فيديوهين' : (vids.length <= 10 ? vids.length + ' فيديوهات' : vids.length + ' فيديو'))} · حوالي ${fmt(total)} · ابدأ بالفيديو الأول وبعده اللي بعده</p>
      <div class="plan-list">` + vids.map((v, i) => `
        <a class="plan-step" href="watch.html?v=${v.id}&b=${encodeURIComponent(BUILD_VERSION)}">
          <span class="ps-num">${i + 1}</span>
          <img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy">
          <span class="ps-body">
            <b>${escapeHTML(v.title)}</b>
            <i>${dur(v.len)}${i === 0 ? ' · ابدأ من هنا' : ''}</i>
          </span>
        </a>`).join('') + `
      </div>
      <div class="plan-actions">
        <a class="btn btn-p" href="watch.html?v=${ids[0]}&b=${encodeURIComponent(BUILD_VERSION)}">شغّل أول فيديو</a>
        <a class="btn btn-g" href="plan.html?b=${encodeURIComponent(BUILD_VERSION)}">غيّر الاختيار</a>
      </div>`;
  }
  render();
})();
