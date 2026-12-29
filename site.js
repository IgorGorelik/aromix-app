// Aromix site: small helpers. Every page reads well without it.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, rtl = root.dir === 'rtl', q = new URLSearchParams(location.search);
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  const move = root.classList.contains('move');
  if (q.get('app')) root.classList.add('app');
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

  // Another language, if the reader's system asks for it: offered, never forced.
  const bar = $('.suggest');
  if (bar && !keep('lang')) {
    const have = Object.fromEntries($$('#langs a').map(a => [a.lang, a]));
    const pick = (navigator.languages || []).map(l => l.slice(0, 2).replace('iw', 'he')).find(l => have[l]);
    if (pick && pick !== root.lang) {
      const a = $('a', bar);
      a.href = have[pick].href; a.lang = pick; a.textContent = have[pick].dataset.say;
      a.onclick = () => keep('lang', pick);
      $('button', bar).onclick = () => { keep('lang', root.lang); bar.hidden = true; };
      bar.hidden = false;
    }
  }
  $$('#langs a').forEach(a => a.addEventListener('click', () => { keep('lang', a.lang); if (location.hash) a.hash = location.hash; }));
  $$('#menu a').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover?.()));

  // The App Store on Apple devices, the APK on Android, both elsewhere.
  const mine = /Android/i.test(navigator.userAgent) ? 'android' : /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? 'apple' : '';
  if (mine) {
    $$('.get [data-for]').forEach(x => { x.hidden = x.dataset.for !== mine; });
    $$('a[data-apple]').forEach(a => { a.href = a.dataset[mine]; });
  }

  // More apps: on Android «Open» goes to the site, not to the App Store; the arrows turn the shelf.
  const rail = $('.rail');
  if (rail) {
    const [prev, next] = $$('.turns button'), side = rtl ? -1 : 1;
    const ends = () => { const x = Math.abs(rail.scrollLeft); prev.disabled = x < 4; next.disabled = x > rail.scrollWidth - rail.clientWidth - 4; };
    const turn = d => rail.scrollBy({ left: d * side * Math.max(278, Math.min(1200, rail.clientWidth) * .8), behavior: move ? 'smooth' : 'instant' });
    prev.onclick = () => turn(-1); next.onclick = () => turn(1);
    rail.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
  }

  // Try it: the formula of DropCalculator.swift. drops = max(1, round(base × √(ml/100) × strength)), in all max(2, round(5k)) ± 1.
  const card = $('.trial .card');
  if (card) {
    const blends = JSON.parse(card.dataset.blends), say = JSON.parse(card.dataset.say), range = $('#ml'), out = $('.trial output');
    const tank = $('.tank', card), water = $('.water', tank), ml = $('.ml b', tank), big = $('.range b', tank);
    const word = n => { if (root.lang !== 'ru') return n === 1 ? say.drop1 : say.drop5; const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? say.drop1 : a >= 2 && a <= 4 && (b < 12 || b > 14) ? say.drop2 : say.drop5; };
    let cur = blends[0], power = 1;
    const show = () => {
      const v = +range.value, k = Math.sqrt(v / 100) * power, n = Math.max(2, Math.round(5 * k));
      out.textContent = ml.textContent = v; big.textContent = `${Math.max(1, n - 1)}–${n + 1}`;
      tank.style.setProperty('--blend', cur.color); water.style.setProperty('--fill', Math.round(v / 500 * 86) + '%');
      $('.what', card).textContent = `${cur.name} — ${cur.sum}`;
      let all = 0;
      $('.oils', card).replaceChildren(...cur.drops.map(([name, base]) => {
        const d = Math.max(1, Math.round(base * k)); all += d;
        const li = document.createElement('li'), s = document.createElement('span'), dots = document.createElement('i'), b = document.createElement('b');
        s.textContent = name; dots.className = 'dots'; dots.style.setProperty('--c', cur.color); dots.setAttribute('aria-hidden', 'true'); dots.textContent = '●'.repeat(Math.min(d, 12));
        b.textContent = `${d} ${word(d)}`; li.append(s, dots, b); return li;
      }));
      $('.total b', card).textContent = `${all} ${word(all)}`;
      $('.note', card).textContent = fill(say.try_note, { a: Math.max(1, n - 1), b: n + 1 });
    };
    range.addEventListener('input', show);
    $$('.chips button').forEach(b => b.onclick = () => { cur = blends.find(x => x.id === b.dataset.id); $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); show(); });
    $$('.trial .seg button').forEach(b => b.onclick = () => { power = +b.dataset.k; $$('.trial .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); show(); });
    show();
  }

  // The guide: a list of chapters, then one at a time; search down to the point.
  const chaps = $$('.chap');
  if (chaps.length) {
    const later = 'onbeforematch' in root, tidy = s => s.replace(/\s+/g, ' ').trim(), low = s => s.toLocaleLowerCase(root.lang);
    const title = c => tidy($('h2', c).textContent.replace(/^\s*\d+\s*/, '')), toc = $$('.toc a'), seekbox = $('.tools input');
    let now = null;
    const open = c => {
      now = c; root.classList.toggle('open', !!c); chaps.forEach(x => x.classList.toggle('on', x === c));
      if (later) chaps.forEach(x => x === c ? x.removeAttribute('hidden') : x.setAttribute('hidden', 'until-found'));
      toc.forEach(a => c && a.hash.slice(1) === c.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (!c) return;
      $$('img[loading=lazy]', c).forEach(i => i.loading = 'eager');
      const i = chaps.indexOf(c);
      [['.back', chaps[i - 1]], ['.next', chaps[i + 1]]].forEach(([s, x]) => { const a = $('.turn ' + s); a.hidden = !x; if (x) { a.href = '#' + x.id; a.textContent = title(x); } });
    };
    const clear = () => { root.classList.remove('seek'); $('.found').hidden = true; seekbox.value = ''; };
    const go = () => {
      let name = decodeURIComponent(location.hash.slice(1)); clear();
      const was = JSON.parse($('#old')?.textContent || '{}')[name];
      if (was) { name = was; try { history.replaceState(null, '', '#' + was); } catch {} }
      const x = /^[a-z0-9-]+$/.test(name) && document.getElementById(name), c = x && x.closest('.chap');
      if (!c) return open(null);
      open(c); x === c ? scrollTo({ top: 0, behavior: 'instant' }) : x.scrollIntoView({ behavior: 'instant' });
    };
    const points = [];
    chaps.forEach(c => $$('.words li, .words > p, h3', c).forEach(x => {
      const part = x.closest('section'), full = tidy(x.textContent);
      points.push({ x, at: part?.id || c.id, full, head: x.matches('h3') ? full : tidy($('b', x)?.textContent || ''), where: title(c) + (part?.id && !x.matches('h3') ? ' › ' + $('h3', part).textContent : ''), low: low(full + ' ' + title(c)) });
    }));
    const lit = (s, words) => {
      const f = document.createDocumentFragment(), l = low(s); let i = 0;
      while (i < s.length) {
        let k = -1, len = 0; for (const w of words) { const n = l.indexOf(w, i); if (n >= 0 && (k < 0 || n < k)) { k = n; len = w.length; } }
        if (k < 0) break; const m = document.createElement('mark'); m.textContent = s.slice(k, k + len); f.append(s.slice(i, k), m); i = k + len;
      }
      f.append(s.slice(i)); return f;
    };
    const seek = () => {
      const whole = low(seekbox.value).split(/\s+/).filter(Boolean), words = whole.map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
      root.classList.toggle('seek', !!words.length); $('.found').hidden = !words.length; if (!words.length) return;
      const rate = p => (whole.every(w => p.low.includes(w)) ? 0 : 4) + (words.every(w => low(p.head).includes(w)) ? 0 : 2);
      const hits = points.filter(p => words.every(w => p.low.includes(w))).map(p => [rate(p), p]).sort((a, b) => a[0] - b[0]).slice(0, 40);
      $('.found ol').replaceChildren(...hits.map(([, p]) => {
        const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small'), t = document.createElement('p');
        a.href = '#' + p.at; s.textContent = p.where;
        const k = Math.min(...words.map(w => low(p.full).indexOf(w)).filter(n => n >= 0), 1e9), from = k < 1e9 && k > 90 ? p.full.lastIndexOf(' ', k - 50) + 1 : 0;
        t.append(from ? '… ' : '', lit(p.full.slice(from, from + 190), words), from + 190 < p.full.length ? '…' : '');
        a.append(s, t); a.onclick = () => { if (a.hash === location.hash) go(); }; li.append(a); return li;
      }));
      $('.found .none').hidden = hits.length > 0;
    };
    seekbox.addEventListener('input', seek);
    seekbox.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); if (e.key === 'Enter' && !e.isComposing) $('.found a')?.click(); });
    // beforematch also comes on an ordinary jump by link: if the target is inside this chapter, leave the address alone
    chaps.forEach(c => c.addEventListener('beforematch', () => { clear(); open(c); }));
    $('.up').addEventListener('click', e => { e.preventDefault(); try { history.pushState(null, '', location.pathname + location.search); } catch {} open(null); scrollTo({ top: 0, behavior: 'instant' }); });
    go(); addEventListener('hashchange', go); addEventListener('popstate', go);
  }

  // The report: the app can put its words into the address.
  const form = $('.report');
  if (form) {
    ['what', 'report'].forEach(k => { if (q.get(k)) form[k].value = q.get(k); });
    form.onsubmit = e => {
      e.preventDefault(); const w = form.what.value.trim();
      location.href = form.action + '?' + new URLSearchParams({ title: w.split('\n')[0].slice(0, 80) || 'Problem', body: [w, form.steps.value.trim(), form.report.value.trim().slice(0, 5000)].filter(Boolean).join('\n\n') });
    };
  }

  if (move) {
    const seen = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('seen-now'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    const later = CSS.supports('animation-timeline: view()');
    $$((later ? '' : '.rise, ') + '.more > div, .steps li, .faq details, .issue').forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('rv'); seen.observe(x); } });
  }

  // The holidays of the reader's language and country, from FestiveKit; nothing at all on an ordinary day.
  // With `page` the rest of the page has its own layer: it does not stop while the page scrolls (FestiveKit 0.1.128).
  if (window.Festive) {
    const hero = $('.hero') || $('.page-top') || undefined;
    const fest = Festive.start({ hero, caps: $('.hero') ? '.stage .glass' : undefined, words: 'h1, .lead, .kicker', holiday: q.get('holiday') || undefined,
      page: 'main section > .wrap, .apps > .wrap, .apps > .rail, main .gwrap, main .policy, footer > .wrap' });
    if (fest.holiday) {
      const keys = [$('.top .ghost'), null].map(before => {
        const b = document.createElement('button'); b.className = 'ghost fest'; b.type = 'button'; b.setAttribute('role', 'switch'); b.append(fest.label, document.createElement('i'));
        before ? before.before(b) : $('#menu').append(b); return b;
      });
      const show = () => keys.forEach(b => b.setAttribute('aria-checked', fest.on));
      keys.forEach(b => b.onclick = () => { fest.toggle(); show(); }); show();
    }
  }
}
