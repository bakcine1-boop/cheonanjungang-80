(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 기도 격자: 716점. 목표 625시간은 금빛, 넘어선 91시간은 붉게 */
  const g = $('#grid625');
  if (g) { let h = ''; for (let i = 0; i < 716; i++) h += `<i class="on${i >= 625 ? ' over' : ''}"></i>`; g.innerHTML = h; }

  /* nav, progress, active link */
  const nav = $('#nav'), bar = $('.progress');
  const darkSecs = $$('.hero, .night, .ink');
  const links = $$('.nav ul a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    const probe = 60;
    const overDark = darkSecs.some(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
    const inHero = $('.hero').getBoundingClientRect().bottom > probe;
    nav.classList.toggle('solid', !overDark);
    nav.classList.toggle('dark', overDark && !inHero);
    let cur = null;
    secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = s; });
    links.forEach(a => a.classList.toggle('on', cur && a.getAttribute('href') === '#' + cur.id));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* mobile menu */
  const btn = $('.menu-btn'), sheet = $('#sheet');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    sheet.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* reveal */
  const rvs = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(el => io.observe(el));
  }
  requestAnimationFrame(() => $$('.hero .rv').forEach(el => el.classList.add('in')));

  /* youtube click-to-play */
  $$('.yt').forEach(b => {
    const go = () => {
      if (b.classList.contains('on')) return;
      b.classList.add('on');
      const f = document.createElement('iframe');
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.title = b.getAttribute('aria-label') || '영상';
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
      b.appendChild(f);
    };
    b.addEventListener('click', go);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* 80주년까지 남은 날: 교회 연혁 창립일 1948. 4. 8. 기준, KST 자정 */
  const target = Date.UTC(2028, 3, 8) - 9 * 3600000;
  const kst = new Date(Date.now() + 9 * 3600000);
  const todayK = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3600000;
  const days = Math.round((target - todayK) / 86400000);
  ['#dday', '#dday2'].forEach(id => { const el = $(id); if (el) el.textContent = days > 0 ? days.toLocaleString('ko-KR') : '80'; });
})();

/* 라이트박스: .zoom 버튼을 누르면 크게 보기 (3차 보강) */
(() => {
  const btns = Array.from(document.querySelectorAll('.zoom'));
  if (!btns.length) return;
  let lb = null, idx = 0;
  const cap = b => { const f = b.closest('figure'); const c = f && f.querySelector('figcaption'); return c ? c.textContent.replace(/\s+/g, ' ').trim() : b.querySelector('img').alt; };
  const show = i => { idx = (i + btns.length) % btns.length; const im = btns[idx].querySelector('img'); lb.querySelector('img').src = im.currentSrc || im.src; lb.querySelector('img').alt = im.alt; lb.querySelector('p').textContent = cap(btns[idx]); };
  const close = () => { if (!lb) return; lb.remove(); lb = null; document.body.style.overflow = ''; btns[idx].focus(); };
  const open = i => {
    lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '사진 크게 보기');
    lb.innerHTML = '<button class="x" aria-label="닫기">✕</button><button class="pv" aria-label="이전 사진">‹</button><img alt=""><p></p><button class="nx" aria-label="다음 사진">›</button>';
    document.body.appendChild(lb); document.body.style.overflow = 'hidden'; show(i);
    requestAnimationFrame(() => lb.classList.add('on'));
    lb.querySelector('.x').onclick = close; lb.querySelector('.pv').onclick = () => show(idx - 1); lb.querySelector('.nx').onclick = () => show(idx + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.querySelector('.x').focus();
  };
  btns.forEach((b, i) => b.addEventListener('click', () => open(i)));
  addEventListener('keydown', e => { if (!lb) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
})();

/* 예배당 순서 맞추기 */
(() => {
  const box = document.getElementById('ord'); if (!box) return;
  const msg = document.getElementById('ordMsg'), reset = document.getElementById('ordReset');
  const cards = [...box.querySelectorAll('.ord-c')];
  const ord = ['첫 번째', '두 번째', '세 번째', '마지막'];
  let next = 1;
  cards.forEach(c => c.addEventListener('click', () => {
    if (c.classList.contains('done')) return;
    if (+c.dataset.n === next) {
      c.classList.add('done'); c.setAttribute('aria-pressed', 'true'); next++;
      msg.textContent = next > 4 ? '오룡동 1가의 방에서 부대동의 첨탑까지, 61년이 걸렸습니다.' : `맞았습니다. 이제 ${ord[next - 1]} 자리를 골라 보세요.`;
    } else {
      c.classList.remove('no'); void c.offsetWidth; c.classList.add('no');
      msg.textContent = '아직 아닙니다. 더 오래된 자리가 남아 있습니다.';
    }
  }));
  reset.addEventListener('click', () => { next = 1; cards.forEach(c => { c.classList.remove('done', 'no'); c.removeAttribute('aria-pressed'); }); msg.textContent = '첫 번째 자리를 골라 보세요.'; });
})();
