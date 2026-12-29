const EMAIL = 'hello@clouducate.tech';
const WHATSAPP = '919321369000';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.body.dataset.root || '';
const FORM_ENDPOINT = document.body.dataset.form;
const GA_ID = document.body.dataset.ga;
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bySlug = Object.fromEntries((window.COURSES || []).map(c => [c.s, c]));
const courseURL = c => c.u;

/* opened straight from a folder (file://): the short web addresses need their .html file names */
if (location.protocol === 'file:') document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/"]');
  if (!a) return;
  e.preventDefault();
  const [, page, tail] = a.getAttribute('href').match(/^\/([^?#]*)(.*)$/);
  location.href = root + (!page || page.endsWith('/') ? `${page}index.html` : `${page}.html`) + tail;
});

/* menu */
const menu = $('.menu'), nav = $('#nav'), megaBtn = $('#megabtn'), mega = $('#mega');
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
const setMega = open => { mega.hidden = !open; megaBtn.setAttribute('aria-expanded', open); };
megaBtn.addEventListener('click', () => setMega(mega.hidden));
document.addEventListener('click', e => { if (!e.target.closest('#mega,#megabtn')) setMega(false); });

/* search palette */
const pal = $('#palette'), palIn = $('input', pal), palList = $('ul', pal);
let cursor = 0;
function renderPalette() {
  const words = palIn.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!window.COURSES) return;
  const hits = window.COURSES
    .map(c => ({ c, score: words.every(w => c.x.includes(w)) ? words.reduce((n, w) => n + (c.t.toLowerCase().includes(w) ? 2 : 1), 0) : -1 }))
    .filter(h => h.score >= 0).sort((a, b) => b.score - a.score).slice(0, 8);
  cursor = 0;
  palList.replaceChildren(...hits.map(({ c }, i) =>
    make('li', {}, make('a', { href: courseURL(c), className: i ? '' : 'on' }, make('span', { textContent: c.t }), make('small', { textContent: c.h })))));
  $('p', pal).textContent = hits.length ? 'Use the arrow keys, then press Enter. Press Esc to close.' : 'Nothing matches yet. Try another tool or topic, or ask us for a custom outline.';
}
let loading;
const loadCourses = () => {
  if (window.COURSES || loading) return;
  loading = make('script', { src: `${root}assets/courses.js`, onload: renderPalette, onerror: () => { loading.remove(); loading = null; } });
  document.head.append(loading);
};
const openPalette = () => { if (!pal.open) { pal.showModal(); palIn.value = ''; loadCourses(); renderPalette(); palIn.focus(); } };
$$('[data-search]').forEach(b => b.addEventListener('click', openPalette));
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  if (e.key === 'Escape') setMega(false);
});
palIn.addEventListener('input', renderPalette);
palIn.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); pal.close(); return; }
  const links = $$('a', palList);
  if (e.key === 'Enter' && links[cursor]) { e.preventDefault(); links[cursor].click(); }
  const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!d || !links.length) return;
  e.preventDefault();
  links[cursor].classList.remove('on');
  cursor = (cursor + d + links.length) % links.length;
  links[cursor].classList.add('on');
  links[cursor].scrollIntoView({ block: 'nearest' });
});
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* tabs */
$$('[role=tablist]').forEach(list => {
  const tabs = $$('[role=tab]', list);
  const pick = t => tabs.forEach(o => {
    const on = o === t;
    o.setAttribute('aria-selected', on);
    o.tabIndex = on ? 0 : -1;
    document.getElementById(o.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); }
    });
  });
});

/* live lab */
$$('.run').forEach(btn => btn.addEventListener('click', () => {
  const out = btn.closest('[role=tabpanel]').querySelector('output');
  const lines = out.dataset.out.split('\n');
  clearInterval(out.timer);
  if (calm) { out.textContent = lines.join('\n'); return; }
  out.textContent = '';
  let i = 0;
  out.timer = setInterval(() => { out.textContent += lines[i++] + '\n'; if (i >= lines.length) clearInterval(out.timer); }, 420);
}));

/* counters (the final value is already in the HTML) */
if (!calm) {
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const el = e.target, end = +el.dataset.n, dp = +el.dataset.dp || 0, start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 1100), v = end * (1 - (1 - p) ** 3);
      el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + '+';
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('[data-n]').forEach(el => seen.observe(el));
}

/* course finder */
const finder = $('#finder');
if (finder) {
  const steps = [
    ['Who is learning?', [['Just me', 'me'], ['My team', 'team'], ['My college', 'college']]],
    ['What do you want to get better at?', [['Generative AI and agents', 'genai'], ['AI tools such as Claude and Copilot', 'tools'], ['Cloud on AWS or Azure', 'cloud'], ['Data engineering', 'data'], ['Dashboards and analytics', 'bi'], ['Machine learning', 'ml'], ['Leading AI adoption', 'business']]],
    ['Do you write code?', [['Yes, regularly', 'code'], ['Not really', 'nocode']]],
  ];
  const picks = {
    genai: { code: ['gen-ai-rag-agentic-ai', 'agentic-ai-mcp', 'generative-ai-python'], nocode: ['generative-agentic-ai', 'agentic-ai-no-code', 'prompt-engineering'] },
    tools: { code: ['claude-code', 'github-copilot', 'claude-agentic-development'], nocode: ['claude-cowork-ai-agents', 'microsoft-365-copilot-agents', 'claude-ai-enablement'] },
    cloud: { code: ['aws-cloud-engineering', 'aws-bedrock', 'azure-cloud-engineering'], nocode: ['aws-azure-foundations', 'aws-technical-essentials-warehousing', 'azure-cloud-engineering'] },
    data: { code: ['azure-databricks', 'snowflake-snowpark', 'python-pyspark-databricks'], nocode: ['snowflake-sql', 'databricks-sql-analysts', 'snowflake'] },
    bi: { code: ['data-science-pandas-power-bi', 'power-bi-advanced', 'qlik-sense'], nocode: ['power-bi', 'tableau', 'amazon-quicksight'] },
    ml: { code: ['python-machine-learning', 'machine-learning-mlops-aws', 'databricks-machine-learning'], nocode: ['data-literacy', 'data-analytics', 'ai-mindset-workshop'] },
    business: { code: ['ai-for-sdlc', 'ai-transformation-leader-ab731', 'ai-for-leaders'], nocode: ['ai-for-leaders', 'ai-mindset-workshop', 'ai-transformation-leader-ab731'] },
  };
  const answers = [];
  const bar = $('.meter i', finder), box = $('.stage', finder);
  const show = (focus) => {
    const n = answers.length;
    bar.style.width = `${n / steps.length * 100}%`;
    if (n < steps.length) {
      const [q, opts] = steps[n];
      box.replaceChildren(make('h3', { textContent: q }), make('div', { className: 'options' },
        ...opts.map(([label, value]) => make('button', { type: 'button', textContent: label, onclick: e => { e.stopPropagation(); answers.push(value); show(true); } }))));
    } else {
      const [who, area, code] = answers;
      const next = { me: ['Ask about a batch', '/contact'], team: ['Request a proposal', '/corporate-training#proposal'], college: ['See TechLaunch', '/techlaunch'] }[who];
      box.replaceChildren(make('h3', { textContent: 'Courses that fit you' }),
        make('ul', { className: 'picks' }, ...picks[area][code].map(s => bySlug[s]).filter(Boolean).map(c => make('li', {}, make('a', { href: courseURL(c) }, c.t, make('small', { textContent: c.h }))))),
        make('a', { className: 'btn sm', href: next[1], textContent: next[0] }), ' ',
        make('button', { type: 'button', className: 'link', textContent: 'Start again', onclick: () => { answers.length = 0; show(true); } }));
    }
    if (focus) $('button,a', box).focus({ preventScroll: true });
  };
  show();
}

/* quiz */
const quiz = $('#quiz');
if (quiz) {
  const qs = JSON.parse(quiz.dataset.q);
  const bar = $('.meter i', quiz), box = $('.stage', quiz);
  let n = 0, score = 0;
  const show = () => {
    bar.style.width = `${n / qs.length * 100}%`;
    if (n === qs.length) {
      box.replaceChildren(make('h3', { textContent: `You scored ${score} of ${qs.length}` }),
        make('p', { textContent: score === qs.length ? 'Full marks. Ready for something more advanced?' : 'Every miss is a topic worth learning. We can help with that.' }),
        make('p', {}, make('button', { type: 'button', className: 'link', textContent: 'Play again', onclick: () => { n = score = 0; show(); } })));
      return;
    }
    const [q, opts, right, why] = qs[n];
    const said = make('p', { className: 'said', role: 'status' });
    const buttons = opts.map((o, i) => make('button', {
      type: 'button', textContent: o, onclick: () => {
        buttons.forEach(b => b.disabled = true);
        buttons[right].classList.add('right');
        if (i === right) score++; else buttons[i].classList.add('wrong');
        said.textContent = `${i === right ? 'Correct.' : 'Not quite.'} ${why} `;
        const nextBtn = make('button', { type: 'button', className: 'link', textContent: n === qs.length - 1 ? 'See my score' : 'Next question', onclick: () => { n++; show(); } });
        said.append(nextBtn);
        nextBtn.focus({ preventScroll: true });
      },
    }));
    box.replaceChildren(make('h3', { textContent: q }), make('div', { className: 'options' }, ...buttons), said);
  };
  show();
}

/* catalogue: filter, sort, compare */
const grid = $('#catalogue');
if (grid) {
  const items = $$(':scope > li', grid), search = $('#q'), sort = $('#sort');
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  const pre = params.get('cat');
  if (pre) $$('[name=cat]').forEach(r => r.checked = r.value === pre);
  const info = li => bySlug[li.dataset.slug];
  const apply = () => {
    const cat = $('[name=cat]:checked').value, len = $('[name=len]:checked').value;
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    items.forEach(li => {
      const c = info(li);
      const inLen = len === 'all' || c.d.some(h => len === 's' ? h <= 16 : len === 'm' ? h > 16 && h <= 32 : h > 32);
      const show = (cat === 'all' || li.dataset.cat === cat) && inLen && words.every(w => c.x.includes(w));
      li.hidden = !show;
      if (show) n++;
    });
    $('#count').textContent = n ? `${n} course${n > 1 ? 's' : ''}` : 'No course matches. Clear a filter or ask us for a custom outline.';
  };
  sort.addEventListener('change', () => {
    const by = {
      name: (a, b) => info(a).t.localeCompare(info(b).t),
      short: (a, b) => (info(a).d[0] ?? 999) - (info(b).d[0] ?? 999),
      long: (a, b) => (info(b).d.at(-1) ?? 0) - (info(a).d.at(-1) ?? 0),
      top: (a, b) => items.indexOf(a) - items.indexOf(b),
    }[sort.value];
    grid.append(...[...items].sort(by));
  });
  $$('[name=cat],[name=len]').forEach(r => r.addEventListener('change', apply));
  search.addEventListener('input', apply);
  apply();

  const tray = $('.tray'), dlg = $('#compare');
  const chosen = () => $$('.pick:checked', grid).map(i => bySlug[i.value]);
  const refresh = () => {
    const n = chosen().length;
    tray.hidden = !n;
    $('span', tray).textContent = n === 1 ? 'Pick one more to compare' : `${n} selected (up to 3)`;
    $('.btn', tray).hidden = n < 2;
  };
  grid.addEventListener('change', e => {
    if (!e.target.classList.contains('pick')) return;
    if (chosen().length > 3) e.target.checked = false;
    refresh();
  });
  $('.x', tray).addEventListener('click', () => { $$('.pick', grid).forEach(i => i.checked = false); refresh(); });
  $('.btn', tray).addEventListener('click', () => {
    const list = chosen();
    const row = (label, f) => make('tr', {}, make('th', { textContent: label }), ...list.map(c => make('td', {}, f(c))));
    $('table', dlg).replaceChildren(
      row('Course', c => make('a', { href: courseURL(c), textContent: c.t })),
      row('Duration', c => c.h), row('Area', c => c.c), row('For', c => c.a),
      row('Modules', c => c.m.join(', ')));
    dlg.showModal();
  });
  $('.close', dlg).addEventListener('click', () => dlg.close());
}

/* course page */
const subnav = $('.subnav');
if (subnav) {
  const links = $$('a', subnav), bar = $('.progress', subnav);
  const spy = () => {
    let current = links[0];
    links.forEach(a => { if ($(a.hash).getBoundingClientRect().top < 180) current = a; });
    links.forEach(a => a.classList.toggle('on', a === current));
    bar.style.width = `${scrollY / (document.documentElement.scrollHeight - innerHeight) * 100}%`;
  };
  addEventListener('scroll', spy, { passive: true });
  spy();
  const mods = $$('#modules details'), all = $('#expand');
  all.addEventListener('click', () => {
    const open = mods.some(d => !d.open);
    mods.forEach(d => d.open = open);
    all.textContent = open ? 'Collapse all' : 'Expand all';
  });
  $('#modq').addEventListener('input', e => {
    const w = e.target.value.toLowerCase().trim();
    mods.forEach(d => { const hit = d.textContent.toLowerCase().includes(w); d.hidden = !hit; if (w) d.open = hit; });
  });
  $$('[data-print]').forEach(b => b.addEventListener('click', () => { mods.forEach(d => d.open = true); print(); }));
}

/* enquiry forms */
const track = (name, params = {}) => { if (window.gtag) window.gtag('event', name, params); };
$$('form.ask').forEach(form => {
  const course = new URLSearchParams(location.search).get('course');
  if (course) form.elements.Course.value = course;
  const status = $('[role=status]', form), send = $('[value=mail]', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    const trap = data.get('_honey');
    data.delete('_honey');
    const subject = `${form.dataset.subject} from ${data.get('Name')}`;
    const text = [...data].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
    const sent = method => track('generate_lead', { method, form_name: form.dataset.subject });
    if (trap) return;
    if (e.submitter?.value === 'wa') {
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(subject + '\n' + text)}`, '_blank', 'noopener');
      status.textContent = 'WhatsApp is opening with your message. Press send there.';
      sent('whatsapp');
      return;
    }
    status.textContent = 'Sending...';
    send.disabled = true;
    data.append('_subject', subject);
    data.append('_replyto', data.get('Email'));
    data.append('_template', 'table');
    data.append('Page', location.href);
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      const reply = await r.json();
      if (!r.ok || String(reply.success) === 'false') throw new Error(reply.message || r.status);
      form.reset();
      status.textContent = 'Sent. We will reply by email.';
      sent('form');
    } catch {
      status.replaceChildren('Your message was not sent. ', make('a', {
        href: `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
        textContent: `Email it to ${EMAIL}`,
      }), ' or use WhatsApp.');
    } finally {
      send.disabled = false;
    }
  });
});

/* analytics: only when an ID is set, and only after the visitor accepts */
if (GA_ID) {
  const start = () => {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    document.head.append(make('script', { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${GA_ID}` }));
  };
  const saved = (() => { try { return localStorage.getItem('consent'); } catch { return null; } })();
  if (saved === 'yes') start();
  else if (saved !== 'no') {
    const answer = yes => () => {
      try { localStorage.setItem('consent', yes ? 'yes' : 'no'); } catch { /* storage blocked: ask again next time */ }
      bar.remove();
      if (yes) start();
    };
    const bar = make('div', { className: 'consent', role: 'region', ariaLabel: 'Cookie choice' },
      make('p', {}, 'May we use analytics cookies to count visits and enquiries? ', make('a', { href: '/privacy', textContent: 'Privacy' })),
      make('button', { type: 'button', className: 'btn sm', textContent: 'Accept', onclick: answer(true) }),
      make('button', { type: 'button', className: 'btn alt sm', textContent: 'Decline', onclick: answer(false) }));
    document.body.append(bar);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="tel:"],a[href^="mailto:"],a[href^="https://wa.me/"]');
    if (a) track('contact_click', { method: a.protocol === 'tel:' ? 'phone' : a.protocol === 'mailto:' ? 'email' : 'whatsapp' });
  });
}

/* videos: load the YouTube player only when asked */
$$('.play').forEach(b => b.addEventListener('click', () => {
  if (location.protocol === 'file:') { window.open(`https://www.youtube.com/watch?v=${b.dataset.video}`, '_blank', 'noopener'); return; }
  b.replaceWith(make('iframe', { src: `https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1&rel=0`, title: b.dataset.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true }));
}));

/* LinkedIn posts: load the post only when asked */
$$('.li-post').forEach(b => b.addEventListener('click', () => {
  if (location.protocol === 'file:') { window.open(b.dataset.src, '_blank', 'noopener'); return; }
  b.replaceWith(make('iframe', { src: b.dataset.src, title: b.dataset.title, allowFullscreen: true }));
}));

/* rolling strip of social posts */
const startRoll = async roll => {
  const list = $('ul', roll);
  try {
    const items = await (await fetch(roll.dataset.feed)).json();
    const shown = new Set($$('a', list).map(a => a.href));
    list.prepend(...items.filter(i => !shown.has(i.link) && /^https:\/\//.test(i.link)).map(i =>
      make('li', {}, make('a', { href: i.link, target: '_blank', rel: 'noopener' },
        make('img', { src: i.img, alt: '', width: 240, height: 240, loading: 'lazy' }), make('b', { textContent: i.kind }), make('span', { textContent: i.title })))));
  } catch { /* no feed file, or offline: the strip built into the page still shows */ }
  if (calm) return;
  const copies = [...list.children].map(li => {
    const c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    $('a', c).tabIndex = -1;
    return c;
  });
  list.style.animationDuration = `${copies.length * 5}s`;
  list.append(...copies);
  roll.classList.add('go');
};
/* set a strip going only when the visitor gets near it, so it costs nothing while the page loads */
const near = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  startRoll(e.target);
}), { rootMargin: '200px' });
$$('.roll').forEach(r => near.observe(r));

/* placement readiness self-check */
const ready = $('#ready');
if (ready) ready.addEventListener('change', () => {
  const boxes = $$('input', ready), done = boxes.filter(b => b.checked).length, pct = Math.round(done / boxes.length * 100);
  const next = boxes.find(b => !b.checked);
  $('#pct').textContent = `${pct}%`;
  $('.score .meter i').style.width = `${pct}%`;
  $('#advice').textContent = !next ? 'Strong position. Keep practising interviews and keep your projects current.'
    : `${pct < 40 ? 'Good starting point.' : pct < 75 ? 'You are on the way.' : 'Nearly there.'} Work on this next: "${next.parentElement.textContent.trim()}"`;
});

/* Instagram reels: load the player only when asked */
$$('.reel').forEach(b => b.addEventListener('click', () => {
  if (location.protocol === 'file:') { window.open(`https://www.instagram.com/reel/${b.dataset.reel}/`, '_blank', 'noopener'); return; }
  b.replaceWith(make('iframe', { src: `https://www.instagram.com/reel/${b.dataset.reel}/embed/`, title: b.dataset.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen' }));
}));
