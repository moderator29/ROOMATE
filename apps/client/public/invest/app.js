{
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement,
    pdf = location.search === '?pdf',
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    still = pdf || calm;
  root.classList.add(pdf ? 'pdf' : 'js');
  /* one fault must never blank the page */
  const part = (f) => {
    try {
      f();
    } catch (e) {}
  };
  addEventListener('error', () => $$('section').forEach((s) => s.classList.add('in')));
  const secs = $$('section');
  let at = 0;
  const here = (id) => {
    const s = $('#' + id);
    return s && s.classList.contains('here');
  };

  /* the paper copy uses ordinary photographs, which a PDF can carry at a tenth of the weight */
  part(() => {
    return;
    const have =
      /(?:^|\/)(car|chairs|f-city|f-home|f-world|g-computer|g-tablet|hero-morning-wide-2880|hug|ice|owl|p-desktop|p-up-flat|p-up-lobby|sd-bar|sd-flat|street-wide|up-bar|up-flat|up-lobby|up-mend|w-airport|w-coast|w-flat|w-glasswharf|w-home|w-lampside|w-mall|w-market-row|w-square|w-station|check-in|club|flat|gate)\.webp$/;
    $$('picture source').forEach((s) => s.remove());
    $$('img,video').forEach((e) => {
      const k = e.tagName === 'VIDEO' ? 'poster' : 'src',
        m = (e.getAttribute(k) || '').match(have);
      if (m) e[k] = `img/paper/${m[1]}.jpg`;
      if (e.tagName === 'IMG') e.loading = 'eager';
    });
  });

  /* printing the page itself gives the paper copy */
  part(() => {
    if (pdf) return;
    addEventListener('beforeprint', () => {
      root.classList.replace('js', 'pdf');
      secs.forEach((s) => s.classList.add('in'));
    });
    addEventListener('afterprint', () => root.classList.replace('pdf', 'js'));
  });

  /* chapters arrive once; the dock and the keys move between them */
  part(() => {
    const seen = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          seen.unobserve(e.target);
          if (e.target.id === 'proof') count();
        }),
      { rootMargin: '0px 0px -16% 0px' },
    );
    secs.forEach((s) => (pdf ? s.classList.add('in') : seen.observe(s)));
    const where = $('#where'),
      dock = $('.dock'),
      tops = () => secs.map((s) => s.offsetTop);
    let t = tops(),
      wait = 0;
    const mark = () => {
      wait = 0;
      const y = scrollY + innerHeight * 0.45;
      at = Math.max(
        0,
        t.findLastIndex((v) => v <= y),
      );
      secs.forEach((s, i) => s.classList.toggle('here', i === at));
      $('b', where).textContent = secs[at].dataset.at || '';
      $('span', where).textContent = secs[at].dataset.name || '';
      $('#prev').disabled = !at;
      $('#next').disabled = at === secs.length - 1;
      dock.style.setProperty('--p', scrollY / Math.max(1, root.scrollHeight - innerHeight));
    };
    const soon = () => {
        wait = wait || requestAnimationFrame(mark);
      },
      again = () => {
        t = tops();
        soon();
      };
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', again);
    addEventListener('load', again);
    new ResizeObserver(again).observe(document.body);
    mark();
    const go = (i) => secs[Math.max(0, Math.min(secs.length - 1, i))].scrollIntoView();
    $('#prev').onclick = () => go(at - 1);
    $('#next').onclick = () => go(at + 1);
    addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (!d || (e.target.closest && e.target.closest('video,input,[role=tablist]'))) return;
      e.preventDefault();
      go(at + d);
    });
  });
  function count() {
    if (still) return;
    const t0 = performance.now(),
      b = $$('#nums [data-n]');
    const f = (t) => {
      const k = Math.min(1, Math.max(0, t - t0) / 1400),
        q = 1 - (1 - k) ** 4;
      b.forEach((x) => (x.textContent = Math.round(x.dataset.n * q).toLocaleString('en')));
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }

  /* any raccoon minds being poked, and now and then one of them reacts by itself */
  const hop = (el) => {
    if (!still && el.animate)
      el.animate(
        [
          { translate: '0 0', rotate: '0deg' },
          { translate: '0 -5%', rotate: '-2deg', offset: 0.3 },
          { translate: '0 0', rotate: '1deg', offset: 0.62 },
          { translate: '0 0', rotate: '0deg' },
        ],
        { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' },
      );
  };
  const poke = (img) => {
    const id = img.dataset.p;
    if (!id || img.busy) return;
    img.busy = 1;
    const n = new Image();
    n.onload = () => {
      img.src = n.src;
      hop(img);
      setTimeout(() => {
        img.src = `cast/${id}.webp`;
        img.busy = 0;
      }, 1700);
    };
    n.onerror = () => {
      img.busy = 0;
    };
    n.src = `cast/${id}-poked.webp`;
  };
  part(() => {
    if (pdf) return;
    document.addEventListener('click', (e) => {
      const r = e.target.closest && e.target.closest('.rac');
      if (r) r.dataset.p ? poke(r) : hop(r);
    });
    let last = null;
    if (!calm)
      setInterval(() => {
        if (document.hidden) return;
        const set = $$('.rac[data-p]', secs[at]).filter((r) => {
          const b = r.getBoundingClientRect();
          return r !== last && b.bottom > 80 && b.top < innerHeight - 120;
        });
        if (set.length) poke((last = set[(Math.random() * set.length) | 0]));
      }, 3400);
  });

  /* films: one plays at a time, and it takes the big screen */
  part(() => {
    const films = $$('.film'),
      room = $('#films');
    films.forEach((f) => {
      const v = $('video', f);
      v.controls = false;
      $('.go', f).onclick = () => {
        const old = $('.film.lead');
        if (old !== f && matchMedia('(min-width:901px),(orientation:landscape)').matches) {
          const box = films.map((x) => x.getBoundingClientRect());
          old.classList.remove('lead');
          f.classList.add('lead');
          if (!calm)
            films.forEach((x, i) => {
              const b = x.getBoundingClientRect(),
                a = box[i];
              if (x.animate && b.width)
                x.animate(
                  [
                    {
                      transformOrigin: '0 0',
                      transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.width / b.width})`,
                    },
                    { transformOrigin: '0 0', transform: 'none' },
                  ],
                  { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' },
                );
            });
        }
        v.controls = true;
        f.classList.add('on');
        const p = v.play();
        p && p.catch(() => {});
        v.focus({ preventScroll: true });
      };
      v.onplay = () => {
        films.forEach((o) => {
          const w = $('video', o);
          w !== v && w.pause();
        });
        room.classList.add('lights');
      };
      v.onpause = v.onended = () => {
        if (films.every((o) => $('video', o).paused)) room.classList.remove('lights');
      };
      new IntersectionObserver(([e]) => {
        if (
          !e.isIntersecting &&
          !v.paused &&
          !document.fullscreenElement &&
          !document.pictureInPictureElement
        )
          v.pause();
      }).observe(v);
    });
  });

  /* one breakfast, four reactions */
  part(() => {
    const ends = [
      [
        'Confront the culprit',
        'freeloader-poked',
        'He denies it with his mouth full.',
        'You win the argument and lose the sofa. By the evening he has told the whole flat you count cereal.',
        [0.35, 0.55, 0.2],
      ],
      [
        'Ignore the mess',
        'bosslady-poked',
        'Somebody has noticed. It is her.',
        'You save your energy. The bowl stays in the sink, the Boss Lady writes a rota, and your name is on every line.',
        [0.35, 0.3, 0.5],
      ],
      [
        'Join in',
        'gymbro',
        'Now there are two of you.',
        'You eat well and make a friend. The Bill-Payer finds the receipt, and breakfast comes out of your share of the rent.',
        [0.9, 0.75, 0.6],
      ],
      [
        'Guard your stash',
        'billpayer',
        'You sleep beside the fridge.',
        'Your food is safe. You are tired, nobody trusts you, and the Night Owl has started asking what is in the box.',
        [0.8, 0.25, 0.25],
      ],
    ];
    const pick = $('#pick'),
      out = $('#out'),
      who = $('#culprit');
    pick.innerHTML = ends
      .map(
        (e, i) =>
          `<button data-i="${i}">${e[0]}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>`,
      )
      .join('');
    const names = ['Food', 'Sanity', 'Friendship'];
    out.innerHTML = `<h3></h3><p></p>${names.map((n) => `<div class="meter">${n}<i style="--v:.5"></i></div>`).join('')}<small>An example of how one event branches. The bars show the direction, not exact values.</small>`;
    ends.slice(1).forEach((e) => {
      new Image().src = `cast/${e[1]}.webp`;
    });
    const choose = (i, first) => {
      const e = ends[i];
      $$('button', pick).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      $('h3', out).textContent = e[2];
      $('p', out).textContent = e[3];
      who.src = `cast/${e[1]}.webp`;
      if (!first) {
        who.classList.remove('pop');
        void who.offsetWidth;
        who.classList.add('pop');
      }
      $$('.meter i', out).forEach((m, k) => m.style.setProperty('--v', e[4][k]));
    };
    pick.onclick = (e) => {
      const b = e.target.closest('button');
      b && choose(+b.dataset.i);
    };
    choose(0, 1);
  });

  /* the cast */
  part(() => {
    const cast = [
      ['freeloader', 'The Freeloader', 'Eats your food. Calls it sharing.'],
      ['bosslady', 'The Boss Lady', 'Runs the whole flat. Nobody appointed her.', 1],
      ['boss', 'The Boss', 'Runs the flat. Pays for none of it.'],
      ['billpayer', 'The Bill-Payer', 'Keeps the lights on. Keeps the receipts.'],
      ['landlord', 'The Landlord', 'Knocks on rent day. Never on any other.', 1],
      ['gymbro', 'The Gym Bro', 'Lifts the sofa. Never the dishes.'],
      ['nightowl', 'The Night Owl', 'Awake at four. Useless at ten.'],
      ['influencer', 'The Influencer', 'Films the flat. Cleans none of it.'],
      ['cook', 'The Cook', 'Feeds the street. Tastes everything first.'],
      ['rider', 'The Delivery Rider', 'Always two minutes away. Always.'],
      ['musician', 'The Musician', 'Practises at midnight. Apologises at noon.'],
      ['nurse', 'The Night Nurse', 'Off a double shift. Still kinder than you.'],
      ['caretaker', 'The Caretaker', 'Fixes the lift. Eventually.'],
      ['student', 'The Student', 'Owes three essays and half the rent.'],
      ['shopkeeper', 'The Shopkeeper', 'Knows your order. Knows your tab.'],
      ['cryptodegen', 'The Crypto Degen', 'Up all night. Down every morning.'],
      ['techbro', 'The Tech Bro', 'Has an app for the bins. It does not work.'],
      ['server', 'The Server', 'Remembers every face. Forgets no bill.'],
      ['meterreader', 'The Meter Man', 'Comes for the numbers. Stays for the gossip.'],
      ['banker', 'The Banker', 'Counts your coins. Lends you none.'],
    ];
    const lane = $('#lane'),
      star = $('#star img'),
      bio = $('#bio');
    let now = 0,
      auto = !still,
      timer = 0;
    lane.innerHTML = cast
      .map(
        (c, i) =>
          `<button data-i="${i}" aria-label="${c[1]}"><img src="cast/${c[0]}.webp" alt="" loading="lazy" width="768" height="1114"></button>`,
      )
      .join('');
    const pop = () => {
      star.classList.remove('pop');
      void star.offsetWidth;
      star.classList.add('pop');
    };
    const show = (i) => {
      now = i;
      clearTimeout(timer);
      const c = cast[i];
      star.src = `cast/${c[0]}.webp`;
      star.alt = c[1];
      pop();
      $('h3', bio).textContent = c[1];
      $('p', bio).textContent = c[2];
      $('span', bio).textContent = c[3] ? 'In the game, not playable' : 'Yours to play';
      $$('button', lane).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      const b = lane.children[i];
      if (lane.scrollWidth > lane.clientWidth + 4)
        lane.scrollTo({
          left: b.offsetLeft - lane.clientWidth / 2 + b.offsetWidth / 2,
          behavior: calm ? 'auto' : 'smooth',
        });
    };
    lane.onclick = (e) => {
      const b = e.target.closest('button');
      if (b) {
        auto = false;
        show(+b.dataset.i);
      }
    };
    $('#star').onclick = () => {
      const id = cast[now][0];
      auto = false;
      if (id === 'cryptodegen') return pop();
      star.src = `cast/${id}-poked.webp`;
      pop();
      clearTimeout(timer);
      timer = setTimeout(() => show(now), 1700);
    };
    show(0);
    if (auto)
      setInterval(() => {
        if (auto && !document.hidden && here('cast')) show((now + 1) % cast.length);
      }, 3200);
  });

  /* snow over the cover, only while it is on screen */
  part(() => {
    if (still) return;
    const c = $('#snow'),
      x = c.getContext('2d');
    let W,
      H,
      fl,
      last = 0,
      run = false;
    const size = () => {
      const d = Math.min(2, devicePixelRatio);
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = W * d;
      c.height = H * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      fl = Array.from({ length: Math.min(110, W / 7) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1 + Math.random() * 2.6,
        s: 18 + Math.random() * 34,
        p: Math.random() * 6,
      }));
    };
    size();
    addEventListener('resize', size);
    const tick = (t) => {
      if (!run) return;
      const dt = Math.min(0.05, (t - last) / 1e3);
      last = t;
      x.clearRect(0, 0, W, H);
      x.fillStyle = '#fffffff0';
      fl.forEach((f) => {
        f.y += f.s * dt;
        f.x += Math.sin(t / 1400 + f.p) * 10 * dt;
        if (f.y > H + 4) {
          f.y = -4;
          f.x = Math.random() * W;
        }
        x.beginPath();
        x.arc(f.x, f.y, f.r, 0, 7);
        x.fill();
      });
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      const was = run;
      run = e.isIntersecting;
      if (run && !was) requestAnimationFrame(tick);
    }).observe(c);
  });
}

{
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pdf = document.documentElement.classList.contains('pdf');
  const NS = 'http://www.w3.org/2000/svg',
    narrow = () => innerWidth < 760;

  /* Where a thing sits inside its diagram, ignoring any entrance movement. */
  const box = (el, root) => {
    let x = 0,
      y = 0,
      e = el;
    while (e && e !== root) {
      x += e.offsetLeft;
      y += e.offsetTop;
      e = e.offsetParent;
    }
    const w = el.offsetWidth,
      h = el.offsetHeight;
    return { x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 };
  };
  /* A path along straight runs with rounded corners. */
  const bend = (p, r = 22) => {
    let d = `M${p[0]}`;
    for (let i = 1; i < p.length; i++) {
      if (i === p.length - 1) {
        d += `L${p[i]}`;
        break;
      }
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]],
        l1 = Math.hypot(b[0] - a[0], b[1] - a[1]),
        l2 = Math.hypot(c[0] - b[0], c[1] - b[1]),
        k = Math.min(r, l1 / 2, l2 / 2) || 0;
      d += `L${b[0] - ((b[0] - a[0]) / (l1 || 1)) * k},${b[1] - ((b[1] - a[1]) / (l1 || 1)) * k}Q${b} ${b[0] + ((c[0] - b[0]) / (l2 || 1)) * k},${b[1] + ((c[1] - b[1]) / (l2 || 1)) * k}`;
    }
    return d;
  };
  const ease = (x1, y1, x2, y2) => {
    const m = (x2 - x1) * 0.5;
    return `M${x1},${y1}C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`;
  };
  const head = (x, y, a, s = 11) =>
    `M${x},${y}m${-s * Math.cos(a - 0.62)},${-s * Math.sin(a - 0.62)}L${x},${y}L${x - s * Math.cos(a + 0.62)},${y - s * Math.sin(a + 0.62)}`;

  /* Each diagram gives back its lines; they are measured again whenever it changes size. */
  const boards = new Map();
  const wire = (id, plan) => {
    const root = $('#' + id),
      svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wires');
    svg.setAttribute('aria-hidden', 'true');
    root.prepend(svg);
    const draw = () => {
      const w = root.offsetWidth,
        h = root.offsetHeight;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.innerHTML = plan(root, w, h)
        .map(
          (l, i) =>
            `<path class="w ${l.c || ''}" d="${l.d}" ${l.head ? '' : 'pathLength="1"'} style="--n:${l.n ?? i}"/>${l.go ? `<g class="mote ${l.c || ''}" style="offset-path:path('${l.d}');--t:${l.go}s;--n:${l.n ?? i}"><circle r="${l.r || 7}"/></g>` : ''}`,
        )
        .join('');
    };
    boards.set(id, draw);
    new ResizeObserver(draw).observe(root);
    document.fonts?.ready.then(draw);
    return draw;
  };
  const pal = (id, cls = '') =>
    `<img class="${cls}" src="cast/${id}.webp" alt="" width="768" height="1114" loading="lazy">`;

  /* 1. the engine: three events, each one caused by the last */
  const moves = ['Needs', 'Money', 'Friendships', 'Mess', 'Landlord’s patience'];
  const folk = [
    ['freeloader', 'The Freeloader'],
    ['bosslady', 'The Boss Lady'],
    ['billpayer', 'The Bill-Payer'],
  ];
  const tale = [
    {
      pic: '<img src="img/bowl.webp" alt="A bowl of cereal" width="400" height="245">',
      t: 'Somebody ate the cereal.',
      say: [
        'Says it was empty already.',
        'Writes a rota. Laminates it.',
        'Buys more. Keeps the receipt.',
      ],
      hit: [
        [[2, -1]],
        [
          [3, 1],
          [2, -1],
        ],
        [
          [0, 1],
          [1, -1],
        ],
      ],
      next: 'Nobody signs the rota. They throw a party instead.',
    },
    {
      pic: pal('musician-poked'),
      t: 'A party, on a work night.',
      say: [
        'Invites the whole landing.',
        'Turns the lights on at one.',
        'Works late, to be elsewhere.',
      ],
      hit: [
        [
          [0, 1],
          [3, -1],
        ],
        [[2, -1]],
        [
          [1, 1],
          [0, -1],
        ],
      ],
      next: 'The neighbours have a word with the Landlord.',
    },
    {
      pic: pal('landlord'),
      t: 'The Landlord is at the door.',
      say: [
        'Hides behind the sofa.',
        'Answers it, with a list of repairs.',
        'Pays what the flat owes. Sighs.',
      ],
      hit: [
        [[2, -1]],
        [[4, -1]],
        [
          [1, -1],
          [4, 1],
        ],
      ],
      next: 'That was the cereal money.',
    },
  ];
  let turn = 0;
  $('#gear').innerHTML =
    `<div class="d-spark"><div class="d-disc"></div><h3 aria-live="polite"></h3></div>
<ol class="d-home">${folk.map(([c, n]) => `<li>${pal(c)}<div><h3>${n}</h3><p></p></div></li>`).join('')}</ol>
<ul class="d-moves">${moves.map((m) => `<li><b>${m}</b><span class="d-dial"><i></i></span><em></em></li>`).join('')}</ul>
<div class="d-next"><p aria-live="polite"></p><button class="key" type="button">Then what?</button></div>`;
  const drawGear = wire('gear', (root, w, h) => {
    const e = box($('.d-disc', root), root),
      ps = $$('.d-home li', root).map((x) => box(x, root)),
      ms = $$('.d-moves li', root).map((x) => box(x, root)),
      nx = box($('.d-next', root), root),
      out = [];
    if (narrow()) {
      const x = 7,
        last = ms[4];
      out.push({
        d: bend([
          [e.x - 6, e.cy],
          [x, e.cy],
          [x, last.cy],
          [last.x - 8, last.cy],
        ]),
        go: 6,
      });
      [...ps, ...ms.slice(0, 4)].forEach((b, i) =>
        out.push({ d: `M${x},${b.cy}H${b.x - 8}`, n: 1 + i * 0.6 }),
      );
      const g = w - 8,
        k = box($('.d-next button', root), root);
      out.push(
        {
          d: bend([
            [k.r + 14, k.cy],
            [g, k.cy],
            [g, e.cy],
            [box($('.d-spark', root), root).r + 8, e.cy],
          ]),
          c: 'gold',
          go: 5,
          r: 9,
          n: 6,
        },
        {
          d: head(box($('.d-spark', root), root).r + 6, e.cy, Math.PI, 14),
          c: 'gold',
          head: 1,
          n: 9,
        },
      );
      return out;
    }
    ps.forEach((p, i) =>
      out.push({ d: ease(e.r + 10, e.cy, p.x - 10, p.cy), go: 3.2, n: i * 0.7 }),
    );
    tale[turn].hit.forEach((hs, i) =>
      hs.forEach(([m], k) =>
        out.push({
          d: ease(ps[i].r + 8, ps[i].cy, ms[m].x - 14, ms[m].cy),
          go: 3.6,
          n: 3 + i + k * 0.5,
        }),
      ),
    );
    const g = ms[0].r + box($('.d-moves', root), root).x * 0 + 34,
      q = box($('.d-next p', root), root),
      k = box($('.d-next button', root), root),
      y = k.cy,
      low = box($('.d-spark', root), root).b;
    ms.slice(1).forEach((m) => out.push({ d: `M${m.r + 8},${m.cy}H${g}`, c: 'gold thin', n: 6 }));
    out.push(
      {
        d: bend(
          [
            [ms[0].r + 8, ms[0].cy],
            [g, ms[0].cy],
            [g, y],
            [k.r + 20, y],
          ],
          34,
        ),
        c: 'gold',
        go: 4,
        r: 10,
        n: 7,
      },
      {
        d: bend(
          [
            [q.x - 24, y],
            [e.cx, y],
            [e.cx, low + 16],
          ],
          34,
        ),
        c: 'gold',
        go: 4,
        r: 10,
        n: 9,
      },
      { d: head(e.cx, low + 12, -Math.PI / 2, 18), c: 'gold', head: 1, n: 12 },
    );
    return out;
  });
  const tell = () => {
    const s = tale[turn],
      g = $('#gear');
    $('.d-disc', g).innerHTML = s.pic;
    $('.d-disc', g).className = 'd-disc ' + ['d-bowl', 'd-one', 'd-one'][turn];
    $('.d-spark h3', g).textContent = s.t;
    $$('.d-home p', g).forEach((p, i) => (p.textContent = s.say[i]));
    $('.d-next p', g).textContent = s.next;
    const sum = moves.map(() => []);
    s.hit.flat().forEach(([m, v]) => sum[m].push(v));
    $$('.d-moves li', g).forEach((li, i) => {
      const v = sum[i],
        t = v.reduce((a, b) => a + b, 0);
      li.className = v.length ? 'd-on' : '';
      li.style.setProperty('--v', 0.5 + t * 0.17);
      $('em', li).textContent = !v.length
        ? 'waiting'
        : v.includes(1) && v.includes(-1)
          ? 'both ways'
          : t > 0
            ? 'better'
            : t < -1
              ? 'much worse'
              : 'worse';
    });
    drawGear();
  };
  $('#gear .d-next button').onclick = () => {
    turn = (turn + 1) % tale.length;
    tell();
    const s = $('#gear .d-spark');
    s.classList.remove('pop');
    void s.offsetWidth;
    s.classList.add('pop');
    if (narrow()) $('#engine .dia').scrollIntoView({ block: 'start' });
  };

  /* 2. rent week: the jar at the end of each day, chores only */
  const week = [
    ['Everybody is charming.'],
    ['The first rota. The first excuse.'],
    ['One raccoon works. One naps.'],
    ['New trainers appear. Nobody asks.'],
    ['The evening card mentions rent.'],
    ['Everybody counts. Nobody blinks.'],
  ];
  $('#jar').innerHTML =
    `<p class="d-due"><b>Rent, 1,200</b></p><ol class="d-days">${week.map(([t], i) => `<li style="--v:${250 + 90 * (i + 1)}"><div class="d-col"><span class="d-bar"><b>${250 + 90 * (i + 1)}</b>${i ? '' : '<small>250 to start</small>'}</span></div><div class="d-cap"><h3>Day ${i + 1}</h3><p>${t}</p></div></li>`).join('')}<li class="d-knock" style="--v:1200"><div class="d-col"><i class="d-hall"></i>${pal('landlord')}</div><div class="d-cap"><h3>Day 7</h3><p>He takes 1,200, or he adds a 180 late fee.</p></div></li></ol>
<p class="d-note d-win"><b>Chores plus two good jobs a day:</b> covered on day three.</p><p class="d-note d-short"><b>410</b> short</p>`;
  wire('jar', (root) => {
    const cs = $$('.d-days .d-col', root).map((x) => box(x, root)),
      up = !narrow(),
      top = 1400,
      pt = (i, v) =>
        up ? [cs[i].cx, cs[i].b - (cs[i].h * v) / top] : [cs[i].x + (cs[i].w * v) / top, cs[i].cy];
    const a = pt(0, 1200),
      s = pt(5, 790),
      t = pt(5, 1200),
      best = [pt(0, 600), pt(1, 950), pt(2, 1300)],
      o = [],
      win = $('.d-win', root),
      short = $('.d-short', root),
      door = box($('.d-knock', root), root);
    const st = up
        ? [cs[0].x, cs[0].b - (cs[0].h * 250) / top]
        : [cs[0].x + (cs[0].w * 250) / top, cs[0].y],
      bx = cs[5].x + 16;
    if (up) {
      win.style.cssText = `left:${best[2][0] + 30}px;top:${best[2][1] - win.offsetHeight / 2}px`;
      short.style.cssText = `left:${bx + 20}px;top:${(s[1] + t[1]) / 2 - short.offsetHeight / 2}px`;
      $('.d-due', root).style.top = `${a[1] - 34}px`;
    } else win.style.cssText = short.style.cssText = $('.d-due', root).style.cssText = '';
    if (up)
      o.push(
        { d: `M0,${a[1]}H${cs[5].x - 6}`, c: 'rent', n: 0 },
        { d: `M${cs[5].x - 6},${a[1]}H${door.x + 6}`, c: 'rent lit', n: 4 },
      );
    else
      o.push(
        { d: `M${a[0]},${cs[0].y - 3}V${cs[4].b + 44}`, c: 'rent', n: 0 },
        { d: `M${a[0]},${cs[5].y - 10}V${cs[5].b + 10}`, c: 'rent lit', n: 4 },
      );
    const v = [340, 430, 520];
    (up
      ? [`M${st}L${best.join('L')}`]
      : best.map((p, i) => `M${pt(i, v[i])[0] + 12},${p[1]}H${p[0]}`)
    ).forEach((line) =>
      o.push(
        { d: line, c: 'case', n: 4 },
        { d: line, c: 'gold', n: 4, ...(up ? { go: 4, r: 8 } : {}) },
      ),
    );
    best.forEach((p, i) =>
      o.push(
        { d: `M${p[0]},${p[1]}h.01`, c: 'case pin' + (i === 2 ? ' big' : ''), n: 5 + i, head: 1 },
        { d: `M${p[0]},${p[1]}h.01`, c: 'gold pin' + (i === 2 ? ' big' : ''), n: 5 + i, head: 1 },
      ),
    );
    if (up)
      o.push({
        d: `M${bx},${s[1] - 8}V${t[1] + 12}M${bx - 8},${s[1] - 8}h16M${bx - 8},${t[1] + 12}h16`,
        c: 'gap',
        n: 7,
      });
    return o;
  });
  $('#mood').innerHTML = [
    ['kind', 100, 'He lets you in. He nearly smiles.'],
    ['looks', 75, 'One rent missed. He leaves a note.'],
    ['reads', 50, 'Two missed. He serves the notice himself.'],
    ['stamps', 25, 'Three missed. This is the final warning.'],
  ]
    .map(
      ([f, n, t]) =>
        `<li style="--v:${n}"><img src="img/${f}.webp" alt="" width="640" height="565" loading="lazy"><div><b>${n}</b><p>${t}</p><i></i></div></li>`,
    )
    .join('');

  /* 3. the growth loop */
  $('#orbit').innerHTML =
    `<i class="d-q"></i><i class="d-q"></i><i class="d-q"></i><i class="d-q"></i><div class="d-mid">${['gymbro', 'bosslady', 'billpayer'].map((c) => pal(c)).join('')}<p>The flat, one raccoon fuller</p></div><ol>${[
      [
        'freeloader-poked',
        'Something absurd happens',
        'In a flat, in front of witnesses.',
        'how long people stay',
      ],
      [
        'influencer',
        'Somebody sends it',
        'A clip or a link, with no explanation.',
        'how many invites go out',
      ],
      [
        'student',
        'A friend opens it',
        'They sign up and are in the flat.',
        'how many links are opened',
      ],
      [
        'nurse-poked',
        'They move in',
        'They bring one bag and a new problem.',
        'how many come back',
      ],
    ]
      .map(
        ([c, h, p, m], i) =>
          `<li class="d-n${i}"><span class="d-face">${pal(c)}</span><div><h3>${h}</h3><p>${p}</p><p class="d-count">We count ${m}</p></div></li>`,
      )
      .join('')}</ol>`;
  wire('orbit', (root, w, h) => {
    const f = $$('.d-face', root).map((x) => box(x, root)),
      o = [];
    if (narrow()) {
      const x = f[0].cx,
        g = w - 7,
        pts = [
          [x, f[3].b],
          [x, f[3].b + 44],
          [g, f[3].b + 44],
          [g, f[0].cy],
          [box($('.d-n0>div', root), root).r + 4, f[0].cy],
        ];
      for (let i = 0; i < 3; i++)
        o.push(
          { d: `M${x},${f[i].b + 6}V${f[i + 1].y - 10}`, n: i * 2 },
          { d: head(x, f[i + 1].y - 8, Math.PI / 2, 12), head: 1, n: i * 2 + 1 },
        );
      o.push(
        { d: bend(pts, 30), c: 'gold', go: 5, r: 9, n: 7 },
        { d: head(pts[4][0], pts[4][1], Math.PI, 13), c: 'gold', head: 1, n: 10 },
      );
      return o;
    }
    const m = { cx: w / 2, cy: h / 2 },
      R = Math.hypot(f[0].cx - w / 2, f[0].cy - h / 2),
      gap = (f[0].w / 2 + 16) / R,
      at = (a) => [m.cx + R * Math.cos(a), m.cy + R * Math.sin(a)];
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.75 + (i * Math.PI) / 2 + gap,
        b = a + Math.PI / 2 - 2 * gap,
        p = at(a),
        q = at(b),
        c = i === 3 ? 'gold' : '';
      if (c)
        o.push(
          { d: `M${p}A${R},${R} 0 0 1 ${q}`, c: 'case', n: i * 2 },
          { d: head(q[0], q[1], b + Math.PI / 2 + 0.05, 20), c: 'case', head: 1, n: i * 2 + 2 },
        );
      o.push(
        { d: `M${p}A${R},${R} 0 0 1 ${q}`, c, go: 4, r: 10, n: i * 2 },
        { d: head(q[0], q[1], b + Math.PI / 2 + 0.05, 20), c, head: 1, n: i * 2 + 2 },
      );
    }
    return o;
  });

  /* 4. how it is made: everything stands on the same two floors */
  const shot = (k, f, l) =>
    `<li class="d-${k}"><img src="img/${f}.webp" alt="" loading="lazy"><p>${l}</p></li>`;
  $('#plan').innerHTML =
    `<div class="d-above"><div class="d-yours"><ul class="d-glass">${shot('up', 'up-flat', 'Phone, upright')}${shot('side', 'sd-flat', 'Phone, sideways')}${shot('tab', 'g-tablet', 'Tablet')}${shot('comp', 'g-computer', 'Computer')}</ul><h3>One game, every screen</h3></div>
<div class="d-who d-a">${pal('freeloader')}</div><div class="d-talk"><p class="d-ask">“I am taking the last sausage.”</p><p class="d-rule">“It went at nine. Put the fork down.”</p></div><div class="d-who d-b">${pal('bosslady')}</div>
<div class="d-serve"><h3>The multiplayer server</h3><p>It checks every request against the rules, then tells the whole flat what happened. Built. Not yet open to the public.</p></div></div>
<div class="d-rules"><h3>One set of rules</h3><p>How a raccoon walks, sits, pays and argues. Written once, used on both sides.</p></div>
<div class="d-stock"><div><h3>One library of things</h3><p>Raccoons, sofas, jokes and jobs are entries on a list, not new programming.</p></div>
<dl><div><dt>20</dt><dd>raccoons</dd></div><div><dt>549</dt><dd>goods</dd></div><div><dt>84</dt><dd>actions</dd></div><div><dt>18</dt><dd>comic scenes</dd></div></dl>
<div><h3>Why that stays cheap</h3><p>Add a sofa once and it is in every flat, on every screen, solo or together.</p></div></div>`;
  wire('plan', (root, w) => {
    const a = box($('.d-who.d-a img', root), root),
      b = box($('.d-who.d-b img', root), root),
      q = box($('.d-ask', root), root),
      r = box($('.d-rule', root), root),
      R = box($('.d-rules', root), root),
      S = box($('.d-stock', root), root),
      o = [];
    ((y1 = q.b + 14), (y2 = r.y - 14), (l = q.x - 4), (m = q.r + 4));
    o.push(
      { d: `M${l},${y1}H${m}`, go: 3, n: 2 },
      { d: head(m, y1, 0, 15), head: 1, n: 4 },
      { d: `M${m},${y2}H${l}`, go: 3, n: 5 },
      { d: head(l, y2, Math.PI, 15), head: 1, n: 7 },
    );
    return o;
  });

  /* 5. milestones: four phases, and where each payment falls */
  const months = ['Jan', 'Feb', 'Mar', 'Later'];
  $('#doors').innerHTML = [
    [
      'student',
      'Complete the core',
      'To the end of January',
      [0],
      '<b>First payment</b> starts phase one',
      'The flat finished, live multiplayer switched on, launch events in place.',
      'Move in with three friends. Eat somebody’s breakfast.',
    ],
    [
      'gymbro',
      'Polish',
      'January to February',
      [0, 1],
      '<b>Second payment</b> once you have played phase one',
      'Tuned for real phones, with the first players in. Trailer and creators’ kit ready.',
      'Open it on an old phone. Read what players said.',
    ],
    [
      'rider',
      'Launch',
      'February to March 2027',
      [1, 2],
      '<b>Third payment</b> once you have played phase two',
      'A locked release, launch week and open community channels.',
      'Send the link to a friend. Say nothing. Watch.',
    ],
    [
      'techbro',
      'Learn and update',
      'From launch onwards',
      [2, 3],
      '<b>No new payment.</b> We read the numbers, then decide together',
      'Visits, returns and invites measured, and updates built on them.',
      'Read the numbers we read. Play the update they led to.',
    ],
  ]
    .map(
      ([c, h, w, on, p, g, k]) =>
        `<li><p class="v-pay">${p}</p><div class="v-who"><div><h3>${h}</h3><p>${w}</p></div>${pal(c)}</div><p class="v-cal" aria-hidden="true">${months.map((m, i) => `<span${on.includes(i) ? ' class="v-on"' : ''}>${m}</span>`).join('')}</p><div class="v-do"><h4>What you get</h4><p>${g}</p></div><div class="v-do"><h4>How you check it</h4><p>${k}</p></div></li>`,
    )
    .join('');

  /* 6. where the money goes */
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US'),
    cents = (n) =>
      '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    num = (n) => Math.round(n).toLocaleString('en-US');
  const split = [
    [50, 'Marketing and finding players', 'Adverts, creators, press and launch week.'],
    [25, 'Finishing the game', 'The flat, live multiplayer, phone speed.'],
    [10, 'Servers and tools', 'Hosting that keeps every flat open.'],
    [10, 'Films and community', 'Trailers, a creators’ kit, community channels.'],
    [5, 'Reserve', 'For what nobody planned.'],
  ];
  $('#crew').innerHTML = ['influencer', 'rider', 'gymbro', 'banker'].map((c) => pal(c)).join('');
  $('#bar').innerHTML = split.map(([p]) => `<span style="--p:${p}">${p}%</span>`).join('');
  $('#uses').innerHTML = split
    .map(
      ([p, h, d]) =>
        `<li><h3><i>${p}%</i> ${h}</h3><p class="v-for">${d}</p><p class="v-sum"><small>Of $100,000</small>${usd(1e3 * p)}</p><p class="v-sum"><small>Of $150,000</small>${usd(1.5e3 * p)}</p></li>`,
    )
    .join('');

  /* 7. the sum: every figure is worked out here from the inputs, nowhere else */
  const model = ({ put, cost, k, buy, spend }) => {
    const ads = put * 0.5,
      brought = ads / cost,
      all = brought / (1 - k),
      buyers = (all * buy) / 100,
      each = (buy / 100) * spend,
      back = all * each,
      need = Math.ceil(put / each - 1e-6);
    return { ads, brought, all, buyers, each, back, need, cover: back / put };
  };
  /* what each number would have to be, on its own, for the money back to meet the money put in */
  const levers = (v) => {
    const m = model(v);
    return {
      cost: v.cost * m.cover,
      k: 1 - (m.brought * m.each) / v.put,
      buy: v.buy / m.cover,
      spend: v.spend / m.cover,
    };
  };
  const dials = [
    ['put', 'Invested', 100000, 150000, 5000, 100000, usd],
    ['cost', 'Cost per player', 0.1, 3, 0.05, 0.5, cents],
    ['k', 'Friends each brings who stay', 0, 0.6, 0.05, 0.2, (v) => v.toFixed(2)],
    ['buy', 'Players who buy', 0.5, 10, 0.5, 3, (v) => v + '%'],
    ['spend', 'A buyer spends in all', 1, 40, 1, 15, usd],
  ];
  const now = Object.fromEntries(dials.map((d) => [d[0], d[5]]));
  const dial = (id) => {
    const [k, l, a, b, s, v] = dials.find((d) => d[0] === id);
    return `<label class="d-dial2"><span>${l}</span><output data-o="${k}"></output>${pdf ? '' : `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${v}">`}</label>`;
  };
  $('#sum').innerHTML =
    `<ol class="v-steps"><li><h3>Money to players</h3><p class="v-big" data-r="all"></p><p class="v-how" data-w="all"></p><div class="v-dials">${dial('put')}${dial('cost')}${dial('k')}</div></li>
<li><h3>Players to buyers</h3><p class="v-big" data-r="buyers"></p><p class="v-how" data-w="buyers"></p><div class="v-dials">${dial('buy')}</div></li>
<li><h3>Buyers to income</h3><p class="v-big" data-r="back"></p><p class="v-how" data-w="back"></p><div class="v-dials">${dial('spend')}</div></li></ol>
<div class="v-even"><div><h3 class="v-need"></h3><div class="v-line"><p class="v-here"></p><div class="v-track"><i></i><b></b></div><p class="v-goal"></p></div><p class="v-verdict" aria-live="polite"></p></div>
<div><h3 class="v-if"></h3><ul class="v-levers"></ul><p class="v-out">Left out: store fees, tax, running costs, and press that brings nobody. Each raises the number of players needed.</p></div></div>`;
  const line = $('.v-line');
  const sums = () => {
    const m = model(now);
    dials.forEach(([k, , a, b, , , f]) => {
      $$(`[data-o="${k}"]`).forEach((o) => (o.textContent = f(now[k])));
      $$(`[data-k="${k}"]`).forEach((i) => {
        i.value = now[k];
        i.style.setProperty('--at', (now[k] - a) / (b - a));
        i.setAttribute('aria-valuetext', f(now[k]));
      });
    });
    const r = (k, a, b) => {
      const big = $(`[data-r="${k}"]`);
      big.textContent = a;
      big.style.setProperty('--fit', a.length > 7 ? 6.3 / a.length : 1);
      $(`[data-w="${k}"]`).textContent = b;
    };
    r(
      'all',
      num(m.all),
      `players. ${usd(m.ads)} of marketing brings ${num(m.brought)}, and their friends bring the rest.`,
    );
    r('buyers', num(m.buyers), `buyers. That is ${now.buy}% of players.`);
    r('back', usd(m.back), `income. That is ${usd(now.spend)} from each buyer.`);
    if (now.k === 0) $('[data-w="all"]').textContent = `players, from ${usd(m.ads)} of marketing.`;
    const W = line.offsetWidth,
      X = Math.max(m.need, m.all) * 1.12,
      x = (v) => (v / X) * W,
      at = (c, s, v) => {
        const e = $(c);
        e.textContent = s;
        e.style.left = Math.max(0, Math.min(W - e.offsetWidth, x(v) - e.offsetWidth / 2)) + 'px';
      };
    line.style.setProperty('--all', m.all / X);
    line.style.setProperty('--need', m.need / X);
    at('.v-here', `${num(m.all)} players in this example`, m.all);
    at('.v-goal', `Break-even: ${num(m.need)}`, m.need);
    const pays = m.back >= now.put - 1e-6,
      L = levers(now),
      up = (n, d) => Math.ceil(n * d - 1e-6) / d,
      dn = (n, d) => Math.floor(n * d + 1e-6) / d;
    $('.v-need').textContent = `To earn back ${usd(now.put)} it takes ${num(m.need)} players.`;
    $('.v-verdict').textContent = pays
      ? `At these values it pays for itself: ${usd(m.back)} back for ${usd(now.put)} put in.`
      : `At these values it does not pay for itself: ${usd(m.back)} back for ${usd(now.put)} put in.`;
    $('.v-levers').innerHTML = [
      ['cost', 'Cost per player, at most', L.cost < 0.01 ? 'under $0.01' : cents(dn(L.cost, 100))],
      ['k', 'Friends each brings, at least', up(L.k, 100).toFixed(2)],
      ['buy', 'Players who buy, at least', up(L.buy, 100) + '%'],
      ['spend', 'A buyer spends, at least', cents(up(L.spend, 100))],
    ]
      .map(([k, l, s]) => {
        const d = dials.find((x) => x[0] === k),
          v = L[k],
          low = v < d[2] - 1e-9,
          high = v > d[3] + 1e-9;
        const free = pays && (k === 'cost' ? high : low),
          no = !pays && (k === 'cost' ? low : high);
        return `<li class="${free || no ? 'v-no' : ''}"><span>${l}</span><b>${free ? 'anywhere here' : no ? ((k === 'buy' && v > 100) || (k === 'k' && v >= 0.995) ? 'cannot do it alone' : `off the slider: ${s}`) : s}</b></li>`;
      })
      .join('');
    const no = $$('.v-levers .v-no').length;
    $('.v-if').textContent = pays
      ? 'It still would, if one of these alone moved to:'
      : no === 4
        ? 'No single slider closes the gap:'
        : no
          ? 'To close the gap, changing one at a time:'
          : 'Any one of these alone closes the gap:';
  };
  document.addEventListener('input', (e) => {
    const k = e.target.dataset?.k;
    if (k) {
      now[k] = +e.target.value;
      sums();
    }
  });
  new ResizeObserver(sums).observe(line);
  document.fonts?.ready.then(sums);
  sums();
  window.pitchModel = model;
  window.pitchLevers = levers;

  tell();
}

{
  /* The household's grudges, drawn over their heads; one tap shows one raccoon's own. */
  const sec = document.getElementById('rivals');
  if (sec) {
    try {
      const net = sec.querySelector('.net'),
        svg = net.querySelector('svg'),
        tags = net.querySelector('.tags');
      const who = [...net.querySelectorAll('.folk button')],
        at = (id) => who.findIndex((b) => b.dataset.w === id);
      const pairs = [...sec.querySelectorAll('.pairs li')].map((l) => ({
        a: at(l.dataset.a),
        b: at(l.dataset.b),
        t: l.querySelector('p').firstChild.textContent,
      }));
      const ends = {};
      pairs.forEach((p, i) => {
        (ends[p.a] = ends[p.a] || []).push([i, p.b - p.a]);
        (ends[p.b] = ends[p.b] || []).push([i, p.a - p.b]);
      });
      /* at one head, the lines going left stand left, and the longer reach stands inside */
      const side = (n, i) => {
        const e = ends[n]
            .slice()
            .sort(
              (x, y) => Math.sign(x[1]) - Math.sign(y[1]) || (x[1] < 0 ? x[1] - y[1] : x[1] - y[1]),
            ),
          l = e.filter((x) => x[1] < 0).sort((x, y) => Math.abs(x[1]) - Math.abs(y[1])),
          r = e.filter((x) => x[1] > 0).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])),
          o = [...l, ...r];
        return o.findIndex((x) => x[0] === i) - (o.length - 1) / 2;
      };
      tags.innerHTML = pairs.map((p) => `<p>${p.t}</p>`).join('');
      const draw = () => {
        const W = net.clientWidth,
          H = net.clientHeight;
        if (!W) return;
        const u = Math.min(innerWidth / 100, innerHeight * 0.016),
          x = who.map((b) => b.offsetParent.offsetLeft + b.offsetWidth / 2),
          foot = H - 28.3 * u,
          r = 1.6 * u;
        svg.innerHTML = pairs
          .map((p, i) => {
            const x1 = x[p.a] + side(p.a, i) * 2.1 * u,
              x2 = x[p.b] + side(p.b, i) * 2.1 * u,
              top = p.b - p.a > 1 ? H - 44 * u : H - 33 * u;
            const m = tags.children[i];
            m.style.left = (x1 + x2) / 2 + 'px';
            m.style.bottom = H - top + 0.9 * u + 'px';
            m.style.width = (p.b - p.a > 1 ? 10 : Math.min(13, (x2 - x1) / u + 2.6)) * u + 'px';
            return `<g><path d="M${x1} ${foot}V${top + r}Q${x1} ${top} ${x1 + r} ${top}H${x2 - r}Q${x2} ${top} ${x2} ${top + r}V${foot}"/><circle cx="${x1}" cy="${foot}" r="7"/><circle cx="${x2}" cy="${foot}" r="7"/></g>`;
          })
          .join('');
      };
      draw();
      new ResizeObserver(draw).observe(net);
      addEventListener('resize', draw);
      if (document.fonts) document.fonts.ready.then(draw);
      let on = -1;
      net.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        const k = b ? who.indexOf(b) : -1;
        on = k === on ? -1 : k;
        who.forEach((x, i) => {
          x.setAttribute('aria-pressed', i === on);
          const near =
            on < 0 ||
            i === on ||
            pairs.some((p) => (p.a === on && p.b === i) || (p.b === on && p.a === i));
          x.classList.toggle('no', !near);
        });
        pairs.forEach((p, i) => {
          const n = on >= 0 && p.a !== on && p.b !== on;
          svg.children[i].querySelectorAll('*').forEach((q) => q.classList.toggle('no', n));
          tags.children[i].classList.toggle('no', n);
        });
      });
    } catch (e) {}
  }
}

{
  const box = document.getElementById('answers');
  if (box) {
    const all = [...box.querySelectorAll('.b-qa>li')],
      wide = matchMedia('(min-width:901px)');
    const set = (li, on) => {
      li.classList.toggle('open', on);
      li.querySelector('button').setAttribute('aria-expanded', String(on));
    };
    all.forEach((li) =>
      li.querySelector('button').addEventListener('click', () => {
        const was = li.classList.contains('open');
        all.forEach((o) => set(o, o === li && (wide.matches || !was)));
      }),
    );
    wide.addEventListener('change', () => {
      if (wide.matches && !all.some((l) => l.classList.contains('open'))) set(all[0], true);
    });
  }
}

{
}
{
}
{
  /* The board's letters turn into place once; the last row never makes up its mind. */
  const sec = document.getElementById('line');
  if (
    sec &&
    !document.documentElement.classList.contains('pdf') &&
    !matchMedia('(prefers-reduced-motion:reduce)').matches
  ) {
    try {
      const L = 'ABCDEFGHIKLMNOPRSTUWY',
        any = () => L[(Math.random() * L.length) | 0];
      const turn = (i, t) => {
        i.textContent = t;
        i.classList.remove('tick');
        void i.offsetWidth;
        i.classList.add('tick');
      };
      const set = [...sec.querySelectorAll('.board li')].flatMap((li, r) =>
        [...li.querySelectorAll('.fl:not(.ns) i:not(.sp)')].map((i, k) => ({
          i,
          t: i.textContent,
          at: (r * 3 + k * 0.55 + 4) | 0,
        })),
      );
      const odd = [...sec.querySelectorAll('.ns .hf')];
      let done = 0,
        timer = 0,
        seen = false;
      const settle = () => {
        let n = 0;
        const go = () => {
          n++;
          let left = 0;
          set.forEach((x) => {
            if (n < x.at) {
              left++;
              if ((n + x.at) % 2 === 0) x.i.textContent = any();
            } else if (!x.ok) {
              x.ok = 1;
              turn(x.i, x.t);
            }
          });
          if (left && n < 60) setTimeout(go, 70);
          else
            set.forEach((x) => {
              x.i.textContent = x.t;
            });
        };
        go();
      };
      const waver = () => {
        const i = odd[(Math.random() * odd.length) | 0];
        i.dataset[done++ % 2 ? 'a' : 'b'] = any();
      };
      new IntersectionObserver(
        (es) => {
          const on = es.some((e) => e.isIntersecting);
          if (on && !seen) {
            seen = true;
            setTimeout(settle, 350);
          }
          clearInterval(timer);
          if (on) timer = setInterval(waver, 260);
        },
        { threshold: 0.12 },
      ).observe(sec.querySelector('.board'));
    } catch (e) {}
  }
}
