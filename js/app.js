/*!
 * app.js — 별빛연구소 · 밤의 점사
 * 타로 3장 · 2027 사주 · 2인 궁합. 계산과 렌더링은 모두 브라우저 안에서 끝난다.
 */
(function () {
  'use strict';

  var M = window.Manseryeok;
  var TAROT = window.TAROT;
  var F = window.FORTUNE2027;
  var CTA = 'https://litt.ly/6park9_';

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ═══════════════ 공통 ═══════════════ */

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* 카드 섞기용 난수 — 브라우저 난수원이 있으면 그걸 쓴다(같은 덱이 반복되지 않게). */
  function rnd() {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] / 4294967296;
    }
    return Math.random();
  }

  function fillSelect(el, from, to, placeholder, pad) {
    var html = '';
    if (placeholder) html += '<option value="" selected disabled>' + placeholder + '</option>';
    for (var i = from; i <= to; i++) {
      var label = pad && i < 10 ? '0' + i : String(i);
      html += '<option value="' + i + '">' + label + '</option>';
    }
    el.innerHTML = html;
  }

  function fillDays(yearEl, monthEl, dayEl, lunar) {
    if (!yearEl.value || !monthEl.value) return;
    var y = Number(yearEl.value);
    var m = Number(monthEl.value);
    var max = 31;
    try {
      max = lunar ? M.lunarMonthDays(y, m, false) : M.solarMonthDays(y, m);
    } catch (e) { max = 31; }
    var keep = dayEl.value;
    var html = '<option value="" selected disabled>일</option>';
    for (var d = 1; d <= max; d++) html += '<option value="' + d + '">' + d + '</option>';
    dayEl.innerHTML = html;
    if (keep && Number(keep) <= max) dayEl.value = keep;
  }

  /* ═══════════════ 도입부 ═══════════════ */

  var intro = $('intro');
  var app = $('app');

  function openDoor() {
    intro.classList.add('is-gone');
    app.hidden = false;
    try { sessionStorage.setItem('byeolbit-entered', '1'); } catch (e) { /* 저장 못 해도 진행 */ }
    window.setTimeout(function () { intro.hidden = true; }, 720);
    window.scrollTo(0, 0);
  }

  $('enterBtn').addEventListener('click', openDoor);

  try {
    if (sessionStorage.getItem('byeolbit-entered') === '1') {
      intro.hidden = true;
      app.hidden = false;
    }
  } catch (e) { /* noop */ }

  /* ═══════════════ 탭 ═══════════════ */

  var TABS = ['tarot', 'saju', 'gunghap'];

  function showTab(name) {
    if (TABS.indexOf(name) < 0) name = 'tarot';
    TABS.forEach(function (t) {
      $('tab-' + t).hidden = t !== name;
    });
    $$('.tabbtn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* noop */ }
    window.scrollTo(0, 0);
    if (name === 'tarot' && !tarotState.cards.length) newTarotReading();
  }

  $$('.tabbtn').forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); });
  });

  window.addEventListener('hashchange', function () {
    var t = (location.hash || '').replace('#', '');
    if (TABS.indexOf(t) >= 0) showTab(t);
  });

  /* ═══════════════ 안내 시트 ═══════════════ */

  var sheet = $('aboutSheet');
  $('aboutBtn').addEventListener('click', function () { sheet.hidden = false; });
  $('aboutClose').addEventListener('click', function () { sheet.hidden = true; });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) sheet.hidden = true;
  });

  /* ═══════════════ 탭 1 · 타로 ═══════════════ */

  var tarotState = { cat: 'money', cards: [], flipped: 0 };

  function renderCats() {
    var box = $('tarotCats');
    box.innerHTML = TAROT.categories.map(function (c) {
      return '<button type="button" class="chip' + (c.id === tarotState.cat ? ' is-on' : '') + '" data-cat="' + c.id + '" role="tab" aria-selected="' + (c.id === tarotState.cat) + '">'
        + '<span class="chip-ico" aria-hidden="true">' + c.icon + '</span>' + c.label + '</button>';
    }).join('');
    $$('.chip', box).forEach(function (b) {
      b.addEventListener('click', function () {
        if (tarotState.cat === b.getAttribute('data-cat')) return;
        tarotState.cat = b.getAttribute('data-cat');
        renderCats();
        var cat = TAROT.categories.filter(function (c) { return c.id === tarotState.cat; })[0];
        $('tarotWhisper').textContent = cat.whisper;
        newTarotReading();
      });
    });
  }

  function newTarotReading() {
    var deck = TAROT.cards.slice();
    // 섞기
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    tarotState.cards = deck.slice(0, 3).map(function (card) {
      return { card: card, rev: rnd() < 0.36 };
    });
    tarotState.flipped = 0;
    $('tarotReading').hidden = true;
    $('tarotHint').textContent = '카드를 한 장씩 눌러라. 손이 먼저 가는 카드가 있다.';
    renderDeck();
  }

  function renderDeck() {
    var deck = $('tarotDeck');
    deck.innerHTML = '';
    tarotState.cards.forEach(function (item, idx) {
      var pos = TAROT.positions[idx];
      var c = item.card;
      var slot = document.createElement('div');
      slot.className = 'tslot';
      slot.innerHTML = '<div class="tcard" data-i="' + idx + '" role="button" tabindex="0" aria-label="' + pos.label + ' 자리 카드 뒤집기">'
        + '<div class="tcard-inner">'
        + '<div class="tface tface-back"></div>'
        + '<div class="tface tface-front' + (item.rev ? ' is-rev' : '') + '">'
        + '<span class="card-roman">' + c.roman + '</span>'
        + '<span class="card-glyph" aria-hidden="true">' + c.glyph + '</span>'
        + '<span class="card-name">' + c.name + '</span>'
        + '<span class="card-orient' + (item.rev ? ' is-rev' : '') + '">' + (item.rev ? '역방향' : '정방향') + '</span>'
        + '</div></div></div>'
        + '<p class="tcard-slot"><b>' + pos.label + '</b>' + pos.sub + '</p>';
      deck.appendChild(slot);

      var cardEl = slot.querySelector('.tcard');
      var flip = function () { flipCard(idx, cardEl); };
      cardEl.addEventListener('click', flip);
      cardEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
      });
    });
  }

  function flipCard(idx, el) {
    if (el.classList.contains('is-flipped')) return;
    el.classList.add('is-flipped');
    el.setAttribute('aria-pressed', 'true');
    tarotState.flipped++;
    var left = 3 - tarotState.flipped;
    if (left > 0) {
      $('tarotHint').textContent = left === 1 ? '마지막 한 장이 남았다. 숨을 한 번 쉬어라.' : '한 장 남았다. 이 장이 제일 늦게 뒤집힌다.';
    } else {
      $('tarotHint').textContent = '세 장이 모두 뒤집혔다. 읽어보마.';
      window.setTimeout(showTarotReading, 900);
    }
  }

  function tarotRef(item) {
    return item.rev ? item.card.rev : item.card.up;
  }

  function showTarotReading() {
    var cat = TAROT.categories.filter(function (c) { return c.id === tarotState.cat; })[0];
    var now = tarotState.cards[0];
    var block = tarotState.cards[1];
    var adv = tarotState.cards[2];
    var nowR = tarotRef(now);
    var blockR = tarotRef(block);
    var advR = tarotRef(adv);

    var blocks = [
      {
        pos: '현재', name: now.card.name + (now.rev ? ' · 역방향' : ' · 정방향'),
        key: nowR.k, text: nowR.t, ctx: now.card.ctx ? now.card.ctx[cat.id] : now.card[cat.id]
      },
      {
        pos: '장애물', name: block.card.name + (block.rev ? ' · 역방향' : ' · 정방향'),
        key: (block.rev ? '뒤집힌 ' : '') + '‘' + blockR.k + '’의 그늘',
        text: block.card.obs[block.rev ? 'rev' : 'up'],
        ctx: block.card[cat.id]
      },
      {
        pos: '조언', name: adv.card.name + (adv.rev ? ' · 역방향' : ' · 정방향'),
        key: advR.k, text: advR.t, ctx: adv.card[cat.id]
      }
    ];

    $('tarotReadingTitle').textContent = cat.label + ' · 세 장이 말하는 것';
    $('tarotSummary').textContent = '세 장이 이렇게 이어진다 — ‘' + nowR.k + '’ → ‘' + blockR.k + '’ → ‘' + advR.k + '’. ' + adv.card[cat.id];

    $('tarotCardsReading').innerHTML = blocks.map(function (b) {
      return '<article class="rcard">'
        + '<div class="rcard-top"><span class="rcard-pos">' + b.pos + '</span><span class="rcard-name">' + b.name + '</span></div>'
        + '<p class="rcard-key">' + b.key + '</p>'
        + '<p class="rcard-text">' + b.text + '</p>'
        + '<p class="rcard-ctx">' + (b.ctx || '') + '</p>'
        + '</article>';
    }).join('');

    var items = [
      ['네가 이미 마음속으로 정리한 그 사람', '다음 달'],
      ['돈이 새는 정확한 구멍 세 곳', '이번 달'],
      ['끊어야 할 관계와 붙잡아야 할 사람', '3개월 안'],
      ['카드가 가리킨 단 한 번의 기회', '날짜 포함'],
      ['그때 네가 하면 안 되는 말', '한 문장']
    ];
    buildLocked($('tarotLocked'), {
      title: '이 세 장은 시작일 뿐이다',
      sub: '방금 뒤집힌 카드가 가리키는 그 사람, 그 달, 네가 하면 안 되는 한마디까지는 여기서 다 못 풀어. 세 장 뒤에 깔린 두 장이 진짜다. 궁금하면 열어봐.',
      items: items
    });

    $('tarotSave').hidden = false;
    $('tarotReading').hidden = false;
    $('tarotReading').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('tarotSave').addEventListener('click', function () {
    if (!tarotState.cards.length) return;
    var cat = TAROT.categories.filter(function (c) { return c.id === tarotState.cat; })[0];
    var lines = tarotState.cards.map(function (item, i) {
      var r = tarotRef(item);
      return TAROT.positions[i].label + ' · ' + item.card.name + (item.rev ? '(역)' : '') + ' — ' + r.k;
    });
    lines.push('—');
    lines.push($('tarotSummary').textContent);
    var btn = this;
    btn.disabled = true;
    window.ShareCard.download({
      kind: 'tarot',
      title: cat.label + ' · 세 장',
      subtitle: '별빛연구소 밤의 점사',
      lines: lines
    }).then(function () {
      btn.textContent = '이미지를 저장했다';
      window.setTimeout(function () { btn.textContent = '결과 이미지 저장'; btn.disabled = false; }, 2200);
    }).catch(function () {
      btn.textContent = '저장이 막혔다 · 길게 눌러 캡처해라';
      btn.disabled = false;
    });
  });

  /* ═══════════════ 잠금 영역 ═══════════════ */

  function buildLocked(target, opt) {
    target.innerHTML = '<div class="locked">'
      + '<span class="lock-tag">🔒 잠긴 페이지</span>'
      + '<h4>' + opt.title + '</h4>'
      + '<p class="lock-sub">' + opt.sub + '</p>'
      + '<div class="lock-preview"><ul>'
      + opt.items.map(function (it) {
        return '<li><span>' + it[0] + '</span><span>' + it[1] + '</span></li>';
      }).join('')
      + '</ul><div class="lock-fade"><span>✦</span></div></div>'
      + '<p class="lock-price">14쪽 PDF 리포트 · <b>10,900원~</b></p>'
      + '<a class="btn-primary lock-cta" href="' + CTA + '" target="_blank" rel="noopener">리틀리에서 풀버전 신청하기</a>'
      + '<p class="lock-fine">결제 후 1시간 이내 발송 · 오락 목적의 콘텐츠입니다<br>오늘의 점사는 여기까지. 나머지는 네가 살아라.</p>'
      + '</div>';
  }

  /* ═══════════════ 탭 2 · 사주 ═══════════════ */

  var sajuState = { calendar: 'solar', gender: 'male', result: null };

  fillSelect($('sajuYear'), 1930, 2026, '해');
  fillSelect($('sajuMonth'), 1, 12, '달', true);
  $('sajuDay').innerHTML = '<option value="" selected disabled>일</option>';

  var HOUR_OPTIONS = ['모름 (시간을 모르겠다)'].concat(M.HOUR_BANDS.map(function (b) {
    return b.label + ' · ' + b.range;
  }));
  $('sajuTime').innerHTML = HOUR_OPTIONS.map(function (label, i) {
    return '<option value="' + i + '">' + label + '</option>';
  }).join('');

  function hourFromBand(band) {
    var branch = band - 1;        // 0번은 '모름', 1번부터 자시
    if (branch <= 0) return 0;    // 자시 → 00:00 (자시 가지)
    return branch * 2 - 1;        // 축시 01:00, 인시 03:00 ...
  }

  $('sajuYear').addEventListener('change', function () { fillDays($('sajuYear'), $('sajuMonth'), $('sajuDay'), sajuState.calendar === 'lunar'); });
  $('sajuMonth').addEventListener('change', function () { fillDays($('sajuYear'), $('sajuMonth'), $('sajuDay'), sajuState.calendar === 'lunar'); });

  $$('#sajuCalendar .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      sajuState.calendar = b.getAttribute('data-cal');
      $$('#sajuCalendar .seg-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      $('sajuLeapWrap').hidden = sajuState.calendar !== 'lunar';
      $('sajuDay').innerHTML = '<option value="" selected disabled>일</option>';
    });
  });

  $$('#sajuGender .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      sajuState.gender = b.getAttribute('data-gender');
      $$('#sajuGender .seg-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    });
  });

  $('sajuForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('sajuError');
    var y = Number($('sajuYear').value);
    var m = Number($('sajuMonth').value);
    var d = Number($('sajuDay').value);
    if (!y || !m || !d) {
      err.textContent = '태어난 해·달·날을 모두 골라라. 그게 없으면 아무것도 못 본다.';
      err.hidden = false;
      return;
    }
    err.hidden = true;

    var band = Number($('sajuTime').value);
    var unknown = band === 0;

    var res;
    try {
      res = M.calculate({
        year: y, month: m, day: d,
        isLunar: sajuState.calendar === 'lunar',
        isLeapMonth: $('sajuLeap').checked,
        hour: unknown ? 0 : hourFromBand(band),
        minute: 0,
        hourUnknown: unknown,
        gender: sajuState.gender
      });
    } catch (ex) {
      err.textContent = '그 날짜는 달력에 없다. 다시 봐라. (' + (ex && ex.message ? ex.message : '날짜 오류') + ')';
      err.hidden = false;
      $('sajuResult').hidden = true;
      return;
    }
    sajuState.result = res;
    renderSaju(res, band, unknown);
  });

  function pillarHtml(label, p, empty) {
    if (!p) {
      return '<div class="pillar is-empty"><span class="pillar-label">' + label + '</span>'
        + '<span class="pillar-hanja">—</span><span class="pillar-ko">모름</span></div>';
    }
    return '<div class="pillar"><span class="pillar-label">' + label + '</span>'
      + '<span class="pillar-hanja"><span class="el-' + p.stemElement + '">' + p.stemHanja + '</span><span class="el-' + p.branchElement + '">' + p.branchHanja + '</span></span>'
      + '<span class="pillar-ko">' + p.stemKo + p.branchKo + '</span></div>';
  }

  function renderSaju(res, band, unknown) {
    var dm = res.dayMaster;
    var ym = F.YEAR;
    var prof = F.BY_ELEMENT[dm.element];

    $('sajuResultName').textContent = dm.title;
    $('sajuResultMeta').textContent = [
      (res.inputDate.isLunar ? '음력 ' : '양력 ') + res.inputDate.year + '년 ' + res.inputDate.month + '월 ' + res.inputDate.day + '일'
        + (res.inputDate.isLeapMonth ? ' (윤달)' : '')
        + (res.inputDate.isLunar ? ' → 양력 ' + res.solar.year + '.' + res.solar.month + '.' + res.solar.day : ''),
      unknown ? '태어난 시 모름' : M.HOUR_BANDS[band - 1].label + '(' + M.HOUR_BANDS[band - 1].range + ')',
      res.gender === 'male' ? '남' : '여',
      res.animal + '띠 · ' + ym.label + ' 기준'
    ].join('  ·  ');

    $('sajuPillars').innerHTML =
      pillarHtml('년주', res.pillars.year) +
      pillarHtml('월주', res.pillars.month) +
      pillarHtml('일주', res.pillars.day) +
      pillarHtml('시주', res.pillars.hour);

    // 오행 비율
    var total = res.charCount;
    var order = ['목', '화', '토', '금', '수'];
    var maxCount = Math.max.apply(null, order.map(function (e) { return res.elementCounts[e]; }));
    $('elementChart').innerHTML = order.map(function (e) {
      var n = res.elementCounts[e];
      var pct = Math.round((n / total) * 100);
      return '<div class="bar-row">'
        + '<span class="bar-name el-' + e + '">' + e + '</span>'
        + '<span class="bar-track"><span class="bar-fill b-' + e + '" data-w="' + pct + '"></span></span>'
        + '<span class="bar-val">' + n + ' · ' + pct + '%</span></div>';
    }).join('');

    window.setTimeout(function () {
      $$('#elementChart .bar-fill').forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
    }, 60);

    var missing = order.filter(function (e) { return res.elementCounts[e] === 0; });
    var strong = order.filter(function (e) { return res.elementCounts[e] === maxCount; });
    var note = (total === 8 ? '여덟 글자가 모두 채워졌다. ' : '여섯 글자만 채워졌다(시주 모름). ');
    note += strong.length > 1 ? strong.join('·') + ' 기운이 똑같이 강하다. ' : strong[0] + ' 기운이 가장 세다. ';
    note += missing.length
      ? missing.join('·') + ' 기운이 아예 비어 있다. 그 기운이 올해 네게 필요한 순간이 온다.'
      : '다섯 기운이 다 있다. 대신 어느 하나도 넘치지 않아, 스스로 밀어붙이는 힘이 약할 수 있다.';
    $('elementNote').textContent = note;

    // 일간 기질
    $('dayMasterBox').innerHTML = '<h4 class="panel-title">네 일간(日干)</h4>'
      + '<p class="daymaster-title">' + dm.title + '</p>'
      + '<p class="daymaster-key">' + dm.keyword + ' · ' + dm.yinYang + ' ' + dm.elementHanja + '(' + dm.element + ')</p>'
      + '<ul class="daymaster-lines">' + dm.lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>'
      + '<p class="dm-shadow">' + (F.STEM_SHADOW[dm.stem] || '') + '</p>';

    // 비어 있는 오행이 만드는 습관
    var voidEl = $('voidBox');
    if (missing.length) {
      voidEl.innerHTML = '<h4 class="panel-title">비어 있는 ' + missing[0] + ' 자리</h4>'
        + '<p class="void-line">' + (F.EMPTY_LINE[missing[0]] || '') + '</p>'
        + (missing.length > 1 ? '<p class="panel-note">' + missing.slice(1).join('·') + '도 함께 비어 있다. 그 자리는 평생 네가 남에게서 빌려 쓰는 몫이다.</p>' : '');
    } else {
      voidEl.innerHTML = '<h4 class="panel-title">비어 있는 자리가 없다는 것</h4>'
        + '<p class="void-line">' + F.EMPTY_LINE.none + '</p>';
    }

    // 2027
    $('saju2027').innerHTML = '<h4 class="panel-title">' + ym.label + ' · ' + ym.image + '</h4>'
      + '<p class="y2027-headline">' + prof.headline + '</p>'
      + '<div class="kw-row">' + prof.keyword.split(' · ').map(function (k) { return '<span class="kw">' + k + '</span>'; }).join('') + '</div>'
      + prof.paras.map(function (p) { return '<p class="para">' + p + '</p>'; }).join('')
      + '<div class="areas">'
      + '<div class="area"><b>돈</b><p>' + prof.money + '</p></div>'
      + '<div class="area"><b>일 · 사업</b><p>' + prof.work + '</p></div>'
      + '<div class="area"><b>사람</b><p>' + prof.relation + '</p></div>'
      + '</div>';

    // 월 맛보기
    var mh = F.MONTH_HINT[dm.element];
    $('sajuMonths').innerHTML =
      '<div class="month-line is-risk"><span class="month-tag">' + mh.risk + '</span><p>' + mh.riskLine + '</p></div>'
      + '<div class="month-line is-chance"><span class="month-tag">' + mh.chance + '</span><p>' + mh.chanceLine + '</p></div>';

    buildLocked($('sajuLocked'), {
      title: '위험한 달과, 판을 뒤집는 단 한 번의 달',
      sub: '네 사주에 숨겨진 진짜 위험한 달, 반대로 판을 뒤집을 귀인 시기, 그리고 열두 달을 하나씩 짚은 대운은 여기서 다 못 풀어. 궁금하면 열어봐.',
      items: [
        ['1월 ~ 4월 · 재물의 흐름', '주의'],
        ['5월 ~ 8월 · 사람과의 마찰', '경고'],
        ['9월 ~ 12월 · 판이 뒤집히는 달', '기회'],
        ['대운(大運)이 바뀌는 시기', '2028'],
        ['올해 피해야 할 계약', '1건']
      ]
    });

    $('sajuResult').hidden = false;
    $('sajuResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('sajuSave').addEventListener('click', function () {
    var res = sajuState.result;
    if (!res) return;
    var dm = res.dayMaster;
    var p = res.pillars;
    var pil = [p.year, p.month, p.day, p.hour].map(function (x) { return x ? x.stemKo + x.branchKo : '—'; }).join(' · ');
    var prof = F.BY_ELEMENT[dm.element];
    var btn = this;
    btn.disabled = true;
    window.ShareCard.download({
      kind: 'saju',
      title: dm.title,
      subtitle: F.YEAR.label + ' · ' + prof.headline,
      lines: [
        '사주 네 기둥 — ' + pil,
        '오행 — ' + ['목', '화', '토', '금', '수'].map(function (e) { return e + res.elementCounts[e]; }).join(' '),
        '—',
        prof.paras[0]
      ]
    }).then(function () {
      btn.textContent = '이미지를 저장했다';
      window.setTimeout(function () { btn.textContent = '결과 이미지 저장'; btn.disabled = false; }, 2200);
    }).catch(function () {
      btn.textContent = '저장이 막혔다 · 길게 눌러 캡처해라';
      btn.disabled = false;
    });
  });

  /* ═══════════════ 탭 3 · 궁합 ═══════════════ */

  var SHENG = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
  var KE = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };
  var YUKHAP = [['자', '축'], ['인', '해'], ['묘', '술'], ['진', '유'], ['사', '신'], ['오', '미']];
  var SAMHAP = [['신', '자', '진'], ['해', '묘', '미'], ['인', '오', '술'], ['사', '유', '축']];
  var CHUNG = [['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해']];
  var HYEONG = [['인', '사'], ['사', '신'], ['신', '인'], ['축', '술'], ['술', '미'], ['미', '축'], ['자', '묘'], ['묘', '자']];

  function pairIn(list, a, b) {
    return list.some(function (p) {
      return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)
        || (p.length === 3 && p.indexOf(a) >= 0 && p.indexOf(b) >= 0);
    });
  }

  function fillGhSelects(prefix) {
    fillSelect($(prefix + 'Y'), 1930, 2026, '해');
    fillSelect($(prefix + 'M'), 1, 12, '달', true);
    $(prefix + 'D').innerHTML = '<option value="" selected disabled>일</option>';
    $(prefix + 'Y').addEventListener('change', function () {
      fillDays($(prefix + 'Y'), $(prefix + 'M'), $(prefix + 'D'), $(prefix + 'Cal').value === 'lunar');
    });
    $(prefix + 'M').addEventListener('change', function () {
      fillDays($(prefix + 'Y'), $(prefix + 'M'), $(prefix + 'D'), $(prefix + 'Cal').value === 'lunar');
    });
    $(prefix + 'Cal').addEventListener('change', function () {
      $(prefix + 'D').innerHTML = '<option value="" selected disabled>일</option>';
    });
  }
  fillGhSelects('ghA');
  fillGhSelects('ghB');

  function readPerson(prefix) {
    var y = Number($(prefix + 'Y').value);
    var m = Number($(prefix + 'M').value);
    var d = Number($(prefix + 'D').value);
    var name = $(prefix + 'Name').value.trim();
    if (!y || !m || !d) return null;
    var res;
    try {
      res = M.calculate({
        year: y, month: m, day: d,
        isLunar: $(prefix + 'Cal').value === 'lunar',
        isLeapMonth: false,
        hourUnknown: true,
        gender: 'male'
      });
    } catch (e) { return null; }
    res.displayName = name || (prefix === 'ghA' ? '첫 번째 사람' : '두 번째 사람');
    return res;
  }

  $('ghForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('ghError');
    var A = readPerson('ghA');
    var B = readPerson('ghB');
    if (!A || !B) {
      err.textContent = '두 사람의 생년월일을 모두 골라라. 한쪽만으로는 아무것도 못 본다.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    renderGunghap(A, B);
  });

  function relationOf(a, b) {
    var key = [a, b].sort().join('');
    var sheng = SHENG[a] === b || SHENG[b] === a;
    var ke = KE[a] === b || KE[b] === a;
    var score = sheng ? 38 : (ke ? 18 : 30);
    var info = F.GUNGHAP.elementPair[key] || F.GUNGHAP.elementPair[a + b] || F.GUNGHAP.elementPair[b + a] || null;
    return {
      key: key, score: score,
      kind: sheng ? '상생' : (ke ? '상극' : '같은 결'),
      label: info ? info.label : (sheng ? '한쪽이 다른 쪽을 살리는 사이' : (ke ? '서로를 누르는 사이' : '같은 결')),
      line: info ? info.line : ''
    };
  }

  function complementScore(A, B) {
    var need = 0, filled = 0;
    ['목', '화', '토', '금', '수'].forEach(function (el) {
      if (A.elementCounts[el] === 0) { need++; if (B.elementCounts[el] > 0) filled++; }
      if (B.elementCounts[el] === 0) { need++; if (A.elementCounts[el] > 0) filled++; }
    });
    if (need === 0) return { score: 18, note: '둘 다 다섯 기운이 고르다. 채워줄 것도, 채워질 것도 없어 편하지만 서로에게 새로울 게 적다.' };
    var score = Math.round(28 * filled / need);
    return {
      score: score,
      note: filled === need
        ? '서로 비어 있는 기운을 정확히 채워준다. 이건 흔한 조합이 아니다.'
        : filled >= need / 2
          ? '서로 부족한 기운을 절반쯤 채워준다. 한쪽만 계속 주고 있지는 않은지 봐라.'
          : '서로 비어 있는 자리가 겹친다. 둘 다 못 채우는 것을 밖에서 구해야 한다.'
    };
  }

  function branchRelation(A, B) {
    var a = A.pillars.day.branchKo;
    var b = B.pillars.day.branchKo;
    if (pairIn(YUKHAP, a, b)) return { score: 20, label: '일지 육합', note: '배우자 자리가 서로 붙는 조합이다. 끌림이 오래가는 쪽.' };
    if (pairIn(SAMHAP, a, b)) return { score: 17, label: '일지 삼합', note: '한 방향으로 힘이 모인다. 같이 뭘 벌이면 잘 굴러간다.' };
    if (pairIn(CHUNG, a, b)) return { score: 7, label: '일지 충', note: '부딪히는 자리다. 싸우는 방식이 다르고, 화해하는 방식도 다르다.' };
    if (pairIn(HYEONG, a, b)) return { score: 11, label: '일지 형', note: '서로를 닮은 방식으로 상처를 준다. 같은 곳을 긁는다.' };
    return { score: 13, label: '무난한 자리', note: '특별히 붙지도, 부딪히지도 않는다. 관계를 만드는 건 두 사람 몫이다.' };
  }

  function renderGunghap(A, B) {
    var ea = A.dayMaster.element;
    var eb = B.dayMaster.element;
    var rel = relationOf(ea, eb);
    var comp = complementScore(A, B);
    var br = branchRelation(A, B);
    var yy = (A.pillars.day.stem % 2) !== (B.pillars.day.stem % 2)
      ? { score: 10, note: '음양이 다르다. 서로에게 없는 온도를 가졌다.' }
      : { score: 6, note: '음양이 같다. 비슷해서 편하지만, 둘 다 같은 방식으로 지친다.' };

    var total = rel.score + comp.score + br.score + yy.score;
    var score = clamp(Math.round(total), 38, 97);

    var band = F.GUNGHAP.bands.filter(function (b) { return score >= b.min; })[0] || F.GUNGHAP.bands[F.GUNGHAP.bands.length - 1];

    $('ghScore').textContent = '0';
    $('ghGauge').setAttribute('aria-label', '궁합 점수 ' + score + '점');
    var arc = $('ghArc');
    arc.style.strokeDashoffset = '326.73';
    window.setTimeout(function () { arc.style.strokeDashoffset = String(326.73 * (1 - score / 100)); }, 80);
    var t0 = null;
    function countUp(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / 900);
      $('ghScore').textContent = String(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) window.requestAnimationFrame(countUp);
    }
    window.requestAnimationFrame(countUp);

    $('ghBand').textContent = band.label + ' · ' + score + '점';
    $('ghBandLine').textContent = band.line;

    $('ghPeople').innerHTML = '<h4 class="panel-title">두 사람의 결</h4><div class="gh-person">'
      + [A, B].map(function (p) {
        var missing = ['목', '화', '토', '금', '수'].filter(function (e) { return p.elementCounts[e] === 0; });
        return '<div class="gh-p"><b>' + p.displayName + '</b>'
          + '<span>' + p.dayMaster.title + '</span>'
          + '<span>' + p.solar.year + '.' + p.solar.month + '.' + p.solar.day + ' · ' + p.animal + '띠</span>'
          + '<span>' + (missing.length ? '비어 있는 기운 — ' + missing.join('·') : '다섯 기운이 다 있다') + '</span></div>';
      }).join('') + '</div>'
      + '<p class="panel-note">' + rel.label + '. ' + rel.line + '</p>';

    var rows = [
      { name: '오행의 결', score: rel.score, max: 38, note: rel.kind + ' 관계' },
      { name: '채워주는 정도', score: comp.score, max: 28, note: comp.note },
      { name: '일지의 자리', score: br.score, max: 20, note: br.label },
      { name: '음양의 온도', score: yy.score, max: 10, note: yy.note }
    ];
    $('ghBreakdown').innerHTML = rows.map(function (r) {
      var pct = Math.round((r.score / r.max) * 100);
      return '<div class="bar-row" style="grid-template-columns:84px 1fr 52px">'
        + '<span class="bar-name" style="font-size:11.5px">' + r.name + '</span>'
        + '<span class="bar-track"><span class="bar-fill b-couple" data-w="' + pct + '"></span></span>'
        + '<span class="bar-val">' + r.score + '/' + r.max + '</span></div>'
        + '<p class="panel-note" style="margin:-2px 0 4px">' + r.note + '</p>';
    }).join('');

    window.setTimeout(function () {
      $$('#ghBreakdown .bar-fill').forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
    }, 60);

    var advKey = score >= 78 ? 'high' : (score >= 58 ? 'mid' : 'low');
    $('ghAdvice').innerHTML = '<h4 class="panel-title">이 관계에 남기는 한마디</h4>'
      + '<p>' + F.GUNGHAP.advice[advKey] + '</p>';

    buildLocked($('ghLocked'), {
      title: '두 사람이 어긋나는 정확한 시기',
      sub: '어느 달에 한 사람이 조용히 마음을 접는지, 그때 네가 하면 안 되는 한마디, 그리고 이 관계를 뒤집을 단 한 번의 계기는 여기서 다 못 풀어. 궁금하면 열어봐.',
      items: [
        ['두 사람이 어긋나는 달', '2027'],
        ['관계를 뒤집는 한마디', '1문장'],
        ['두 사람 사이 돈 문제', '주의'],
        ['제3자가 끼어드는 시기', '경고'],
        ['이 관계의 결말', '해석']
      ]
    });

    $('ghResult').hidden = false;
    $('ghResult').scrollIntoView({ behavior: 'smooth', block: 'start' });

    $('ghSave').onclick = function () {
      var btn = this;
      btn.disabled = true;
      window.ShareCard.download({
        kind: 'gunghap',
        title: band.label + ' · ' + score + '점',
        subtitle: A.displayName + ' × ' + B.displayName,
        lines: [
          A.displayName + ' — ' + A.dayMaster.title,
          B.displayName + ' — ' + B.dayMaster.title,
          '—',
          rel.line,
          F.GUNGHAP.advice[advKey]
        ]
      }).then(function () {
        btn.textContent = '이미지를 저장했다';
        window.setTimeout(function () { btn.textContent = '결과 이미지 저장'; btn.disabled = false; }, 2200);
      }).catch(function () {
        btn.textContent = '저장이 막혔다 · 길게 눌러 캡처해라';
        btn.disabled = false;
      });
    };
  }

  /* ═══════════════ 시작 ═══════════════ */

  renderCats();
  newTarotReading();
  var startTab = (location.hash || '').replace('#', '');
  showTab(TABS.indexOf(startTab) >= 0 ? startTab : 'tarot');

  /* 테스트·디버그용(화면에는 쓰지 않는다) */
  window.__byeolbit = {
    errors: function () { return (window.__errs || []).slice(); },
    state: tarotState,
    showTab: showTab
  };
})();
