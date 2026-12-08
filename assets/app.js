/* 豆丁の秘密基地 —— 数据存 localStorage，页面离线可用 */
(function () {
  'use strict';

  var KEY = 'wb.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 日期 ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function addDays(s, n) {
    var p = s.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function hhmmss(d) { return hhmm(d) + ':' + pad(d.getSeconds()); }
  function weekdayCN(s) {
    var p = s.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  }
  function dayDiff(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    var da = new Date(+pa[0], +pa[1] - 1, +pa[2]);
    var db = new Date(+pb[0], +pb[1] - 1, +pb[2]);
    return Math.round((db - da) / 86400000);
  }

  /* ---------- 状态 ---------- */
  function blank() {
    return {
      water: { goal: 1800, log: {} },
      ex: { log: {} },
      study: { log: {} },
      studyDiary: [],
      makeup: { log: {} },
      sleep: { log: {} },
      period: { days: {}, open: false, cycle: 28 },
      fr: { base: { lessons: {}, hw: [] }, oral: { lessons: {}, hw: [] } },
      tasks: [],
      ddl: [],
      inboxIds: [],
      planDone: {},
      frDone: [6],
      liveFeed: { at: '', cats: {} },
      ui: { course: 'base', cat: 'ai', filter: 'open', pf: 'all', auto: false },
      meta: { created: ymd() }
    };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null') || blank(); }
  catch (e) { S = blank(); }
  if (!S.water) S.water = { goal: 1800, log: {} };
  if (!S.ex) S.ex = { log: {} };
  if (!S.study) S.study = { log: {} };
  if (!S.studyDiary || !Array.isArray(S.studyDiary)) S.studyDiary = [];
  if (!S.makeup) S.makeup = { log: {} };
  if (!S.sleep) S.sleep = { log: {} };
  if (!S.timer || typeof S.timer !== 'object') S.timer = {};
  if (!S.timer.hist || !Array.isArray(S.timer.hist)) S.timer.hist = [];
  if (typeof S.timer.total !== 'number') S.timer.total = 0;
  if (!S.timer.kind) S.timer.kind = 'count';
  if (!S.neck || typeof S.neck !== 'object') S.neck = { log: {}, checks: [] };
  if (!S.neck.log || typeof S.neck.log !== 'object') S.neck.log = {};
  if (!Array.isArray(S.neck.checks)) S.neck.checks = [];
  if (!S.period || typeof S.period !== 'object') S.period = { days: {}, open: false, cycle: 28 };
  if (!S.period.days || typeof S.period.days !== 'object') S.period.days = {};
  if (!S.period.cycle) S.period.cycle = 28;
  if (!S.fr) S.fr = { base: { lessons: {}, hw: [] }, oral: { lessons: {}, hw: [] } };
  if (!S.ui) S.ui = { course: 'base', cat: 'ai', filter: 'open', pf: 'all', auto: false };
  if (!S.tasks) S.tasks = [];
  if (!S.ddl || !Array.isArray(S.ddl)) S.ddl = [];
  if (!S.inboxIds || !Array.isArray(S.inboxIds)) S.inboxIds = [];
  if (!S.planDone || typeof S.planDone !== 'object') S.planDone = {};
  if (!Array.isArray(S.frDone)) S.frDone = [6];
  if (!S.ui.pf) S.ui.pf = 'all';
  if (!S.liveFeed || typeof S.liveFeed !== 'object') S.liveFeed = { at: '', cats: {} };
  if (!S.liveFeed.cats || typeof S.liveFeed.cats !== 'object') S.liveFeed.cats = {};

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('保存失败：浏览器存储满了'); }
  }

  /* 版本化种子：只补缺失的课记录和任务，不覆盖用户已有修改 */
  (function applySeed() {
    var seed = window.WB_SEED;
    if (!seed || !seed.v) return;
    S.meta = S.meta || {};
    if (S.meta.seedV === seed.v) return;
    var fr = seed.fr || {};
    Object.keys(fr).forEach(function (ck) {
      if (!S.fr[ck]) S.fr[ck] = { lessons: {}, hw: [] };
      var src = fr[ck].lessons || {};
      Object.keys(src).forEach(function (n) {
        var cur = S.fr[ck].lessons[n];
        if (!cur || !cur.date) {
          var rec = src[n];
          S.fr[ck].lessons[n] = { date: rec.date || '', theme: rec.theme || '',
            ppt: !!rec.ppt, hw: !!rec.hw, rev: rec.rev || {}, mastery: rec.mastery || 0 };
        }
      });
    });
    (seed.tasks || []).forEach(function (t) {
      var exists = S.tasks.some(function (x) { return x.id === t.id || x.title === t.title; });
      if (!exists) S.tasks.push({ id: t.id, title: t.title, cat: t.cat, course: t.course,
        ddl: t.ddl || '', est: t.est || 30, pri: t.pri || '中', done: false });
    });
    S.meta.seedV = seed.v;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  })();

  /* 任务补丁：种子只补缺失项、改不动已存在的任务；这里按 id 定点覆盖字段，v 变了才跑一次 */
  (function applyTaskPatches() {
    var p = (window.WB_SCHEDULE || {}).taskPatches;
    if (!p || !p.v) return;
    S.meta = S.meta || {};
    if (S.meta.patchV === p.v) return;
    (p.list || []).forEach(function (it) {
      if (!it || !it.id) return;
      S.tasks.forEach(function (t) {
        if (t.id !== it.id || !it.set) return;
        Object.keys(it.set).forEach(function (k) { t[k] = it.set[k]; });
      });
    });
    (p.ddlAdd || []).forEach(function (d) {
      if (!d || !d.title) return;
      var dup = S.ddl.some(function (x) { return x.title === d.title; });
      if (dup) return;
      S.ddl.push({ id: 'ddl-' + (d.date || '') + '-' + Date.now() + '-' + S.ddl.length,
        title: d.title, date: d.date || '', time: d.time || '',
        kind: d.kind || '其他', done: false });
    });
    S.meta.patchV = p.v;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  })();

  /* 聊天里回复的喝水量：按 id 去重合并，跨会话同步 */
  (function applyWaterInbox() {
    var box = window.WB_WATER_INBOX;
    if (!box || !box.length) return;
    var changed = false;
    box.forEach(function (w) {
      var d = w.d || '';
      if (!d || !w.ml) return;
      var arr = S.water.log[d] || (S.water.log[d] = []);
      if (arr.some(function (x) { return x.id === w.id; })) return;
      arr.push({ id: w.id, t: w.t || '', ml: +w.ml, note: w.note || '聊天回复' });
      changed = true;
    });
    if (changed) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  })();

  /* 学习日常聊天窗：开始 / 完成 / 学到了什么，按 id 去重 */
  (function applyStudyInbox() {
    var box = window.WB_STUDY_INBOX;
    if (!box || !box.length) return;
    var changed = false;
    box.forEach(function (x) {
      if (!x || !x.id || !x.d) return;
      if (S.studyDiary.some(function (y) { return y.id === x.id; })) return;
      S.studyDiary.push({ id: x.id, d: x.d, t: x.t || '', phase: x.phase || 'start',
        title: x.title || '学习', learned: x.learned || '', min: +x.min || 0 });
      changed = true;
    });
    if (changed) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  })();

  /* 手机 WorkBuddy 通用更新：task / ddl / water，按 id 去重 */
  (function applyPhoneInbox() {
    var box = window.WB_PHONE_INBOX;
    if (!box || !box.length) return;
    S.inboxIds = S.inboxIds || [];
    var changed = false;
    function seen(id) { return S.inboxIds.indexOf(id) > -1; }
    function mark(id) { if (!seen(id)) S.inboxIds.push(id); }
    box.forEach(function (x) {
      if (!x || !x.id || seen(x.id)) return;
      var ok = false;
      if (x.type === 'task' && x.title) {
        if (!S.tasks.some(function (t) { return t.id === x.id || t.title === x.title; })) {
          S.tasks.push({ id: x.id, title: x.title, cat: x.cat || '其他', course: x.course || '通识',
            ddl: x.ddl || '', est: +x.est || 30, pri: x.pri || '中', done: false, source: '手机 WorkBuddy' });
          ok = true;
        }
      } else if (x.type === 'ddl' && x.title) {
        if (!S.ddl.some(function (d) { return d.id === x.id || d.title === x.title; })) {
          S.ddl.push({ id: x.id, title: x.title, date: x.date || '', time: x.time || '',
            kind: x.kind || '其他', done: false });
          ok = true;
        }
      } else if (x.type === 'water' && x.d && +x.ml) {
        var arr = S.water.log[x.d] || (S.water.log[x.d] = []);
        if (!arr.some(function (w) { return w.id === x.id; })) {
          arr.push({ id: x.id, t: x.t || '', ml: +x.ml, note: x.note || '手机 WorkBuddy' });
          ok = true;
        }
      }
      if (ok) { mark(x.id); changed = true; }
    });
    if (changed) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  })();

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }

  /* ---------- 视图 ---------- */
  var VIEW_META = {
    intel: { kicker: 'STATION 01 / 情报', title: '情报站', sub: 'AI 前沿 · 社会大事 · 时政热点 · 就业市场 · 企业出海', note: 'keep watching, keep wondering', wash: 'blue' },
    fr: { kicker: 'STATION 02 / 法语', title: '法语', sub: '基础法语 / 法语视听说 · 课后 D1、D3、D7 各过一遍', note: 'un peu chaque jour', wash: 'green' },
    body: { kicker: 'STATION 03 / 打卡', title: '打卡', sub: '早睡 · 喝水 · 锻炼 · 学习 · 化妆，都是对自己的照顾', note: 'take care of yourself', wash: 'pink' },
    task: { kicker: 'STATION 04 / 任务', title: '任务台', sub: '收口所有 DDL，按剩余时间倒排', note: 'one thing at a time', wash: 'yellow' },
    timer: { kicker: 'STATION 05 / 计时', title: '计时', sub: '25 分钟一轮 · 到点会响，「三点提醒我」也在这里', note: 'just this one thing', wash: 'rust' }
  };

  var rendered = { intel: false, fr: false, body: false, task: false, timer: false };
  function renderView(v, force) {
    if (rendered[v] && !force) return;
    if (v === 'intel') {
      renderBrief(); renderFeed(); renderTabCounts(); renderSignal();
    } else if (v === 'fr') {
      renderUnits(); renderReview(); renderHw(); renderLinks(); renderMonday();
    } else if (v === 'body') {
      renderWater(); renderEx(); renderStudy(); renderMakeup(); renderPeriod(); renderSleep(); renderNeck();
    } else if (v === 'task') {
      renderSchedule(); renderDDL(); renderInbox(); renderTasks(); renderPlan();
    } else if (v === 'timer') {
      renderTimer();
    }
    rendered[v] = true;
  }
  function switchView(v) {
    $$('.nav-item').forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); });
    $$('.view').forEach(function (s) { s.classList.toggle('on', s.id === 'view-' + v); });
    var m = VIEW_META[v];
    $('#viewKicker').textContent = m.kicker;
    $('#viewTitle').textContent = m.title;
    $('#viewSub').textContent = m.sub;
    $('#viewNote').textContent = m.note;
    $('#viewTitle').style.backgroundImage = 'url(assets/wash-' + m.wash + '.webp)';
    renderView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $$('.nav-item').forEach(function (b) {
    b.addEventListener('click', function () { switchView(b.dataset.view); });
  });

  function waterToday() {
    return (S.water.log[ymd()] || []).reduce(function (s, x) { return s + x.ml; }, 0);
  }
  function waterStreak() {
    var n = 0, d = ymd();
    for (var i = 0; i < 400; i++) {
      var tot = (S.water.log[d] || []).reduce(function (s, x) { return s + x.ml; }, 0);
      if (tot >= S.water.goal * 0.8) { n++; d = addDays(d, -1); } else break;
    }
    return n;
  }
  function openTasks() { return S.tasks.filter(function (t) { return !t.done; }); }
  function reviewDue() { return collectReview().length; }

  function syncChrome() {
    var now = new Date();
    var wt = waterToday();
    var open = openTasks();
    var late = open.filter(function (t) { return t.ddl && t.ddl < ymd(); }).length;

    $('#brandDate').textContent = ymd().replace(/-/g, '.');
    $('#gToday').textContent = pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    $('#chipTask').textContent = open.length;
    $('#chipReview').textContent = reviewDue();
    $('#gWater').textContent = wt;

    $('#gTaskCell').className = 'cell' + (open.length === 0 ? ' ok' : (late ? ' warn' : ''));
    $('#gReviewCell').className = 'cell' + (reviewDue() === 0 ? ' ok' : ' warn');
    $('#gWaterCell').className = 'cell' + (wt >= S.water.goal * 0.8 ? ' ok' : '');

    $('#sideStreak').textContent = waterStreak() + ' 天';
    $('#sideWater').textContent = wt + ' / ' + S.water.goal;
    var since = (S.meta && S.meta.created) || ymd();
    $('#sideDays').textContent = (dayDiff(since, ymd()) + 1) + ' 天';
  }

  /* =========================================================
     01 情报站
     ========================================================= */
  var CAT_KEYS = ['ai', 'social', 'politics', 'jobs', 'global'];

  /* 手机端自媒体分类关键词：直连热榜后自行归类，不依赖 WorkBuddy */
  var CAT_KW = {
    ai: ['AI', '人工智能', '大模型', '芯片', '算力', '机器人', '智能', '算法', '自动驾驶', 'ChatGPT', 'OpenAI', '英伟达', 'GPU', '神经网络', '具身', '文心', '通义', '豆包', 'DeepSeek', 'Sora', '智谱', '月之暗面', 'AIGC', '生成式', '数字人', '苹果', '发布会'],
    social: ['教育', '医疗', '医保', '房价', '楼市', '社保', '高考', '中考', '民生', '消费', '食品安全', '天气', '台风', '暴雨', '地震', '事故', '火灾', '通胀', '养老', '生育', '房贷', '物价', '假期', '旅游', '外卖', '快递', '校园', '医生', '医院', '药品', '诈骗', '拐卖', '公交', '地铁'],
    politics: ['国务院', '中央', '政策', '会议', '外交', '中美', '中日', '中俄', '人大', '政协', '总书记', '总理', '部署', '全会', '五年规划', '十五五', '国企', '反腐', '纪检监察', '统一大市场', '政治局', '公报', '决定', '通知', '意见', '两会', '南海', '军演', '主权'],
    jobs: ['就业', '招聘', '裁员', '薪资', '工资', '应届', '毕业生', '求职', '岗位', '失业', '春招', '秋招', '考公', '编制', '公务员', '事业单位', '招聘', '面试', '实习', '劳动', '灵活就业', '人才', '用工', '工作'],
    global: ['出海', '外贸', '出口', '进口', '跨境', '海外', '关税', '反倾销', '制裁', '欧盟', 'CBAM', '碳关税', '东盟', '东南亚', '中东', '非洲', '海外仓', '对外投资', '离岸', '汇率', '中欧班列', '外资', '外企', '免签', '贸易', 'WTO', '欧洲', '一带一路', 'RCEP', '供应链', '转口', '工厂', '制造']
  };

  function classify(title) {
    var cs = [];
    CAT_KEYS.forEach(function (k) {
      var kws = CAT_KW[k] || [];
      if (kws.some(function (w) { return title.indexOf(w) > -1; })) cs.push(k);
    });
    return cs;
  }

  function feedList(cat) {
    var fixed = (window.WB_FEED || {})[cat] || [];
    var live = (S.liveFeed.cats[cat] || []);
    var seen = {}, out = [];
    live.concat(fixed).forEach(function (n) {
      var k = normTitle(n.t);
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push(n);
    });
    return out;
  }

  function renderBrief() {
    var F = window.WB_FEED || { brief: [], updatedAt: '—' };
    $('#feedStamp').textContent = (F.updatedAt || '—');
    var lines = (F.brief || []).slice();
    $('#intelBrief').innerHTML = lines.map(function (s) { return '<li>' + s + '</li>'; }).join('');
  }

  function renderTabCounts() {
    $$('#intelTabs .tab').forEach(function (b) {
      var n = feedList(b.dataset.cat).length;
      var el = $('b', b);
      if (el) el.textContent = n ? n : '';
    });
  }

  function renderFeed() {
    var list = feedList(S.ui.cat);
    var box = $('#intelList');

    if (!list.length) {
      box.innerHTML = '<li class="empty">这一类还没收录。说一句「更新情报」，我就补上。</li>';
      $('#intelFoot').textContent = '';
      return;
    }

    box.innerHTML = list.map(function (n, i) {
      var scope = n.scope
        ? '<span class="scope' + (n.scope === '境内' ? ' in' : '') + '">' + n.scope + '</span>'
        : '';
      var live = n.live ? '<span class="scope live">实时</span>' : '';
      return '<li class="item">' +
        '<div class="meta">' +
        '<span class="num">' + pad(i + 1) + '</span>' +
        '<span class="tag">' + (n.tag || '') + '</span>' + scope + live +
        '<span class="date">' + (n.d || '') + '</span>' +
        '</div>' +
        '<h3>' + n.t + '</h3>' +
        '<p>' + n.s + '</p>' +
        '<a href="' + n.url + '" target="_blank" rel="noopener">' + (n.src || '原文') + ' ↗</a>' +
        '</li>';
    }).join('');

    var inCount = list.filter(function (x) { return x.scope === '境内'; }).length;
    var outCount = list.filter(function (x) { return x.scope === '境外'; }).length;
    var liveN = list.filter(function (x) { return x.live; }).length;
    var head = '共 ' + list.length + ' 条' + (liveN ? ' · 实时 ' + liveN : '') + ' · ';
    if (S.ui.cat === 'global') {
      var hasHits = liveMerged.some(function (r) { return isGlobalHit(r.title); });
      $('#intelFoot').textContent = head + '境内政策 ' + inCount +
        ' · 境外规则 ' + outCount +
        ' · 此刻热榜' + (hasHits ? '有出海信号（见上）' : '暂无出海话题') +
        ' · 点「刷新情报」重抓';
    } else {
      $('#intelFoot').textContent = head + '点「刷新情报」重抓';
    }
  }

  $$('#intelTabs .tab').forEach(function (b) {
    b.addEventListener('click', function () {
      S.ui.cat = b.dataset.cat; save();
      $$('#intelTabs .tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderFeed(); renderSignal();
    });
  });

  /* ---------- 分类情报自更新：手机直连热榜，不依赖 WorkBuddy ---------- */
  var feedLoading = false;
  function refreshFeed(silent) {
    if (feedLoading) return;
    feedLoading = true;
    var btn = $('#feedReload');
    if (btn) btn.textContent = '刷新中…';

    /* 1) 试重载静态精选（WorkBuddy 在线时可能有更新） */
    var s = document.createElement('script');
    s.src = 'data/feed.js?t=' + Date.now();
    s.onload = s.onerror = function () {};
    document.head.appendChild(s);

    var done = function () {
      feedLoading = false;
      if (btn) btn.textContent = '刷新情报';
      renderBrief(); renderFeed(); renderTabCounts(); renderSignal();
    };

    /* 2) 优先读云端服务端（常驻定时抓，不依赖本机/WorkBuddy） */
    if (location.protocol.indexOf('http') === 0) {
      var ctl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 7000);
      fetch('api/feed', ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          clearTimeout(tm);
          if (j && j.cats) {
            S.liveFeed = { at: j.at || hhmmss(new Date()), cats: j.cats };
            save();
            liveMerged = [];
            CAT_KEYS.forEach(function (k) {
              (j.cats[k] || []).slice(0, 6).forEach(function (n) {
                liveMerged.push({ title: n.t, hot: (n.s || '').replace(/^热度\s*/, '').split(' · ')[0], link: n.url, pf: n.src, rank: 0 });
              });
            });
            renderLive();
            done();
            if (!silent) toast('云端情报已更新 · ' + (j.updatedAt || ''));
            return true;
          }
          return false;
        })
        .catch(function () { clearTimeout(tm); return false; })
        .then(function (usedServer) { if (!usedServer) grabOnDevice(done, silent); });
      return;
    }
    grabOnDevice(done, silent);
  }

  /* 手机端直连兜底：服务端不可用时使用 */
  function grabOnDevice(done, silent) {
    var srcs = window.WB_LIVE || [];
    Promise.all(srcs.map(fetchOne)).then(function (results) {
      var ok = 0;
      results.forEach(function (rows, i) {
        liveCache[srcs[i].k] = rows;
        if (rows.length) ok++;
      });
      if (ok) {
        mergeLive();
        buildLiveFeed();
        renderLive(); renderSignal();
        done();
        if (!silent) toast('实时情报已更新 · ' + hhmmss(new Date()));
      } else {
        done();
        if (!silent) toast('没连上，离线内容仍可看');
      }
    }).catch(done);
  }

  /* 把热榜条目按关键词归类，缓存到 localStorage */
  function buildLiveFeed() {
    var cats = {};
    CAT_KEYS.forEach(function (k) { cats[k] = []; });
    var seen = {};
    liveMerged.forEach(function (r) {
      var cs = classify(r.title);
      if (!cs.length) return;
      var k = normTitle(r.title);
      if (seen[k]) return;
      seen[k] = 1;
      cs.forEach(function (c) {
        cats[c].push({
          tag: '实时·' + PF_NAME(r.pf),
          t: r.title,
          s: r.hot ? ('热度 ' + r.hot + ' · 来自' + PF_NAME(r.pf) + '实时热榜') : ('来自' + PF_NAME(r.pf) + '实时热榜'),
          src: PF_NAME(r.pf),
          d: ymd().slice(5),
          url: r.link,
          live: true
        });
      });
    });
    S.liveFeed = { at: hhmmss(new Date()), cats: cats };
    save();
  }

  $('#feedReload').addEventListener('click', function () { refreshFeed(false); });

  /* ---------- 实时热榜 ---------- */
  var liveCache = {};   /* {weibo:[], zhihu:[], ...} */
  var liveMerged = [];  /* 合并去重后的全部条目 */
  var autoTimer = null;

  function PF_NAME(k) {
    var s = (window.WB_LIVE || []).filter(function (x) { return x.k === k; })[0];
    return s ? s.name : k;
  }

  function normTitle(t) {
    return String(t || '').replace(/[\s·・:：,，.。「」【】\[\]（）()!！?？"'“”]/g, '').toLowerCase();
  }

  function fetchOne(src) {
    var url = 'https://api.codelife.cc/api/top/list?lang=cn&id=' + encodeURIComponent(src.id);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch(url, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        var rows = (j && j.data) || [];
        return rows.slice(0, 15).map(function (r, i) {
          return {
            title: r.title,
            hot: r.hotValue || '',
            link: r.link || '#',
            pf: src.k,
            rank: i + 1
          };
        });
      })
      .catch(function () { clearTimeout(timer); return []; });
  }

  function mergeLive() {
    liveMerged = [];
    var seen = {};
    /* 轮流取每个平台的前几条，避免一个平台刷屏 */
    var maxLen = 15;
    for (var i = 0; i < maxLen; i++) {
      (window.WB_LIVE || []).forEach(function (src) {
        var row = (liveCache[src.k] || [])[i];
        if (!row) return;
        var k = normTitle(row.title);
        if (!k || seen[k]) return;
        seen[k] = 1;
        liveMerged.push(row);
      });
    }
  }

  function isGlobalHit(title) {
    var kw = window.WB_GLOBAL_KW || [];
    return kw.some(function (w) { return title.indexOf(w) > -1; });
  }

  function renderLive() {
    var box = $('#liveList');
    var pf = S.ui.pf;

    var rows = pf === 'all'
      ? liveMerged
      : liveMerged.filter(function (r) { return r.pf === pf; });

    if (!rows.length) {
      box.innerHTML = '<p class="empty">没连上。可能是网络或接口限流，过一会儿点「刷新」再试。</p>';
      return;
    }

    box.innerHTML = rows.slice(0, pf === 'all' ? 22 : 14).map(function (r, i) {
      var hit = isGlobalHit(r.title);
      return '<a class="live-row' + (hit ? ' hit' : '') + '" href="' + r.link + '" target="_blank" rel="noopener">' +
        '<b>' + pad(i + 1) + '</b>' +
        '<span>' + r.title + '</span>' +
        '<span class="pf">' + PF_NAME(r.pf) + '</span>' +
        '<i>' + (r.hot || '') + '</i></a>';
    }).join('');
  }

  function renderSignal() {
    var box = $('#signalBox');
    if (S.ui.cat !== 'global') { box.hidden = true; return; }
    var hits = liveMerged.filter(function (r) { return isGlobalHit(r.title); }).slice(0, 4);
    if (!hits.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<span class="lb">实时信号</span>' + hits.map(function (r) {
      return '<a href="' + r.link + '" target="_blank" rel="noopener">' + r.title + '</a>';
    }).join('');
  }

  var fetching = false;
  function refreshLive(silent) {
    if (fetching) return;
    fetching = true;
    $('#liveStamp').textContent = '抓取中…';
    var srcs = window.WB_LIVE || [];
    Promise.all(srcs.map(fetchOne)).then(function (results) {
      var ok = 0;
      results.forEach(function (rows, i) {
        liveCache[srcs[i].k] = rows;
        if (rows.length) ok++;
      });
      fetching = false;
      mergeLive();
      renderLive();
      renderSignal();
      if (S.ui.cat === 'global') renderFeed();
      if (ok) {
        $('#liveStamp').textContent = '更新 ' + hhmmss(new Date()) + ' · ' + ok + '/' + srcs.length + ' 平台';
        if (!silent) toast('热榜已刷新，' + liveMerged.length + ' 条去重后');
      } else {
        $('#liveStamp').textContent = '抓取失败';
        $('#liveList').innerHTML = '<p class="empty">四个平台都没连上。检查网络，或过几分钟再点「刷新」。</p>';
        if (!silent) toast('没连上，稍后再试');
      }
    });
  }

  $('#liveReload').addEventListener('click', function () { refreshLive(false); });

  $$('#pfTabs .tab').forEach(function (b) {
    b.addEventListener('click', function () {
      S.ui.pf = b.dataset.pf; save();
      $$('#pfTabs .tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      if (!liveMerged.length) refreshLive(true);
      else renderLive();
    });
  });

  var autoChk = $('#autoRefresh');
  autoChk.checked = !!S.ui.auto;
  function setAuto(on) {
    S.ui.auto = on; save();
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (on) {
      autoTimer = setInterval(function () { refreshFeed(true); refreshLive(true); }, 180000);
      toast('每 3 分钟自动刷新情报与热榜');
    }
  }
  autoChk.addEventListener('change', function () { setAuto(this.checked); });

  /* =========================================================
     02 法语
     ========================================================= */
  var COURSES = { base: '基础法语', oral: '法语视听说' };
  function curCourse() { return S.fr[S.ui.course] || S.fr.base; }
  function lesRec(n) {
    var c = curCourse();
    if (!c.lessons[n]) c.lessons[n] = { date: '', ppt: false, hw: false, rev: {}, mastery: 0, theme: '' };
    return c.lessons[n];
  }
  function lesStatus(r) {
    if (!r || !r.date) return 0;
    if (r.mastery >= 4) return 3;
    var done = (window.FR_REVIEW_DAYS || []).filter(function (d) { return r.rev && r.rev[d]; }).length;
    return done > 0 ? 2 : 1;
  }

  function renderUnits() {
    var units = window.FR_UNITS || [];
    var c = curCourse();
    $('#frUnits').innerHTML = units.map(function (u) {
      var cells = u.lessons.map(function (n) {
        var s = lesStatus(c.lessons[n]);
        return '<button class="les s' + s + '" data-les="' + n + '">' + n + '</button>';
      }).join('');
      return '<div class="unit"><h4>U' + u.u + '</h4>' +
        '<p title="参考主题，以老师 PPT 为准">' + (u.theme || '') + '</p>' +
        '<div class="ls">' + cells + '</div></div>';
    }).join('');

    $$('#frUnits .les').forEach(function (b) {
      b.addEventListener('click', function () { openLesson(+b.dataset.les); });
    });
  }

  function openLesson(n) {
    var r = lesRec(n);
    var box = $('#lessonBox');
    box.classList.add('on');
    box.innerHTML =
      '<div class="lb-head"><b>' + COURSES[S.ui.course] + ' · Leçon ' + n + '</b>' +
      '<button class="btn-line sm" id="lbClose">收起</button></div>' +
      '<div class="lb-grid">' +
      '<label class="field">上课日期<input type="date" id="lbDate" value="' + (r.date || '') + '"></label>' +
      '<label class="field">本课主题<input id="lbTheme" value="' + (r.theme || '') + '" placeholder="例：自我介绍"></label>' +
      '<label class="field">PPT 已收到<input type="checkbox" id="lbPpt"' + (r.ppt ? ' checked' : '') + '></label>' +
      '<label class="field">作业已完成<input type="checkbox" id="lbHw"' + (r.hw ? ' checked' : '') + '></label>' +
      '<label class="field">掌握度 0—5<input type="range" id="lbMastery" min="0" max="5" step="1" value="' + (r.mastery || 0) + '"><span id="lbMasteryTxt">' + (r.mastery || 0) + '</span></label>' +
      '</div>' +
      '<div class="rev">' +
      (window.FR_REVIEW_DAYS || []).map(function (d) {
        return '<label><input type="checkbox" data-rev="' + d + '"' + (r.rev && r.rev[d] ? ' checked' : '') + '>D' + d + '</label>';
      }).join('') +
      '</div>' +
      '<div class="lb-actions">' +
      '<button class="btn" id="lbQuiz">复制抽查口令</button>' +
      '<button class="btn-line" id="lbReviewAll">三轮复习都打勾</button>' +
      '<button class="btn-line" id="lbClear">清空本课</button>' +
      '</div>';

    $('#lbClose').onclick = function () { box.classList.remove('on'); };
    $('#lbDate').onchange = function () { r.date = this.value; save(); renderUnits(); renderReview(); syncChrome(); };
    $('#lbTheme').oninput = function () { r.theme = this.value; save(); };
    $('#lbPpt').onchange = function () { r.ppt = this.checked; save(); };
    $('#lbHw').onchange = function () { r.hw = this.checked; save(); };
    $('#lbMastery').oninput = function () {
      r.mastery = +this.value;
      $('#lbMasteryTxt').textContent = this.value;
      save(); renderUnits(); syncChrome();
    };
    $$('#lessonBox .rev input').forEach(function (i) {
      i.onchange = function () {
        r.rev = r.rev || {};
        r.rev[+i.dataset.rev] = i.checked;
        save(); renderUnits(); renderReview(); syncChrome();
      };
    });
    $('#lbQuiz').onclick = function () { copyQuiz(n, S.ui.course); };
    $('#lbReviewAll').onclick = function () {
      r.rev = { 1: true, 3: true, 7: true };
      save(); openLesson(n); renderUnits(); renderReview(); syncChrome();
      toast('三轮都打勾了');
    };
    $('#lbClear').onclick = function () {
      if (!confirm('清空 Leçon ' + n + ' 的记录？')) return;
      delete curCourse().lessons[n];
      save(); openLesson(n); renderUnits(); renderReview(); syncChrome();
    };
  }

  function collectReview() {
    var out = [];
    var today = ymd();
    Object.keys(COURSES).forEach(function (ck) {
      var c = S.fr[ck] || { lessons: {} };
      Object.keys(c.lessons).forEach(function (n) {
        var r = c.lessons[n];
        if (!r || !r.date) return;
        (window.FR_REVIEW_DAYS || []).forEach(function (d) {
          var due = addDays(r.date, d);
          var has = r.rev && r.rev[d];
          var gap = dayDiff(due, today);
          if (!has && gap >= 0) out.push({ course: ck, n: +n, d: d, due: due, late: gap });
        });
      });
    });
    out.sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    return out;
  }

  function renderReview() {
    var q = collectReview();
    if (!q.length) {
      $('#frReview').innerHTML = '<p class="q-empty">今天没有到期的复习。<br>上完课记一下日期，D1、D3、D7 会自动排进来。</p>';
      return;
    }
    $('#frReview').innerHTML = q.slice(0, 8).map(function (x) {
      var label = x.late > 0 ? '逾期 ' + x.late + ' 天' : '今天';
      return '<div class="q-item"><div>' +
        '<b>' + COURSES[x.course] + ' · Leçon ' + x.n + '</b>' +
        '<span>D' + x.d + ' · ' + label + '</span></div>' +
        '<button class="btn-line sm" data-qc="' + x.course + '" data-qn="' + x.n + '" data-qd="' + x.d + '">考我</button></div>';
    }).join('');
    $$('#frReview button').forEach(function (b) {
      b.onclick = function () { copyQuiz(+b.dataset.qn, b.dataset.qc, +b.dataset.qd); };
    });
  }

  function copyQuiz(n, course, round) {
    var r = (S.fr[course].lessons || {})[n] || {};
    var theme = r.theme ? '（' + r.theme + '）' : '';
    var txt = '请考我《你好法语 A1》Leçon ' + n + theme + '，' +
      (round ? 'D' + round + ' 复习' : '学完检查') + '：\n' +
      '1) 出 5 道题：2 道阴阳性/冠词、2 道动词变位、1 道看中文写句子；\n' +
      '2) 先只给题，不要给答案；\n' +
      '3) 我答完你再逐题批改，错的地方讲规则，再给 3 个同类小练习。';
    copy(txt, '抽查口令已复制，粘到对话里发我');
  }

  function copy(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg); } catch (e) { toast('复制失败，手动选中吧'); }
    document.body.removeChild(ta);
  }

  function renderHw() {
    var c = curCourse();
    if (!c.hw.length) {
      $('#frHwList').innerHTML = '<p class="q-empty">还没有作业。老师布置了就往上面填一条。</p>';
      return;
    }
    c.hw.sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : 1; });
    $('#frHwList').innerHTML = c.hw.map(function (h, i) {
      var late = h.due && !h.done && h.due < ymd();
      return '<div class="hw-item' + (h.done ? ' done' : '') + '">' +
        '<input type="checkbox" data-hw="' + i + '"' + (h.done ? ' checked' : '') + '>' +
        '<span>' + h.t + '</span>' +
        '<em style="' + (late ? 'color:var(--alert)' : '') + '">' + (h.due || '无 DDL') + '</em>' +
        '<button data-hwdel="' + i + '">×</button></div>';
    }).join('');
    $$('#frHwList input').forEach(function (i) {
      i.onchange = function () { c.hw[+i.dataset.hw].done = i.checked; save(); renderHw(); };
    });
    $$('#frHwList button').forEach(function (b) {
      b.onclick = function () { c.hw.splice(+b.dataset.hwdel, 1); save(); renderHw(); };
    });
  }

  $$('#frCourse .tab').forEach(function (b) {
    b.addEventListener('click', function () {
      S.ui.course = b.dataset.course; save();
      $$('#frCourse .tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#lessonBox').classList.remove('on');
      renderUnits(); renderReview(); renderHw();
    });
  });

  $('#hwAdd').addEventListener('click', function () {
    var t = $('#hwTitle').value.trim();
    if (!t) { toast('先写作业内容'); return; }
    curCourse().hw.push({ t: t, due: $('#hwDue').value, done: false });
    $('#hwTitle').value = ''; $('#hwDue').value = '';
    save(); renderHw();
  });

  function renderLinks() {
    var site = window.FR_SITE || { links: [] };
    $('#frLinks').innerHTML = site.links.map(function (l) {
      return '<a href="' + l.u + '" target="_blank" rel="noopener"><b>' + l.k + '</b><span>' + l.d + '</span></a>';
    }).join('');
  }

  /* =========================================================
     03 身体
     ========================================================= */
  function renderWater() {
    var tot = waterToday();
    var goal = S.water.goal;
    var pct = Math.min(1, tot / goal);
    var top = 182 - 140 * pct;
    var fill = $('#waterFill');
    if (fill) {
      fill.setAttribute('y', top.toFixed(1));
      fill.setAttribute('height', (182 - top).toFixed(1));
      var wave = $('#waterWave');
      if (wave) wave.setAttribute('d', 'M0 ' + top.toFixed(1) + ' q20 -6 40 0 t40 0 t40 0 t40 0 v20 H0 Z');
    }
    $('#waterVal').textContent = tot;
    var cups = (tot / 520).toFixed(1).replace(/\.0$/, '');
    $('#waterCups').textContent = cups + ' 杯（520ml 保温杯）';
    $('#waterGoalInput').value = goal;
    var left = $('#waterLeft');
    if (left) left.textContent = tot >= goal ? '达标' : (goal - tot) + ' ml';

    var arr = S.water.log[ymd()] || [];
    $('#waterLog').innerHTML = arr.length
      ? arr.map(function (x) {
          return '<div class="ex-item"><span>' + x.t + (x.note ? ' · ' + x.note : '') + '</span><em>+' + x.ml + ' ml</em></div>';
        }).join('')
      : '<p class="empty">今天还没喝。点上面按钮记一杯。</p>';

    var bars = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(ymd(), -i);
      var v = (S.water.log[d] || []).reduce(function (s, x) { return s + x.ml; }, 0);
      bars.push('<div class="wbar"><i class="' + (v >= goal * 0.8 ? 'ok' : '') + '" style="height:' +
        Math.max(3, Math.round(Math.min(1, v / goal) * 56)) + 'px"></i><span>' + d.slice(5) + '</span></div>');
    }
    $('#waterWeek').innerHTML = bars.join('');
  }

  $$('.btn-row [data-water]').forEach(function (b) {
    b.addEventListener('click', function () {
      var ml = +b.dataset.water;
      var d = ymd();
      if (!S.water.log[d]) S.water.log[d] = [];
      S.water.log[d].push({ t: hhmm(new Date()), ml: ml });
      save(); renderWater(); syncChrome();
      if (waterToday() >= S.water.goal) toast('今天的量够了');
    });
  });
  $('#waterUndo').addEventListener('click', function () {
    var d = ymd();
    if (S.water.log[d] && S.water.log[d].length) {
      S.water.log[d].pop(); save(); renderWater(); syncChrome(); toast('撤回一条');
    } else toast('今天没有记录');
  });
  $('#waterGoalInput').addEventListener('change', function () {
    S.water.goal = Math.max(500, +this.value || 1800);
    save(); renderWater(); syncChrome();
  });

  var EX_DIST = ['跑步', '快走', '骑行', '游泳'];
  function exText(x) {
    var parts = [x.type];
    if (x.min) parts.push(x.min + ' 分钟');
    if (x.km) parts.push(x.km + ' km');
    return parts.join(' · ');
  }
  function exWeekKm() {
    var t = 0;
    for (var i = 6; i >= 0; i--) {
      t += (S.ex.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + (+x.km || 0); }, 0);
    }
    return Math.round(t * 10) / 10;
  }
  function syncExDist() {
    var show = EX_DIST.indexOf($('#exType').value) >= 0;
    $('#exKm').hidden = !show;
    if (!show) $('#exKm').value = '';
  }
  function exWeekTotal() {
    var t = 0;
    for (var i = 6; i >= 0; i--) {
      t += (S.ex.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + x.min; }, 0);
    }
    return t;
  }
  function exWeekCount() {
    var n = 0;
    for (var i = 6; i >= 0; i--) {
      n += (S.ex.log[addDays(ymd(), -i)] || []).length;
    }
    return n;
  }
  function renderEx() {
    var arr = S.ex.log[ymd()] || [];
    $('#exLog').innerHTML = arr.length
      ? arr.map(function (x) {
          return '<div class="ex-item"><span>' + esc(exText(x)) + '</span><em>' + x.t + '</em></div>';
        }).join('')
      : '<p class="empty">今天还没动。15 分钟快走也算。</p>';
    var kmW = exWeekKm();
    $('#exWeek').textContent = '本周 ' + exWeekTotal() + ' 分钟' + (kmW ? ' · ' + kmW + ' km' : '') + ' · ' + exWeekCount() + ' 次';

    var max = 1;
    for (var i = 6; i >= 0; i--) {
      var v0 = (S.ex.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + x.min; }, 0);
      if (v0 > max) max = v0;
    }
    var bars = [];
    for (var j = 6; j >= 0; j--) {
      var dd = addDays(ymd(), -j);
      var vv = (S.ex.log[dd] || []).reduce(function (s, x) { return s + x.min; }, 0);
      bars.push('<div class="wbar"><i class="' + (vv >= 30 ? 'ok' : '') + '" style="height:' +
        Math.max(3, Math.round(vv / max * 56)) + 'px"></i><span>' + dd.slice(5) + '</span></div>');
    }
    $('#exWeekBars').innerHTML = bars.join('');

    var rows = '';
    for (var k = 6; k >= 0; k--) {
      var day = addDays(ymd(), -k);
      var list = S.ex.log[day] || [];
      if (!list.length) continue;
      rows += '<div class="ex-item"><span>' + day.slice(5) + ' ' + weekdayCN(day).slice(1) + '</span>' +
        '<span style="color:var(--ink-3)">' + list.map(exText).join(' / ') + '</span>' +
        '<em>' + list.reduce(function (s, x) { return s + x.min; }, 0) + ' 分钟</em></div>';
    }
    var wl = $('#exWeekList');
    if (wl) {
      wl.innerHTML = rows
        ? '<div class="tgroup-h" style="margin-top:14px">近 7 天</div>' + rows
        : '';
    }
  }
  $('#exType').addEventListener('change', syncExDist);
  syncExDist();
  $('#exAdd').addEventListener('click', function () {
    var type = $('#exType').value;
    var min = Math.max(0, Math.round(+$('#exMin').value || 0));
    var km = EX_DIST.indexOf(type) >= 0 ? Math.max(0, +$('#exKm').value || 0) : 0;
    if (!min && !km) { toast('时长和公里数，至少填一个'); return; }
    var d = ymd();
    if (!S.ex.log[d]) S.ex.log[d] = [];
    var rec = { type: type, min: min, t: hhmm(new Date()) };
    if (km) rec.km = km;
    S.ex.log[d].push(rec);
    $('#exKm').value = '';
    save(); renderEx(); toast(type + ' ' + (min ? min + ' 分钟' : '') + (km ? ' ' + km + ' 公里' : '') + '，记下了');
  });

  /* ---------- 学习打卡 ---------- */
  function studyWeekTotal() {
    var t = 0;
    for (var i = 6; i >= 0; i--) {
      t += (S.study.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + x.min; }, 0);
    }
    return t;
  }
  function renderStudyDiary() {
    var el = $('#studyDiary');
    if (!el) return;
    var today = S.studyDiary.filter(function (x) { return x.d === ymd(); });
    if (!today.length) {
      el.innerHTML = '<p class="empty">跟聊天窗说「我开始写X了」「我写完了，学到了Y」，这里会自动记下来。</p>';
      return;
    }
    el.innerHTML = today.slice().sort(function (a, b) { return (a.t || '') < (b.t || '') ? -1 : 1; }).map(function (x) {
      var done = x.phase === 'done';
      var row = '<div class="diary-item ' + (done ? 'done' : 'start') + '">' +
        '<span class="dot"></span><span class="txt"><b>' + (done ? '完成' : '开始') + ' · ' + esc(x.title) + '</b>';
      if (x.learned) row += '<em>学到了：' + esc(x.learned) + '</em>';
      row += '</span><span class="tm">' + (x.t || '') + '</span></div>';
      return row;
    }).join('');
  }
  function renderStudy() {
    var arr = S.study.log[ymd()] || [];
    $('#studyLog').innerHTML = arr.length
      ? arr.map(function (x) {
          return '<div class="ex-item"><span>' + x.type + ' · ' + x.min + ' 分钟</span><em>' + x.t + '</em></div>';
        }).join('')
      : '<p class="empty">今天还没记。学一会儿就点一下。</p>';
    renderStudyDiary();
    $('#studyWeek').textContent = '本周 ' + studyWeekTotal() + ' 分钟';

    var max = 1;
    for (var i = 6; i >= 0; i--) {
      var v0 = (S.study.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + x.min; }, 0);
      if (v0 > max) max = v0;
    }
    var bars = [];
    for (var j = 6; j >= 0; j--) {
      var dd = addDays(ymd(), -j);
      var vv = (S.study.log[dd] || []).reduce(function (s, x) { return s + x.min; }, 0);
      bars.push('<div class="wbar"><i class="' + (vv >= 25 ? 'ok' : '') + '" style="height:' +
        Math.max(3, Math.round(vv / max * 56)) + 'px"></i><span>' + dd.slice(5) + '</span></div>');
    }
    $('#studyWeekBars').innerHTML = bars.join('');
  }
  $('#studyAdd').addEventListener('click', function () {
    var type = $('#studyType').value;
    var min = Math.max(5, +$('#studyMin').value || 30);
    var d = ymd();
    if (!S.study.log[d]) S.study.log[d] = [];
    S.study.log[d].push({ type: type, min: min, t: hhmm(new Date()) });
    save(); renderStudy(); toast(type + ' ' + min + ' 分钟，记下了');
  });

  /* ---------- 化妆打卡 ---------- */
  function makeupStreak() {
    var n = 0, d = ymd();
    if (!S.makeup.log[d]) d = addDays(d, -1);
    for (var i = 0; i < 400; i++) {
      if (S.makeup.log[d]) { n++; d = addDays(d, -1); } else break;
    }
    return n;
  }
  function renderMakeup() {
    var rec = S.makeup.log[ymd()];
    var btn = $('#makeupToggle');
    btn.classList.toggle('on', !!rec);
    $('#makeupLabel').textContent = rec ? '今天化妆了' : '今天化妆了吗';
    $('#makeupTime').textContent = rec ? (rec.t + ' 标记') : '点一下标记';
    $('#makeupStreak').textContent = '连续 ' + makeupStreak() + ' 天';

    var bars = [];
    for (var j = 6; j >= 0; j--) {
      var dd = addDays(ymd(), -j);
      var on = !!S.makeup.log[dd];
      bars.push('<div class="wbar"><i class="' + (on ? 'ok' : '') + '" style="height:' +
        (on ? 44 : 5) + 'px;border-radius:50%' + '"></i><span>' + dd.slice(5) + '</span></div>');
    }
    $('#makeupWeek').innerHTML = bars.join('');

    var days = Object.keys(S.makeup.log).sort().reverse().slice(0, 7);
    $('#makeupLog').innerHTML = days.length
      ? days.map(function (d) {
          return '<div class="ex-item"><span>' + d.slice(5) + ' ' + weekdayCN(d).slice(1) + '</span>' +
            '<em>' + S.makeup.log[d].t + '</em></div>';
        }).join('')
      : '<p class="empty">还没有记录。</p>';
  }
  $('#makeupToggle').addEventListener('click', function () {
    var d = ymd();
    if (S.makeup.log[d]) {
      delete S.makeup.log[d];
      toast('撤销今天的标记');
    } else {
      S.makeup.log[d] = { t: hhmm(new Date()) };
      toast('化妆打卡，记下了');
    }
    save(); renderMakeup();
  });

  /* ---------- 经期 · 粉色棉花糖 ---------- */
  /* 数据：S.period.days = { 'YYYY-MM-DD': { flow:1-5, cramp:0-5 } }
     有记录的日子就算经期日；连续的日子自动归为一轮，用来看周期、预测下次。 */
  var pMonthDate = null;   /* 当前看的月份（Date，1 号） */
  var pSel = '';           /* 当前选中的某天 */

  function periodRuns() {
    var keys = Object.keys(S.period.days).sort();
    var runs = [];
    keys.forEach(function (d) {
      var last = runs[runs.length - 1];
      if (last && dayDiff(last.end, d) === 1) {
        last.end = d; last.len = dayDiff(last.start, d) + 1;
      } else {
        runs.push({ start: d, end: d, len: 1 });
      }
    });
    return runs;
  }
  function periodCycleDays() {
    var runs = periodRuns();
    if (runs.length < 2) return S.period.cycle || 28;
    var sum = 0;
    for (var i = 1; i < runs.length; i++) sum += dayDiff(runs[i - 1].start, runs[i].start);
    var avg = Math.round(sum / (runs.length - 1));
    return avg > 0 ? avg : 28;
  }
  function periodNext() {
    var runs = periodRuns();
    if (!runs.length) return null;
    var last = runs[runs.length - 1];
    return { start: addDays(last.start, periodCycleDays()), len: last.len || 5 };
  }
  /* 某天是不是经期（真/预测）：返回 { on, day, rec, predicted } */
  function periodInfo(date) {
    var rec = S.period.days[date];
    if (rec) {
      var n = 1;
      periodRuns().forEach(function (r) {
        if (date >= r.start && date <= r.end) n = dayDiff(r.start, date) + 1;
      });
      return { on: true, day: n, rec: rec, predicted: false };
    }
    var p = periodNext();
    if (p && date >= p.start && date <= addDays(p.start, p.len - 1)) {
      return { on: true, day: dayDiff(p.start, date) + 1, rec: null, predicted: true };
    }
    return { on: false };
  }
  var PERIOD_TIPS = [
    '第一天，别硬扛。热水袋先备好，任务砍一半也没关系。',
    '注意保暖，别太累啊。冷饮先放一放，早点躺下。',
    '量大的这两天，坐着慢一点，别赶时间。',
    '快过去了，今天松一点也不丢人。',
    '收尾了，补一杯温水，晚上早点睡。'
  ];
  function periodTip(day) {
    return PERIOD_TIPS[Math.min(day, PERIOD_TIPS.length) - 1] || PERIOD_TIPS[PERIOD_TIPS.length - 1];
  }
  function periodStatus() {
    var today = ymd(), info = periodInfo(today);
    if (info.on && !info.predicted) return { kind: 'on', day: info.day, text: '经期中 · 第 ' + info.day + ' 天' };
    var p = periodNext();
    if (p) {
      var gap = dayDiff(today, p.start);
      if (info.on && info.predicted) return { kind: 'pred', day: info.day, gap: gap, text: '预计来了 · 第 ' + info.day + ' 天' };
      if (gap <= 3) return { kind: 'soon', gap: gap, text: gap <= 0 ? '这两天就要来了' : '还有 ' + gap + ' 天要来' };
      return { kind: 'idle', gap: gap, text: '距下次还有 ' + gap + ' 天' };
    }
    return { kind: 'none', text: '还没记录，点开记一笔' };
  }

  function renderPeriod() {
    var st = periodStatus();
    var open = !!S.period.open;
    $('#periodStamp').textContent = open ? '收起棉花糖' : '点一下棉花糖展开';
    $('#periodBody').hidden = !open;
    $('#periodToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    $('#periodChev').textContent = open ? '收起' : '展开';
    $('#periodState').textContent = st.text;
    $('#periodTip').textContent = (st.kind === 'on')
      ? periodTip(st.day)
      : (st.kind === 'pred' ? periodTip(st.day) : (st.kind === 'none'
        ? '记经期、流量和痛经。不想看就先收着。'
        : '那天来了再记一笔，这里会自己往后推。'));

    var p = periodNext();
    var runs = periodRuns();
    $('#pStat').innerHTML = [
      '最近一次：<b>' + (runs.length ? runs[runs.length - 1].start.slice(5) : '—') + '</b>',
      '持续：<b>' + (runs.length ? runs[runs.length - 1].len : 0) + ' 天</b>',
      '周期：<b>' + periodCycleDays() + ' 天</b>',
      '下次预计：<b>' + (p ? p.start.slice(5) : '—') + '</b>'
    ].join(' · ');

    if (!open) return;
    if (!pMonthDate) {
      var t = new Date();
      pMonthDate = new Date(t.getFullYear(), t.getMonth(), 1);
    }
    if (!pSel) pSel = ymd();
    var y = pMonthDate.getFullYear(), m = pMonthDate.getMonth();
    $('#pMonth').textContent = y + ' 年 ' + (m + 1) + ' 月';

    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
    var lead = first.getDay();
    var cells = [];
    for (var i = 0; i < lead; i++) cells.push('<div class="pc-day blank"></div>');
    for (var d = 1; d <= days; d++) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(d);
      var info = periodInfo(ds);
      var cls = 'pc-day' + (info.on && !info.predicted ? ' on' : '') + (info.predicted ? ' pred' : '') +
        (ds === ymd() ? ' today' : '') + (ds === pSel ? ' sel' : '');
      var dots = '';
      if (info.on) {
        var n = info.rec ? Math.max(1, Math.min(5, info.rec.flow || 1)) : 2;
        dots = '<span class="dots">' + new Array(n + 1).join('<i></i>') + '</span>';
      }
      cells.push('<div class="' + cls + '" data-d="' + ds + '"><span class="dnum">' + d + '</span>' + dots + '</div>');
    }
    $('#pCal').innerHTML = cells.join('');

    /* 选中那天的流量 / 痛经 */
    var rec = S.period.days[pSel];
    var pinfo = periodInfo(pSel);
    if (!rec) {
      $('#pDay').innerHTML = '<div class="pday-empty"><b>' + pSel.slice(5) + ' ' +
        weekdayCN(pSel) + '</b> · ' + (pinfo.on && pinfo.predicted ? '预测经期，还没记' : '不是经期日') +
        '。点日期可以标记。</div>';
    } else {
      var flow = rec.flow || 0, cramp = rec.cramp || 0;
      var h = '<div class="prow"><b>' + pSel.slice(5) + ' ' + weekdayCN(pSel) + '</b>' +
        '<span class="pday-note">经期第 ' + pinfo.day + ' 天</span>' +
        '<button class="pbtn" id="pCancel" type="button">取消这天</button></div>';
      h += '<div class="prow"><label>流量</label><span class="picons" data-k="flow">';
      for (var f = 1; f <= 5; f++) h += '<button type="button" class="pic drop' + (f <= flow ? ' on' : '') +
        '" data-v="' + f + '" aria-label="流量 ' + f + '"></button>';
      h += '</span></div>';
      h += '<div class="prow"><label>痛经</label><span class="picons" data-k="cramp">';
      for (var c = 1; c <= 5; c++) h += '<button type="button" class="pic bolt' + (c <= cramp ? ' on' : '') +
        '" data-v="' + c + '" aria-label="痛经 ' + c + '"></button>';
      h += '</span></div>';
      $('#pDay').innerHTML = h;
    }
  }
  $('#periodToggle').addEventListener('click', function () {
    S.period.open = !S.period.open;
    if (S.period.open && !pSel) pSel = ymd();
    save(); renderPeriod();
  });
  $('#pPrev').addEventListener('click', function () {
    pMonthDate = new Date(pMonthDate.getFullYear(), pMonthDate.getMonth() - 1, 1);
    renderPeriod();
  });
  $('#pNext').addEventListener('click', function () {
    pMonthDate = new Date(pMonthDate.getFullYear(), pMonthDate.getMonth() + 1, 1);
    renderPeriod();
  });
  $('#pCal').addEventListener('click', function (e) {
    var cell = e.target.closest && e.target.closest('[data-d]');
    if (!cell) return;
    var d = cell.dataset.d;
    if (S.period.days[d]) {
      /* 已经是经期日：再点取消 */
      delete S.period.days[d];
      toast('取消 ' + d.slice(5) + ' 的经期标记');
    } else {
      S.period.days[d] = { flow: 3, cramp: 0 };
      toast('记下了 ' + d.slice(5) + '，流量先按中等算');
    }
    pSel = d;
    save(); renderPeriod(); renderPlan();
  });
  $('#pDay').addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'pCancel') {
      delete S.period.days[pSel];
      save(); renderPeriod(); renderPlan();
      toast('取消这天的记录');
      return;
    }
    var box = btn.closest('.picons');
    if (!box || !pSel || !S.period.days[pSel]) return;
    var k = box.dataset.k, v = +btn.dataset.v;
    var rec = S.period.days[pSel];
    rec[k] = (rec[k] === v) ? 0 : v;   /* 点同一级再点一次清零 */
    save(); renderPeriod(); renderPlan();
  });

  /* ---------- 早睡打卡 · 一周渐进计划 ---------- */
  function bedMin(t) {
    var p = (t || '00:00').split(':');
    var m = (+p[0]) * 60 + (+p[1]);
    if (m < 12 * 60) m += 24 * 60;   /* 00:xx / 01:xx 视为次日凌晨 */
    return m;
  }
  function sleepTargetOn(d) {
    var plan = SC && SC.routine && SC.routine.sleepPlan;
    if (!plan || !plan.length) return '00:30';
    var hit = plan.filter(function (x) { return x.d === d; })[0];
    if (hit) return hit.target;
    if (d < plan[0].d) return plan[0].target;
    return plan[plan.length - 1].target;
  }
  function renderSleep() {
    var box = $('#sleepPlan');
    if (!box || !SC || !SC.routine || !SC.routine.sleepPlan) return;
    var today = ymd();
    var plan = SC.routine.sleepPlan;
    var html = plan.map(function (x) {
      var rec = S.sleep.log[x.d];
      var isToday = x.d === today;
      var passed = x.d < today;
      var st = '';
      if (rec) {
        var diff = bedMin(rec.t) - bedMin(x.target);
        st = diff <= 15 ? '<span class="sp-ok">达标</span>'
           : diff <= 45 ? '<span class="sp-mid">晚 ' + diff + ' 分</span>'
           : '<span class="sp-late">晚 ' + diff + ' 分</span>';
      } else if (passed) st = '<span class="sp-miss">未记录</span>';
      else if (isToday) st = '<span class="sp-today">今晚</span>';
      else st = '<span class="sp-wait">待打卡</span>';
      var wd = weekdayCN(x.d);
      return '<div class="sleep-row' + (isToday ? ' today' : '') + '">' +
        '<span class="sp-date">' + x.d.slice(5) + ' <em>' + wd + '</em></span>' +
        '<span class="sp-goal">目标 <b>' + x.target + '</b></span>' +
        '<span class="sp-actual">' + (rec ? '实际 ' + rec.t : '<input type="time" class="sleep-time" data-d="' + x.d + '" value="' + x.target + '" step="300">') + '</span>' +
        '<span class="sp-st">' + st + '</span>' +
        '<button class="sp-btn" data-sleep="' + x.d + '" type="button">' + (rec ? '改' : '记') + '</button>' +
        '</div>';
    }).join('');
    box.innerHTML = html;
    var done = plan.filter(function (x) {
      var rec = S.sleep.log[x.d];
      return rec && (bedMin(rec.t) - bedMin(x.target) <= 15);
    }).length;
    $('#sleepStreak').textContent = '本周达标 ' + done + '/' + plan.length;
  }
  function saveSleepDay(d) {
    var input = $('.sleep-time[data-d="' + d + '"]');
    var t = input ? input.value : (S.sleep.log[d] ? S.sleep.log[d].t : '00:30');
    if (!t) { toast('先选实际躺下时间'); return; }
    S.sleep.log[d] = { t: t, target: sleepTargetOn(d), at: hhmm(new Date()) };
    save(); renderSleep();
    var diff = bedMin(t) - bedMin(sleepTargetOn(d));
    toast(diff <= 15 ? '达标，比目标还早或差不多，真棒' : '记下了，明天再提前一点就好');
  }
  $('#sleepPlan').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sleep]');
    if (b) saveSleepDay(b.dataset.sleep);
  });

  /* ---------- 脖子前倾矫正：每日打卡 + 感受 + 七天一问体态 ---------- */
  /* 数据：S.neck.log = { 'YYYY-MM-DD': { t:'HH:MM', feel:'放松', moves:['chin'] } }
     S.neck.checks = [ { d:'YYYY-MM-DD', v:'略有好转', note:'' } ]  每 7 天一条 */
  var NECK_FEELS = ['放松', '舒适', '没感觉', '酸胀', '更紧', '头晕'];
  var NECK_MOVES = [
    { k: 'chin', n: '收下巴 chin tuck', s: '靠墙站，下巴往回缩，3 × 15 次' },
    { k: 'towel', n: '颈后毛巾卷', s: '仰卧垫毛巾卷，颈后靠住，3 分钟' },
    { k: 'pec', n: '胸小肌松解', s: '网球靠墙压在锁骨下方，每侧 60 秒' },
    { k: 'trap', n: '上斜方肌拉伸', s: '手扶椅沿，头侧倾，每侧 30 秒 × 2' },
    { k: 'angel', n: '靠墙天使', s: '后脑、肩、臀贴墙，手臂上下滑 10 次' }
  ];
  var NECK_TREND = ['明显好转', '略有好转', '没变化', '更紧', '说不清'];
  var nkPick = '';   /* 七天一问里刚点的选项，点「记下」才写库 */

  function neckWeekCount() {
    var n = 0;
    for (var i = 0; i < 7; i++) if (S.neck.log[addDays(ymd(), -i)]) n++;
    return n;
  }
  function neckStreak() {
    var n = 0, d = ymd();
    if (!S.neck.log[d]) d = addDays(d, -1);
    for (var i = 0; i < 200; i++) {
      if (S.neck.log[d]) { n++; d = addDays(d, -1); } else break;
    }
    return n;
  }
  function neckLastCheck() {
    var c = S.neck.checks.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1 });
    return c.length ? c[c.length - 1] : null;
  }
  /* 距上次复查的天数；没查过就以第一次打卡为基准（不然永远问不出来） */
  function neckBase() {
    var last = neckLastCheck();
    if (last) return last.d;
    var keys = Object.keys(S.neck.log).sort();
    return keys.length ? keys[0] : null;
  }
  function neckCheckGap() {
    var base = neckBase();
    return base ? dayDiff(base, ymd()) : null;
  }
  function renderNeck() {
    var rec = S.neck.log[ymd()];
    var btn = $('#neckToggle');
    btn.classList.toggle('on', !!rec);
    $('#neckLabel').textContent = rec ? '今天练过了' : '今天练了吗';
    $('#neckTime').textContent = rec ? (rec.t + ' 标记') : '点一下标记';
    var st = neckStreak();
    $('#neckStamp').textContent = '本周 ' + neckWeekCount() + ' 次' + (st > 1 ? ' · 连续 ' + st + ' 天' : '');

    /* 感受：点一下就直接记今天（省一步） */
    $('#neckFeel').innerHTML = NECK_FEELS.map(function (f) {
      var on = rec && rec.feel === f;
      return '<button class="nk-chip' + (f === '头晕' ? ' warn' : '') + (on ? ' on' : '') +
        '" type="button" data-feel="' + f + '">' + f + '</button>';
    }).join('');

    var bars = [];
    for (var j = 6; j >= 0; j--) {
      var dd = addDays(ymd(), -j);
      var on = !!S.neck.log[dd];
      bars.push('<div class="wbar"><i class="' + (on ? 'ok' : '') + '" style="height:' +
        (on ? 44 : 5) + 'px"></i><span>' + dd.slice(5) + '</span></div>');
    }
    $('#neckWeek').innerHTML = bars.join('');

    var got = (rec && rec.moves) || [];
    $('#neckMoves').innerHTML = '<div class="nk-moves-h">今天练了什么（可不勾）</div>' +
      NECK_MOVES.map(function (m) {
        return '<button class="nk-move' + (got.indexOf(m.k) > -1 ? ' on' : '') +
          '" type="button" data-move="' + m.k + '"><b>' + m.n + '</b><em>' + m.s + '</em></button>';
      }).join('');

    /* 七天一问 */
    var gap = neckCheckGap(), last = neckLastCheck();
    if (gap === null) {
      $('#neckCheck').innerHTML = '<div class="nk-due">' +
        '<div class="nk-due-h"><b>还没开始，先记个底</b><em>练满 7 天再问</em></div>' +
        '<p class="nk-due-t">贴墙站直，看后脑能不能碰上墙、下巴是不是先碰到。练完第一次打卡，7 天后回来对比。</p></div>';
    } else if (gap >= 7) {
      $('#neckCheck').innerHTML = '<div class="nk-due on">' +
        '<div class="nk-due-h"><b>' + (last ? '该复查体态了' : '第一次体态复查') + '</b><em>距上次 ' + gap + ' 天</em></div>' +
        '<p class="nk-due-t">对着镜子或贴墙站：后脑离墙的距离、下巴前伸的程度，比 ' +
        esc((last ? last.d : neckBase()).slice(5)) + ' 那次怎么样？</p>' +
        '<div class="nk-feel nk-trend">' + NECK_TREND.map(function (v) {
          return '<button class="nk-chip' + (nkPick === v ? ' on' : '') + '" type="button" data-trend="' + v + '">' + v + '</button>';
        }).join('') + '</div>' +
        '<div class="nk-note"><input id="neckNote" placeholder="哪里变了（可不填）"><button class="btn" id="neckSaveCheck">记下</button></div></div>';
    } else if (last) {
      $('#neckCheck').innerHTML = '<div class="nk-due">' +
        '<div class="nk-due-h"><b>上次复查 ' + esc(last.d.slice(5)) + '</b><em>' +
        esc(last.v || '—') + ' · 还有 ' + (7 - gap) + ' 天再问</em></div>' +
        (last.note ? '<p class="nk-due-t">' + esc(last.note) + '</p>' : '') + '</div>';
    } else {
      $('#neckCheck').innerHTML = '<div class="nk-due">' +
        '<div class="nk-due-h"><b>7 天后再问体态</b><em>还有 ' + (7 - gap) + ' 天</em></div>' +
        '<p class="nk-due-t">这 7 天先照表练，别急着比。到时候再看后脑离墙的距离有没有变。</p></div>';
    }

    var days = Object.keys(S.neck.log).sort().reverse().slice(0, 7);
    $('#neckLog').innerHTML = days.length
      ? days.map(function (d) {
          var r = S.neck.log[d];
          var mv = (r.moves || []).length;
          return '<div class="ex-item"><span>' + d.slice(5) + ' ' + weekdayCN(d).slice(1) + '</span>' +
            '<span style="color:var(--ink-3)">' + esc(r.feel || '没记感受') +
            (mv ? ' · ' + mv + ' 个动作' : '') + '</span><em>' + esc(r.t || '') + '</em></div>';
        }).join('')
      : '<p class="empty">还没练过。第一次就从收下巴开始，10 分钟够。</p>';
  }
  function neckMarkToday() {
    var d = ymd();
    if (!S.neck.log[d]) S.neck.log[d] = { t: hhmm(new Date()), feel: '', moves: [] };
    return S.neck.log[d];
  }
  $('#neckToggle').addEventListener('click', function () {
    var d = ymd();
    if (S.neck.log[d]) {
      delete S.neck.log[d];
      toast('撤销今天的标记');
    } else {
      neckMarkToday();
      toast('练完记下了，感受点一下');
    }
    save(); renderNeck();
  });
  $('#neckFeel').addEventListener('click', function (e) {
    var b = e.target.closest('[data-feel]');
    if (!b) return;
    var rec = neckMarkToday(), f = b.dataset.feel;
    rec.feel = rec.feel === f ? '' : f;
    save(); renderNeck();
    toast(f === '头晕' ? '头晕就先停，别硬练，明天再看' : (rec.feel ? '感受记下了：' + rec.feel : '清掉了感受'));
  });
  $('#neckMoves').addEventListener('click', function (e) {
    var b = e.target.closest('[data-move]');
    if (!b) return;
    var rec = neckMarkToday(), k = b.dataset.move;
    if (!rec.moves) rec.moves = [];
    var i = rec.moves.indexOf(k);
    if (i > -1) rec.moves.splice(i, 1); else rec.moves.push(k);
    save(); renderNeck();
  });
  $('#neckCheck').addEventListener('click', function (e) {
    var t = e.target.closest('[data-trend]');
    if (t) { nkPick = nkPick === t.dataset.trend ? '' : t.dataset.trend; renderNeck(); return; }
    if (e.target.id === 'neckSaveCheck') {
      if (!nkPick) { toast('先选一个变化'); return; }
      var note = ($('#neckNote') || {}).value || '';
      S.neck.checks.push({ d: ymd(), v: nkPick, note: note.trim() });
      nkPick = '';
      save(); renderNeck();
      toast('复查记下了，7 天后再问一次');
    }
  });

  /* ---------- 计时器 ---------- */
  /* 数据：S.timer = { total, endAt, leftMs, running, paused, alarm, kind, atLabel, task, hist:[] }
     时间一律用 endAt 时间戳算，切视图/页面挂后台都不会漂。 */
  var TM = S.timer;
  var tmMin = 25, tmCtx = null, tmTitleTimer = null, tmEndTimer = null;

  function tmFmt(ms) {
    var t = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(t / 60), s = t % 60;
    if (m >= 60) return Math.floor(m / 60) + ':' + pad(m % 60) + ':' + pad(s);
    return pad(m) + ':' + pad(s);
  }
  function tmLeft() {
    return TM.running ? Math.max(0, TM.endAt - Date.now()) : Math.max(0, TM.leftMs || 0);
  }
  function tmCtxReady() {
    if (!tmCtx) { try { tmCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { tmCtx = null; } }
    if (tmCtx && tmCtx.state === 'suspended') { try { tmCtx.resume(); } catch (e) {} }
    return tmCtx;
  }
  function tmBeep(times) {
    var ac = tmCtxReady();
    if (!ac) return;
    for (var i = 0; i < (times || 3); i++) {
      (function (i) {
        setTimeout(function () {
          try {
            var o = ac.createOscillator(), g = ac.createGain();
            o.type = 'sine'; o.frequency.value = i === 2 ? 880 : 660;
            g.gain.setValueAtTime(0.0001, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.22, ac.currentTime + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.45);
            o.connect(g); g.connect(ac.destination);
            o.start(); o.stop(ac.currentTime + 0.5);
          } catch (e) {}
        }, i * 620);
      })(i);
    }
  }
  function tmFlashTitle(label) {
    if (tmTitleTimer) clearInterval(tmTitleTimer);
    var on = false;
    tmTitleTimer = setInterval(function () { on = !on; document.title = on ? '⏰ 到点 ' + label : '　'; }, 900);
  }
  function tmStopTitle() { if (tmTitleTimer) { clearInterval(tmTitleTimer); tmTitleTimer = null; } }
  function tmArm() {
    clearTimeout(tmEndTimer);
    if (!TM.running) return;
    var left = Math.max(0, TM.endAt - Date.now());
    tmEndTimer = setTimeout(function () { if (TM.running && tmLeft() <= 0) tmFinish(); }, left + 60);
  }
  function tmRender() {
    var ring = $('#tmRing');
    if (!ring) return;
    var left = tmLeft();
    var idle = !TM.alarm && !TM.running && !TM.paused && !(TM.leftMs > 0);
    var total = TM.total || tmMin * 60000 || 1;
    var p = TM.alarm ? 100 : idle ? 0 : Math.max(0, Math.min(100, (1 - left / total) * 100));
    var shown = idle ? tmMin * 60000 : left;
    ring.style.setProperty('--p', p.toFixed(2));
    ring.classList.toggle('tm-warn', !!(TM.alarm || (TM.running && left <= 60000)));
    $('#tmNum').textContent = TM.alarm ? '00:00' : tmFmt(shown);
    $('#tmMode').textContent = TM.alarm ? 'DONE'
      : TM.kind === 'at' ? 'AT ' + (TM.atLabel || '') : (TM.paused ? 'PAUSED' : (total >= 1500000 ? 'FOCUS' : 'BREAK'));
    $('#tmTask').textContent = TM.task || '在做什么？';
    $('#tmStamp').textContent = TM.running ? '计时中' : TM.paused ? '暂停' : TM.alarm ? '已到点' : '空闲';
    if (TM.kind === 'at' && TM.atLabel) $('#tmAtStamp').textContent = TM.atLabel + (TM.alarm ? ' 已提醒' : ' 已定');
    var live = TM.running || TM.paused || TM.alarm || TM.leftMs > 0;
    $('#tmGo').hidden = TM.running;
    $('#tmPause').hidden = !(TM.running || TM.paused);
    $('#tmPlus').hidden = !live;
    $('#tmStop').hidden = !live;
    $('#tmPause').textContent = TM.paused ? '继续' : '暂停';
    $('#tmGo').textContent = TM.leftMs > 0 ? '继续' : '开始';
    document.title = TM.running ? tmFmt(left) + ' · ' + (TM.task || '计时中')
      : TM.alarm ? '⏰ 到点 · ' + (TM.task || '') : '豆丁の秘密基地';
    if (TM.running) tmStopTitle();
  }
  function tmPushHist(rec) {
    TM.hist.unshift(rec);
    if (TM.hist.length > 80) TM.hist.length = 80;
    renderTmHist();
  }
  function renderTmHist() {
    var box = $('#tmHist');
    if (!box) return;
    if (!TM.hist.length) {
      box.innerHTML = '<p class="empty">还没有。点上面「开始」，这里会自动记。</p>';
    } else {
      box.innerHTML = TM.hist.map(function (h) {
        return '<div class="ex-item"><span>' + esc(h.t) + ' ' + esc(h.task || '计时') + '</span>' +
          '<em class="' + (h.done ? '' : 'tm-bad') + '">' +
          (h.kind === 'at' ? '到点提醒' : h.min + ' 分钟') + (h.done ? '' : ' · 未完成') + '</em></div>';
      }).join('');
    }
    var today = ymd();
    var n = TM.hist.filter(function (h) { return h.done && h.d === today; }).length;
    $('#tmCount').textContent = TM.hist.length ? TM.hist.filter(function (h) { return h.done; }).length + ' 次完成' : '0 次';
  }
  function tmStart(ms, kind, label) {
    TM.alarm = false; TM.total = ms; TM.leftMs = ms;
    TM.endAt = Date.now() + ms;
    TM.running = true; TM.paused = false;
    TM.kind = kind || 'count'; TM.atLabel = label || '';
    TM.task = ($('#tmName').value || '').trim() || TM.task || '';
    tmCtxReady();
    tmStopTitle();
    save(); tmRender(); tmArm();
  }
  function tmFinish() {
    TM.running = false; TM.paused = false; TM.leftMs = 0; TM.alarm = true;
    clearTimeout(tmEndTimer);
    var label = TM.task || (TM.kind === 'at' ? '到点提醒' : '计时结束');
    tmBeep(3);
    toast('⏰ 到点了：' + label);
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('到点了：' + label, {
          body: TM.kind === 'at' ? TM.atLabel + ' 的提醒' : '这一轮专注 ' + Math.round((TM.total || 0) / 60000) + ' 分钟',
          requireInteraction: true
        });
      }
    } catch (e) {}
    tmPushHist({ d: ymd(), t: hhmm(new Date()), task: label,
      min: Math.round((TM.total || 0) / 60000), kind: TM.kind, done: true });
    save(); tmRender(); tmFlashTitle(label);
  }
  function renderTimer() {
    if (!$('#tmRing')) return;
    if (!TM.running && !TM.paused && TM.leftMs && TM.leftMs < 1000) TM.leftMs = 0;
    if (TM.task) $('#tmName').value = TM.task;
    if (TM.running && tmLeft() <= 0) tmFinish();
    else if (TM.running) tmArm();
    renderTmHist();
    tmRender();
  }
  if ($('#tmGo')) {
    $('#tmGo').addEventListener('click', function () {
      tmCtxReady();
      if (TM.leftMs > 0) {
        TM.alarm = false; TM.endAt = Date.now() + TM.leftMs;
        TM.running = true; TM.paused = false;
        tmStopTitle(); save(); tmRender(); tmArm(); return;
      }
      tmStart((tmMin || 25) * 60000, 'count');
    });
    $('#tmPause').addEventListener('click', function () {
      if (TM.paused) {
        TM.alarm = false; TM.endAt = Date.now() + TM.leftMs;
        TM.running = true; TM.paused = false; tmStopTitle();
      } else {
        TM.leftMs = Math.max(0, TM.endAt - Date.now());
        TM.running = false; TM.paused = true;
        clearTimeout(tmEndTimer);
      }
      save(); tmRender();
    });
    $('#tmPlus').addEventListener('click', function () {
      TM.alarm = false; tmStopTitle();
      TM.total += 300000;
      if (TM.running) TM.endAt += 300000; else TM.leftMs += 300000;
      save(); tmRender(); tmArm();
    });
    $('#tmStop').addEventListener('click', function () {
      if (TM.alarm) {
        TM.alarm = false; TM.leftMs = 0; tmStopTitle(); save(); tmRender(); return;
      }
      var used = Math.max(0, (TM.total || 0) - tmLeft());
      TM.running = false; TM.paused = false; TM.leftMs = 0;
      clearTimeout(tmEndTimer);
      if (used > 60000) tmPushHist({ d: ymd(), t: hhmm(new Date()), task: TM.task || '计时',
        min: Math.round(used / 60000), kind: TM.kind, done: false });
      save(); tmRender();
    });
    $('#tmQuick').addEventListener('click', function (e) {
      var b = e.target.closest('[data-min]');
      if (!b) return;
      tmMin = +b.dataset.min || 25;
      Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); });
      if (TM.running || TM.paused) tmStart(tmMin * 60000, 'count');
      else { TM.total = tmMin * 60000; TM.leftMs = 0; TM.alarm = false; save(); tmRender(); }
    });
    $('#tmName').addEventListener('input', function () {
      TM.task = this.value.trim();
      $('#tmTask').textContent = TM.task || '在做什么？';
      save();
    });
    $('#tmAtGo').addEventListener('click', function () {
      var v = $('#tmAtTime').value;
      if (!v) { toast('先选一个时刻'); return; }
      var q = v.split(':'), target = new Date();
      target.setHours(+q[0], +q[1], 0, 0);
      if (target.getTime() <= Date.now()) target.setDate(target.getDate() + 1);
      var ms = target.getTime() - Date.now();
      if (ms < 60000) { toast('这个点太近了，换一个'); return; }
      tmStart(ms, 'at', v);
      $('#tmAtStamp').textContent = v + (target.getDate() !== new Date().getDate() ? ' 明天' : ' 今天');
      toast('定上了：' + v + ' 提醒你');
    });
    $('#tmCopy').addEventListener('click', function () {
      var txt = TM.hist.map(function (h) {
        return h.t + ' ' + (h.task || '计时') + ' ' + (h.kind === 'at' ? '到点提醒' : h.min + ' 分钟') + (h.done ? '' : '（未完成）');
      }).join('\n') || '今天还没有计时记录';
      try {
        navigator.clipboard.writeText(txt).then(function () { toast('复制好了，粘给我就行'); },
          function () { toast(txt.slice(0, 40)); });
      } catch (e) { toast(txt.slice(0, 40)); }
    });
    $('#tmClear').addEventListener('click', function () {
      TM.hist = []; save(); renderTmHist(); toast('计时记录清空了');
    });
  }
  /* 第一次点页面就把音频解锁，不然到点没声音 */
  document.addEventListener('pointerdown', function () { tmCtxReady(); }, { once: true });
  setInterval(function () {
    if (TM.running) { if (tmLeft() <= 0) tmFinish(); else tmRender(); }
  }, 250);

  /* ---------- 周一早八前法语复习督促 ---------- */
  function renderMonday() {
    var m = SC && SC.frenchMonday;
    if (!m || !$('#mondayList')) return;
    S.meta = S.meta || {};
    if (!S.meta.mondayDone) S.meta.mondayDone = {};
    var box = $('#mondayList');
    box.innerHTML = m.items.map(function (x, i) {
      var done = !!S.meta.mondayDone[i];
      return '<div class="monday-item' + (done ? ' done' : '') + '" data-i="' + i + '">' +
        '<b>' + (done ? '✓ ' : '○ ') + '第 ' + (i + 1) + ' 项</b>' + x + '</div>';
    }).join('');
    var left = dayDiff(ymd(), m.deadline.slice(0, 10));
    $('#mondayStamp').textContent = left >= 0 ? ('距周一早八 ' + left + ' 天') : '周一早八已过';
  }
  $('#mondayList').addEventListener('click', function (e) {
    var it = e.target.closest('.monday-item');
    if (!it) return;
    var i = it.dataset.i;
    S.meta.mondayDone[i] = !S.meta.mondayDone[i];
    save(); renderMonday();
  });

  /* ---------- 课表 · 期末排班 ---------- */
  var SC = window.WB_SCHEDULE || null;

  /* 聊天里说的睡觉时间：按天合并进早睡打卡，已有记录不覆盖（除非 force） */
  (function applySleepInbox() {
    var box = window.WB_SLEEP_INBOX;
    if (!box || !box.length) return;
    var changed = false;
    box.forEach(function (x) {
      if (!x || !x.d || !x.t) return;
      var cur = S.sleep.log[x.d];
      if (cur && cur.t === x.t) return;
      if (cur && !x.force) return;
      S.sleep.log[x.d] = { t: x.t, target: sleepTargetOn(x.d), at: x.at || '', note: x.note || '聊天回复' };
      changed = true;
    });
    if (changed) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  })();

  function weekdayKey(d) { return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][(d || new Date()).getDay()]; }
  var schedDay = weekdayKey();
  function renderSchedule() {
    var box = $('#schedCourses'), examBox = $('#examList');
    if (!SC || !SC.courses || !SC.exams) {
      box.innerHTML = '<p class="sched-empty">课表数据没载入。刷新一下页面；还不行就先点「备份」保存数据。</p>';
      examBox.innerHTML = '<p class="sched-empty">期末排班数据没载入。</p>';
      $('#schedStamp').textContent = '未载入';
      return;
    }
    $$('#schedTabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.day === schedDay); });
    var list = SC.courses[schedDay] || [];
    box.innerHTML = list.length
      ? list.map(function (c) {
          return '<div class="sched-item"><span class="p">' + c.p + '</span>' +
            '<span class="n">' + c.name + (c.note ? ' <em style="font-size:11px;color:var(--ink-3)">· ' + c.note + '</em>' : '') + '</span>' +
            '<span class="pl">' + c.place + '</span></div>';
        }).join('')
      : '<p class="sched-empty">' + schedDay + '没有课，适合安排复习和番茄专注。</p>';
    var today = ymd();
    var exams = SC.exams.slice().filter(function (e) { return e.date; }).sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.time || '') < (b.time || '') ? -1 : 1;
    });
    examBox.innerHTML = exams.map(function (e) {
      var left = dayDiff(today, e.date);
      var soon = left >= 0 && left <= 7;
      var tail = left < 0 ? ' · 已过 ' + Math.abs(left) + ' 天' : left === 0 ? ' · 就是今天' : ' · 还有 ' + left + ' 天';
      return '<div class="exam-item' + (soon ? ' soon' : '') + '"><span class="d">' + e.date.slice(5) + '</span>' +
        '<span class="n">' + e.name + '</span>' +
        '<span class="t">' + e.time + tail + '</span></div>';
    }).join('');
    $('#schedStamp').textContent = '已导入 ' + exams.length + ' 场 · 今天' + schedDay;
  }
  $$('#schedTabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      schedDay = b.dataset.day;
      renderSchedule();
    });
  });

  /* =========================================================
     04 任务台 · DDL / 信息收件箱
     ========================================================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function parseHintDate(hint) {
    if (!hint) return '';
    var s = String(hint), now = new Date(), today = ymd(now);
    var full = s.match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (full) return ymd(new Date(+full[1], +full[2] - 1, +full[3]));
    var md = s.match(/(\d{1,2})[-/.月](\d{1,2})/);
    if (md) {
      var m = +md[1], d = +md[2];
      var y = now.getFullYear();
      var candidate = new Date(y, m - 1, d);
      if (dayDiff(today, ymd(candidate)) < -30) candidate = new Date(y + 1, m - 1, d);
      return ymd(candidate);
    }
    if (s.indexOf('今天') > -1) return today;
    if (s.indexOf('明天') > -1) return addDays(today, 1);
    if (s.indexOf('后天') > -1) return addDays(today, 2);
    var wk = s.match(/周([一二三四五六日天])|星期([一二三四五六日天])/);
    if (wk) {
      var key = wk[1] || wk[2];
      var idx = ['日', '一', '二', '三', '四', '五', '六'].indexOf(key);
      var diff = (idx - now.getDay() + 7) % 7;
      if (s.indexOf('下周') > -1) diff += 7;
      else if (diff === 0) diff = 7;
      return addDays(today, diff);
    }
    if (s.indexOf('下周') > -1) return addDays(today, 7);
    return '';
  }
  function ddlItems() {
    var out = [], today = ymd();
    (S.ddl || []).forEach(function (d, i) {
      if (!d || !d.title) return;
      out.push({ key: 'c' + i, title: d.title, date: d.date || '', time: d.time || '',
        kind: d.kind || '其他', source: '手写记的', custom: true, index: i, done: !!d.done });
    });
    S.tasks.forEach(function (t) {
      if (!t.ddl) return;
      out.push({ key: 't' + t.id, title: t.title, date: t.ddl, time: '',
        kind: t.cat || '其他', source: '任务台', tid: t.id, done: !!t.done });
    });
    if (SC && SC.exams) SC.exams.forEach(function (e) {
      if (!e.date) return;
      if (S.tasks.some(function (t) { return t.cat === '考试' && t.ddl === e.date && t.title.indexOf(e.name) > -1; })) return;
      out.push({ key: 'e' + e.code + e.date, title: e.name, date: e.date, time: e.time || '',
        kind: '考试', source: '期末排班', done: false });
    });
    var seen = {};
    out = out.filter(function (x) {
      var k = x.date + '|' + String(x.title).replace(/\s/g, '');
      if (seen[k]) return false;
      seen[k] = 1; return true;
    });
    out.sort(function (a, b) {
      if ((a.date || '9999') !== (b.date || '9999')) return (a.date || '9999') < (b.date || '9999') ? -1 : 1;
      return (a.time || '') < (b.time || '') ? -1 : 1;
    });
    return out;
  }
  function renderDDL() {
    var list = ddlItems(), today = ymd();
    var soon = list.filter(function (x) { var n = x.date ? dayDiff(today, x.date) : 99; return n >= 0 && n <= 7; }).length;
    $('#ddlStamp').textContent = list.length + ' 条 · 7 天内 ' + soon + ' 条';
    $('#ddlList').innerHTML = list.length ? list.map(function (x) {
      var n = x.date ? dayDiff(today, x.date) : null;
      var cls = n === null ? '' : n < 0 ? ' past' : n <= 7 ? ' soon' : '';
      var left = n === null ? '待定' : n < 0 ? '已过 ' + Math.abs(n) + ' 天' : n === 0 ? '今天' : n === 1 ? '明天' : '还有 ' + n + ' 天';
      return '<div class="ddl-item' + (x.done ? ' done' : '') + '">' +
        '<div class="left' + cls + '"><b>' + left + '</b>' + (x.date ? x.date.slice(5) : '—') + '</div>' +
        '<div><div class="ttl">' + esc(x.title) + '</div>' +
        '<div class="meta">' + esc(x.kind) + (x.time ? ' · ' + esc(x.time) : '') + ' · ' + esc(x.source) + (x.done ? ' · 已完成' : '') + '</div></div>' +
        '<div class="ddl-ops">' + (x.date ? '<button type="button" data-jump="' + x.date + '">排这天</button>' : '') +
        (x.custom ? '<button type="button" data-del="' + x.index + '">删</button>' : '') + '</div></div>';
    }).join('') : '<p class="ddl-empty">还没有 DDL。在上面记一条，或从下方信息收件箱提取。</p>';
  }
  $('#ddlAdd').addEventListener('click', function () {
    var title = $('#ddlTitle').value.trim();
    if (!title) { toast('先写一下是什么事'); return; }
    S.ddl.push({ title: title, date: $('#ddlDate').value, time: $('#ddlTime').value,
      kind: $('#ddlKind').value, done: false });
    $('#ddlTitle').value = ''; $('#ddlTime').value = '';
    save(); renderDDL(); renderPlan(); syncChrome(); toast('记在 DDL 小本子里了');
  });
  $('#ddlList').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.jump) { planDate = b.dataset.jump; $('#planDate').value = planDate; renderPlan(); toast('已切到 ' + planDate); }
    if (b.dataset.del !== undefined) {
      S.ddl.splice(+b.dataset.del, 1); save(); renderDDL(); renderPlan(); toast('删掉了');
    }
  });

  var inboxEvents = [], pendingImages = [];
  var CAT_LABEL = { deadline: 'DDL', exam: '考试', signup: '报名', class_change: '调课',
    activity: '活动', homework: '作业', other: '事项' };
  var CAT_RULES = {
    deadline: ['截止', 'ddl', '到期', '最后日期', '提交', '前交', '交作业'],
    exam: ['考试', '测验', 'quiz', '期末考', '理论考'],
    signup: ['报名', '名额', '开放报名', '抢占'],
    class_change: ['调课', '停课', '补课', '改时间', '改为'],
    activity: ['活动', '志愿', '社团', '讲座'],
    homework: ['作业', '练习册', 'vlog', '听音频', 'shadow', '复述', '听力']
  };
  var ACTION_WORDS = ['需要', '请', '务必', '必须', '提交', '完成', '记得'];
  function detectCat(line) {
    var low = line.toLowerCase();
    for (var k in CAT_RULES) {
      if (CAT_RULES[k].some(function (w) { return low.indexOf(w.toLowerCase()) > -1; })) return k;
    }
    return 'other';
  }
  function extractEvents(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (s) { return s.trim().replace(/\s+/g, ' '); })
      .filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    var out = [];
    lines.forEach(function (line, i) {
      var cat = detectCat(line);
      var dateHit = line.match(/(20\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}|\d{1,2}[-/.月]\d{1,2}|今天|明天|后天|下周|本周[一二三四五六日天]|周[一二三四五六日天])/);
      var timeHit = line.match(/\d{1,2}:\d{2}/);
      var date = parseHintDate(dateHit ? dateHit[0] : '');
      var action = ACTION_WORDS.some(function (w) { return line.indexOf(w) > -1; });
      if (cat === 'other' && !action && !date) return;
      var hard = cat === 'deadline' || cat === 'exam' || cat === 'signup';
      var pri = hard && date ? 'P0' : (hard || cat === 'class_change' || action || date) ? 'P1' : 'P2';
      var conf = 42 + (date ? 22 : 0) + (cat !== 'other' ? 18 : 0) + (action ? 10 : 0) + (line.length > 14 ? 5 : 0);
      out.push({ id: 'inbox-' + Date.now() + '-' + i, title: line.length > 30 ? line.slice(0, 29) + '…' : line,
        cat: cat, catLabel: CAT_LABEL[cat], date: date, time: timeHit ? timeHit[0] : '',
        hint: dateHit ? dateHit[0] : '', priority: pri, confidence: Math.min(98, conf), evidence: line, added: false });
    });
    var rank = { P0: 0, P1: 1, P2: 2 };
    return out.sort(function (a, b) {
      if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
      return (a.date || '9999') < (b.date || '9999') ? -1 : 1;
    });
  }
  function renderInbox() {
    var box = $('#inboxResults');
    if (!inboxEvents.length) {
      box.innerHTML = '<p class="ddl-empty">还没提取。贴一段文字，或放截图进去转文字。</p>';
      return;
    }
    box.innerHTML = inboxEvents.map(function (e, i) {
      return '<label class="inbox-item"><input type="checkbox" data-i="' + i + '"' +
        (e.added ? ' checked disabled' : (e.priority === 'P0' || e.priority === 'P1' ? ' checked' : '')) + '>' +
        '<div><div class="ev-title">' + esc(e.title) + '</div>' +
        '<div class="ev-meta">' + esc(e.catLabel) + ' · ' + (e.date || e.hint || '时间待定') +
        (e.time ? ' ' + esc(e.time) : '') + ' · 置信度 ' + e.confidence + '%' + (e.added ? ' · 已入任务台' : '') + '</div>' +
        '<div class="ev-ev">原文：' + esc(e.evidence) + '</div></div>' +
        '<span class="ev-pri ' + e.priority + '">' + e.priority + '</span></label>';
    }).join('');
  }
  function inboxStatus(msg) { $('#inboxStatus').textContent = msg; }
  function clearPendingImages() { pendingImages = []; }
  function handleInboxFiles(files) {
    var arr = Array.prototype.slice.call(files || []), imgs = 0, texts = 0;
    arr.forEach(function (f) {
      if (f.type && f.type.indexOf('image/') === 0) { pendingImages.push(f); imgs++; return; }
      var fr = new FileReader();
      fr.onload = function () {
        var t = String(fr.result || '');
        if (t) { $('#inboxText').value += ($('#inboxText').value ? '\n' : '') + t; texts++; }
      };
      fr.readAsText(f);
    });
    if (imgs) inboxStatus('已放入 ' + pendingImages.length + ' 张图片。点「图片转文字」后会自动接到下面。');
    if (!imgs) inboxStatus(texts ? '文件内容已接进输入框。' : '这个文件没读到内容。');
  }
  function handleInboxImageItems(items) {
    var arr = Array.prototype.slice.call(items || []), n = 0;
    arr.forEach(function (it) {
      if (!it.type || it.type.indexOf('image/') !== 0) return;
      var f = it.getAsFile && it.getAsFile();
      if (f) { pendingImages.push(f); n++; }
    });
    if (n) inboxStatus('已放入 ' + pendingImages.length + ' 张截图。点「图片转文字」继续。');
    return n;
  }
  function loadTesseract(cb) {
    if (window.Tesseract) { cb(); return; }
    inboxStatus('正在加载图片转文字组件，第一次要联网，稍等…');
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = cb;
    s.onerror = function () { inboxStatus('组件没连上。可以联网后重试，或直接把截图文字手打进输入框。'); };
    document.head.appendChild(s);
  }
  $('#inboxExtract').addEventListener('click', function () {
    inboxEvents = extractEvents($('#inboxText').value);
    renderInbox();
    inboxStatus(inboxEvents.length ? '挑出 ' + inboxEvents.length + ' 条。P0 先勾，点「选中加入任务台」即可。' : '没挑出待办。文字里最好带「截止 / 12.8 / 考试 / 报名」这类词。');
  });
  $('#inboxToTasks').addEventListener('click', function () {
    var picked = $$('#inboxResults input:checked').map(function (el) { return inboxEvents[+el.dataset.i]; })
      .filter(function (e) { return e && !e.added; });
    if (!picked.length) { toast('先勾几条'); return; }
    picked.forEach(function (e) {
      e.added = true;
      S.tasks.push({ id: 'inbox' + Date.now() + Math.random().toString(36).slice(2, 6),
        title: e.title, cat: e.cat === 'deadline' ? '作业' : e.cat === 'exam' ? '考试' : e.cat === 'homework' ? '作业' : '其他',
        course: /法语|leçon/i.test(e.evidence) ? '基础法语' : /视听说|听力/.test(e.evidence) ? '法语视听说' : '通识',
        ddl: e.date, est: e.priority === 'P0' ? 50 : 30, pri: e.priority === 'P0' ? '高' : e.priority === 'P1' ? '中' : '低',
        done: false, source: '信息收件箱' });
    });
    save(); renderInbox(); renderTasks(); renderDDL(); renderPlan(); syncChrome();
    toast('加了 ' + picked.length + ' 条到任务台');
  });
  $('#inboxClear').addEventListener('click', function () {
    $('#inboxText').value = ''; inboxEvents = []; clearPendingImages();
    $('#inboxFile').value = ''; renderInbox(); inboxStatus('清空了。');
  });
  $('#inboxClipboard').addEventListener('click', function () {
    if (!navigator.clipboard || !navigator.clipboard.readText) { toast('这个浏览器不让读剪贴板，直接粘贴到输入框吧'); return; }
    navigator.clipboard.readText().then(function (t) {
      if (!t) { toast('剪贴板里没有文字'); return; }
      $('#inboxText').value += ($('#inboxText').value ? '\n' : '') + t;
      inboxStatus('剪贴板文字已贴进来。');
    }).catch(function () { toast('读不到剪贴板，直接粘贴到输入框吧'); });
  });
  $('#inboxFileBtn').addEventListener('click', function () { $('#inboxFile').click(); });
  $('#inboxFile').addEventListener('change', function () { handleInboxFiles(this.files); this.value = ''; });
  $('#inboxOCR').addEventListener('click', function () {
    if (!pendingImages.length) { toast('先粘贴或选一张截图'); return; }
    loadTesseract(function () {
      var files = pendingImages.slice(); var chain = Promise.resolve(); var ok = 0;
      files.forEach(function (f, i) {
        chain = chain.then(function () {
          inboxStatus('图片转文字 ' + (i + 1) + '/' + files.length + '，在认字…');
          return window.Tesseract.recognize(f, 'chi_sim+eng').then(function (r) {
            var t = (r && r.data && r.data.text || '').trim();
            if (t) {
              $('#inboxText').value += ($('#inboxText').value ? '\n' : '') + t;
              ok++;
            }
          });
        });
      });
      chain.catch(function () {}).then(function () {
        pendingImages = [];
        inboxStatus(ok ? '认出 ' + ok + ' 张图的文字，已接到输入框。点「开始提取」继续。' : '没认出来，换个清楚的截图试试。');
      });
    });
  });
  $('#inboxText').addEventListener('paste', function (e) {
    if (handleInboxImageItems(e.clipboardData && e.clipboardData.items)) e.preventDefault();
  });
  $('#inboxText').addEventListener('dragover', function (e) { e.preventDefault(); $('#inboxDrop').classList.add('active'); });
  $('#inboxText').addEventListener('dragleave', function () { $('#inboxDrop').classList.remove('active'); });
  $('#inboxText').addEventListener('drop', function (e) {
    e.preventDefault(); $('#inboxDrop').classList.remove('active');
    handleInboxFiles(e.dataTransfer && e.dataTransfer.files);
  });
  $('#inboxDrop').addEventListener('click', function () { $('#inboxFile').click(); });
  $('#inboxDrop').addEventListener('dragover', function (e) { e.preventDefault(); this.classList.add('active'); });
  $('#inboxDrop').addEventListener('dragleave', function () { this.classList.remove('active'); });
  $('#inboxDrop').addEventListener('drop', function (e) {
    e.preventDefault(); this.classList.remove('active'); handleInboxFiles(e.dataTransfer && e.dataTransfer.files);
  });
  document.addEventListener('paste', function (e) {
    if ($('#view-task').classList.contains('on') && e.target !== $('#inboxText')) {
      if (handleInboxImageItems(e.clipboardData && e.clipboardData.items)) e.preventDefault();
    }
  });

  function priWeight(p) { return p === '高' ? 0 : p === '中' ? 1 : 2; }

  function renderTasks() {
    var f = S.ui.filter;
    var list = S.tasks.filter(function (t) {
      if (f === 'open') return !t.done;
      if (f === 'done') return t.done;
      return true;
    });
    list.sort(function (a, b) {
      if ((a.ddl || '9999') !== (b.ddl || '9999')) return (a.ddl || '9999') < (b.ddl || '9999') ? -1 : 1;
      return priWeight(a.pri) - priWeight(b.pri);
    });

    if (!list.length) {
      $('#taskList').innerHTML = '<p class="empty">空的。把截图或作业清单发我，我整理成一条条带 DDL 的任务。</p>';
    } else {
      var today = ymd(), groups = {}, order = [];
      list.forEach(function (t) {
        var k;
        if (f === 'done') k = '已完成';
        else if (!t.ddl) k = '没有 DDL';
        else {
          var diff = dayDiff(today, t.ddl);
          k = diff < 0 ? '已逾期' : diff === 0 ? '今天' : diff === 1 ? '明天'
            : diff <= 7 ? '本周 · ' + t.ddl : t.ddl;
        }
        if (!groups[k]) { groups[k] = []; order.push(k); }
        groups[k].push(t);
      });

      var html = '';
      order.forEach(function (k) {
        html += '<div class="tgroup"><div class="tgroup-h">' + k + ' · ' + groups[k].length + '</div>';
        html += groups[k].map(function (t) {
          var late = !t.done && t.ddl && t.ddl < today;
          return '<div class="titem' + (t.done ? ' done' : '') + (late ? ' overdue' : '') + '" data-id="' + t.id + '">' +
            '<input type="checkbox"' + (t.done ? ' checked' : '') + '>' +
            '<div><div class="tt">' + t.title + '</div><div class="tm">' +
            '<span>' + t.cat + '</span><span>' + t.course + '</span>' +
            (t.ddl ? '<span>' + t.ddl + ' ' + weekdayCN(t.ddl) + '</span>' : '') +
            '<span>' + t.est + '′</span></div></div>' +
            '<div style="display:flex;align-items:center;gap:9px">' +
            '<span class="pri ' + t.pri + '">' + t.pri + '</span>' +
            '<button class="del">×</button></div></div>';
        }).join('');
        html += '</div>';
      });
      $('#taskList').innerHTML = html;

      $$('#taskList .titem').forEach(function (row) {
        var id = row.dataset.id;
        $('input', row).onchange = function () {
          var t = S.tasks.filter(function (x) { return x.id === id; })[0];
          t.done = this.checked; save(); renderTasks(); renderDDL(); renderPlan(); syncChrome();
        };
        $('.del', row).onclick = function () {
          S.tasks = S.tasks.filter(function (x) { return x.id !== id; });
          save(); renderTasks(); renderDDL(); renderPlan(); syncChrome();
        };
      });
    }

    var open = openTasks();
    var mins = open.reduce(function (s, t) { return s + t.est; }, 0);
    var late = open.filter(function (t) { return t.ddl && t.ddl < ymd(); }).length;
    $('#taskSum').textContent = '未完成 ' + open.length + ' 项，约 ' +
      Math.round(mins / 60 * 10) / 10 + ' 小时' +
      (late ? '；其中 ' + late + ' 项已逾期，先处理。' : '。');
  }

  $('#tAdd').addEventListener('click', function () {
    var title = $('#tTitle').value.trim();
    if (!title) { toast('任务名不能为空'); return; }
    S.tasks.push({
      id: 't' + Date.now() + Math.random().toString(36).slice(2, 6),
      title: title,
      cat: $('#tCat').value,
      course: $('#tCourse').value,
      ddl: $('#tDdl').value,
      est: Math.max(5, +$('#tEst').value || 30),
      pri: $('#tPri').value,
      done: false
    });
    $('#tTitle').value = '';
    save(); renderTasks(); renderDDL(); renderPlan(); syncChrome(); toast('加进去了');
  });

  $$('#taskFilters .tab').forEach(function (b) {
    b.addEventListener('click', function () {
      S.ui.filter = b.dataset.filter; save();
      $$('#taskFilters .tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderTasks();
    });
  });

  /* ---------- 按时段 + 25 分钟番茄排期 ---------- */
  var planDate = ymd();
  var CHEERS = [
    '漂亮，这一格拿下了。', '25 分钟没白费，继续呀。', '豆丁真稳，离 DDL 又近一步。',
    '做完了就打个勾，很爽吧。', '很好，下一格慢慢来。', '今天也在一点点变厉害。'
  ];
  function toMin(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function toTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function sleepTargetFor(date) {
    var p = ((SC.routine && SC.routine.sleepPlan) || []).filter(function (x) { return x.d === date; })[0];
    return p ? p.target : SC.routine.sleepTarget;
  }
  function classBusy(date, day) {
    var R = SC.routine, c = SC.courses[day] || [], busy = [];
    c.forEach(function (x) {
      var nums = String(x.p || '').split('-');
      var first = SC.periods[nums[0]] || '';
      var last = SC.periods[nums[nums.length - 1]] || first;
      var a = first.split('-')[0], b = last.split('-')[1] || last.split('-')[0];
      if (a && b) busy.push({ s: toMin(a), e: toMin(b), label: x.name });
    });
    (SC.exams || []).forEach(function (e) {
      if (e.date !== date) return;
      var m = (e.time || '').match(/(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/);
      if (m) busy.push({ s: toMin(m[1]) - 15, e: toMin(m[2]) + 15, label: '考试 · ' + e.name });
    });
    (SC.events || []).forEach(function (ev) {
      if (ev.date !== date) return;
      busy.push({ s: toMin(ev.s), e: toMin(ev.e), label: ev.label + (ev.place ? ' · ' + ev.place : '') });
    });
    var wakeKey = day === '周六' || day === '周日' ? 'weekend'
      : (c.some(function (k) { return k.note === '早八'; }) ? 'earlyClass' : 'noEarlyClass');
    var w = toMin(R.wake[wakeKey] || '08:00');
    busy.push({ s: w, e: w + R.morningWashMin + R.breakfastMin, label: '洗漱 + 早饭' });
    busy.push({ s: toMin('12:00'), e: toMin('12:00') + R.lunchMin + R.napMin, label: '午饭 + 午休' });
    busy.push({ s: toMin('18:00'), e: toMin('18:00') + R.dinnerMin + R.afterDinnerWalkMin, label: '晚饭 + 散步' });
    var sleep = toMin(sleepTargetFor(date));
    if (sleep < 720) sleep += 1440;   // 01:30 属次日凌晨，补一天避免时间倒挂
    busy.push({ s: sleep - R.winddownMin, e: sleep, label: '洗漱 + 洗衣服' });
    return { busy: busy, wake: w };
  }
  function freeSlots(date, day) {
    var R = SC.routine, info = classBusy(date, day);
    var sleepM = toMin(sleepTargetFor(date));
    if (sleepM < 720) sleepM += 1440;
    var blocks = [
      { s: info.wake + R.morningWashMin + R.breakfastMin + 15, e: toMin('11:55') },
      { s: toMin('13:00'), e: toMin('17:30') },
      { s: toMin('19:00'), e: sleepM - R.winddownMin }
    ];
    var out = [];
    blocks.forEach(function (b) {
      if (b.e <= b.s) return;
      var cur = b.s;
      info.busy.sort(function (x, y) { return x.s - y.s; }).forEach(function (x) {
        if (x.e <= cur || x.s >= b.e) return;
        if (x.s - cur >= R.pomodoroMin) out.push({ s: cur, e: x.s });
        cur = Math.max(cur, x.e);
      });
      if (b.e - cur >= R.pomodoroMin) out.push({ s: cur, e: b.e });
    });
    return out;
  }
  function reviewFor(date) {
    if (!SC) return [];
    var out = [];
    (SC.review || []).forEach(function (r) {
      r.rounds.forEach(function (rd) {
        var d = addDays(r.exam, rd.d);
        if (d === date) out.push({ course: r.course, focus: rd.focus, note: rd.note, exam: r.exam, d: rd.d });
      });
    });
    return out;
  }
  function concreteStep(it, k) {
    if (it.kind === 'fr') return '法语练习册 L' + it.lesson + '：写完 + 批改对答案';
    var t = String(it.title || '');
    if (/python/i.test(t)) return '看 B 站 Python 网课第 ' + (k + 1) + ' 段，边看边敲一遍';
    if (/vlog/i.test(t)) return ['列 vlog 脚本：起床 → 早餐 → 上课 → 运动', '拍 3 段素材，补室内空镜', '剪 60 秒成片并加字幕'][k % 3];
    if (/发音/.test(t)) return '发音跟读：L15 / L16 生词挑 10 个，录音对比';
    if (/shadow/i.test(t)) return '英语 shadow：挑 1 段跟读并录音';
    if (/游泳/.test(t)) return '游泳练习：蛙泳腿 + 手，试着换气';
    if (/跳绳/.test(t)) return '体育场跳绳 10 分钟 × 2，结束拉伸';
    if (/散步|骑行/.test(t)) return '出门散步或骑行，放松一圈';
    if (/卫生保健/.test(t)) return /：/.test(t) ? t : '卫生保健：过课件重点 + 做几道自测题';
    if (/理论考/.test(t)) return '英语演讲与辩论：过理论框架 + 背高频表述';
    if (/微积分/.test(t)) return '微积分：梳理章节公式 + 做 3 道例题';
    if (/习概|习近平/.test(t)) return '习概：按框架过一遍重点论述';
    if (/听音频|第09讲|视听说/.test(t)) return '视听说 L09：听音频答题 + 补听写';
    if (/复习/.test(t)) return t.replace(/^复习\s*/, '') + '：按要点过一遍';
    return t;
  }
  function planRow(date, key, tid, start, end, text, tag, done, fr) {
    return '<div class="plan-row' + (done ? ' done' : '') + '">' +
      '<input type="checkbox" class="plan-check" data-key="' + esc(key) + '" data-tid="' + esc(tid || '') + '"' +
      (fr ? ' data-fr="' + esc(String(fr)) + '"' : '') + (done ? ' checked' : '') + '>' +
      '<b class="slot">' + start + '–' + end + '</b><span>' + esc(text) + '</span><em>' + esc(tag) + '</em></div>';
  }
  /* 法语练习册：1–16 课；deferred（4/8/12/16）排在最后；已完成（含第 6 课）跳过 */
  function frWorkbookItems() {
    if (!SC || !SC.frWorkbook) return [];
    var cfg = SC.frWorkbook;
    /* 已完成 + 正在写的那一课都跳过；正在写的记在 cfg.inProgress */
    var doneSet = (S.frDone || []).concat(cfg.done || [], cfg.inProgress || []);
    function isDone(n) { return doneSet.indexOf(n) > -1; }
    var first = [], tail = [];
    for (var i = 1; i <= cfg.total; i++) {
      if (isDone(i)) continue;
      (cfg.deferred.indexOf(i) > -1 ? tail : first).push(i);
    }
    return first.concat(tail).map(function (n) {
      return { kind: 'fr', lesson: n, title: '法语练习册 L' + n, min: cfg.minPerLesson || 45,
        tag: (cfg.deferred.indexOf(n) > -1 ? '留到最后补' : '补齐进度') + ' · 第 ' + n + ' 课' };
    });
  }
  function buildPlan(date) {
    var day = weekdayCN(date), R = SC.routine;
    var doneMap = S.planDone[date] || {};
    var special = (SC.specialDays || []).filter(function (x) { return x.date === date; })[0];
    if (special && special.noOtherTasks) {
      var hs = planRow(date, date + '|special|0', '', '全天', '全天', special.label + ' · 只排地铁轻任务', '不排其他事', !!doneMap[date + '|special|0']);
      special.light.forEach(function (t, i) {
        var k = date + '|special|' + (i + 1);
        hs += planRow(date, k, '', '随手', '随手', t.title, '地铁上 · ' + t.min + ' 分钟', !!doneMap[k]);
      });
      return hs;
    }
    var slots = freeSlots(date, day);
    /* 排今天时跳过已经过去的时段，只排从现在开始 */
    if (date === ymd()) {
      var nowM = new Date().getHours() * 60 + new Date().getMinutes() + 5;
      slots = slots.map(function (s) { return { s: Math.max(s.s, nowM), e: s.e }; })
        .filter(function (s) { return s.e - s.s >= 15; });
    }
    var reviews = reviewFor(date);
    /* 经期（含预测）自动放松：块更短、每日上限更低、法语少排一课 */
    var pm = periodInfo(date);
    var LOOSE = { blk: R.maxBlockMin || 50, cap: R.maxFocusMin || 420, fr: R.frPerDay || 4 };
    if (pm.on) {
      if (pm.predicted) {
        LOOSE.blk = Math.min(LOOSE.blk, 40);
        LOOSE.cap = Math.min(LOOSE.cap, 300);
        LOOSE.fr = Math.min(LOOSE.fr, 3);
      } else {
        LOOSE.blk = Math.min(LOOSE.blk, 35);
        LOOSE.cap = Math.min(LOOSE.cap, 240);
        LOOSE.fr = Math.min(LOOSE.fr, 2);
      }
    }
    var tasks = openTasks().slice().sort(function (a, b) {
      /* 手动置顶（pin）：考前复习、卡着硬 DDL 的任务插到队首，不被拖了很久的旧任务挤掉 */
      var pa = a.pin ? 0 : 1, pb = b.pin ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if ((a.ddl || '9999') !== (b.ddl || '9999')) return (a.ddl || '9999') < (b.ddl || '9999') ? -1 : 1;
      return priWeight(a.pri) - priWeight(b.pri);
    });
    var items = [];
    reviews.forEach(function (r) {
      items.push({ title: r.course + '：' + r.focus, min: 50,
        tag: '考前 ' + Math.abs(r.d) + ' 天 · ' + r.exam.slice(5), note: r.note, tid: '' });
    });
    /* 法语练习册每天排几课：常态 4 课，赶 DDL 时按 frWorkbook.perDay 放宽（经期放松不压这条） */
    var frPerDay = Math.max(LOOSE.fr, (SC.frWorkbook && SC.frWorkbook.perDay) || 0);
    tasks.forEach(function (t) {
      /* 考试本身不占专注时间：它挂在 DDL 和考场信息里，别在排期表里占两小时 */
      if (t.cat === '考试') return;
      if (/补齐法语|法语练习册|从第.{1,3}课补到/.test(t.title)) {
        frWorkbookItems().slice(0, frPerDay).forEach(function (it) { items.push(it); });
        return;
      }
      items.push({ title: t.title, min: t.est || 30, tid: t.id, cat: t.cat, course: t.course,
        tag: t.ddl ? t.ddl.slice(5) + ' 截止' : '无 DDL' });
    });

    var h = '', si = 0, cur = slots.length ? slots[0].s : 0;
    var focus = 0, rows = 0, deferred = [], longBreaks = 0;
    var MAX_FOCUS = LOOSE.cap;
    /* 经期这天先给一句人话，别一上来就是排期表 */
    if (pm.on) {
      h += '<div class="plan-row period-tip"><b>🌸</b><span>' +
        (pm.predicted ? '预计这几天会来：' : '经期第 ' + pm.day + ' 天：') +
        esc(periodTip(pm.day)) + '</span><em>' +
        (pm.predicted ? '按预测放松' : '已放松到 ' + LOOSE.blk + '′/块') + '</em></div>';
    }
    /* 当天固定日程：讲座、演出、语音训练。它们占掉的时段直接画进表里，
       不然中间空一大段，看着像漏排。 */
    var evs = (SC.events || []).filter(function (ev) { return ev.date === date; })
      .sort(function (a, b) { return toMin(a.s) - toMin(b.s); });
    var evi = 0;
    function flushEvents(upto) {
      while (evi < evs.length && toMin(evs[evi].s) <= upto) {
        var ev = evs[evi++];
        h += '<div class="plan-row event"><b>◆</b><b class="slot">' + esc(ev.s) + '–' + esc(ev.e) + '</b>' +
          '<span>' + esc(ev.label) + '</span><em>' + esc(ev.place || '固定日程') + '</em></div>';
      }
    }
    function advanceSlot() {
      si++;
      if (si < slots.length) cur = Math.max(cur, slots[si].s);
    }
    items.forEach(function (it, idx) {
      var left = Math.max(5, it.min || 25), first = true, seg = 0;
      while (left > 0) {
        if (focus >= MAX_FOCUS) { deferred.push(it.title); break; }
        if (si >= slots.length) { deferred.push(it.title); break; }
        var sl = slots[si];
        if (cur < sl.s) cur = sl.s;
        var room = sl.e - cur;
        if (room < R.pomodoroMin) { advanceSlot(); continue; }
        /* 一课练习册要写完 + 批改，剩不到 45 分钟就别开，留到明天整块写 */
        if (seg === 0 && it.kind === 'fr' && room < (it.min || 45)) { advanceSlot(); continue; }
        /* 均分而不是「能塞多少塞多少」，免得最后剩 10 分钟碎渣 */
        var nChunks = Math.max(1, Math.ceil(left / LOOSE.blk));
        var take = Math.min(Math.ceil(left / nChunks), room);
        if (take < 20 && left > take) { advanceSlot(); continue; }  /* 空档太窄，不硬塞 */
        /* 剩下的零头 <15′ 就并进这一块 */
        if (left - take > 0 && left - take < 15) take = Math.min(left, room);
        var end = cur + take;
        var pomos = Math.max(1, Math.round(take / R.pomodoroMin));
        var key = date + '|' + toTime(cur) + '|' + (it.tid || 'x') + '|' + (it.kind || '') + (it.lesson || '');
        flushEvents(cur);
        h += planRow(date, key, it.tid, toTime(cur), toTime(end),
          first ? concreteStep(it, seg) : '续 · ' + concreteStep(it, seg),
          take + '′ · ' + pomos + ' 个番茄' + (it.tag ? ' · ' + it.tag : ''),
          !!doneMap[key], it.kind === 'fr' ? it.lesson : '');
        if (first && it.note) h += '<div class="plan-note">' + esc(it.note) + '</div>';
        first = false;
        seg++;
        left -= take;
        focus += take;
        rows++;
        cur = end;
        /* 后面还有内容才休息：短休每段都有，长休每 cycle 个番茄一次 */
        var more = left > 0 || idx < items.length - 1;
        if (more) {
          var isLong = rows % (R.cycle || 4) === 0;
          var rest = isLong ? (R.longBreakMin || 20) : R.breakMin;
          if (isLong) {
            longBreaks++;
            h += '<div class="plan-row rest"><b>☕</b><span>长休息 ' + rest + '′</span>' +
              '<em>已连续 ' + rows + ' 段 · 走一走、喝口水</em></div>';
          }
          cur += rest;
          if (cur >= sl.e) advanceSlot();
        }
      }
    });
    /* 任务排完后，把还没画出来的日程补上（比如深夜的演出） */
    flushEvents(9999);
    if (!h) h = '<p class="empty">这天没有待办和复习节点。看书、出去逛逛，也是正事。</p>';
    else {
      h += '<div class="plan-row total"><b>✓</b><span>共 ' + focus + ' 分钟专注 · 约 ' +
        Math.round(focus / R.pomodoroMin) + ' 个番茄</span><em>' + R.pomodoroMin + '′ 专注 · ' +
        R.breakMin + '′ 短休 · 每 ' + (R.cycle || 4) + ' 个番茄长休 ' + (R.longBreakMin || 20) + '′</em></div>';
      if (deferred.length) h += '<div class="plan-row quiet"><b>→</b><span>顺延：' + esc(deferred.slice(0, 4).join('、')) + (deferred.length > 4 ? ' 等' : '') + '</span><em>不硬塞，明天继续</em></div>';
      h += '<div class="plan-row quiet"><b>☕</b><span>留白：看书 / 出去逛逛</span><em>劳逸结合</em></div>';
    }
    return h;
  }
  function renderPlan() {
    if (!SC) { $('#planOut').innerHTML = '<p class="empty">日程数据没载入。</p>'; return; }
    $('#planDate').value = planDate;
    $('#planOut').innerHTML = buildPlan(planDate);
    $$('#planOut .plan-check').forEach(function (cb) {
      cb.onchange = function () {
        var key = this.dataset.key, tid = this.dataset.tid || '';
        var fr = +this.dataset.fr || 0;
        S.planDone[planDate] = S.planDone[planDate] || {};
        if (this.checked) S.planDone[planDate][key] = true;
        else delete S.planDone[planDate][key];
        if (fr) {
          if (this.checked) { if (S.frDone.indexOf(fr) < 0) S.frDone.push(fr); }
          else S.frDone = S.frDone.filter(function (x) { return x !== fr; });
        }
        var allDone = false;
        if (tid) {
          var boxes = $$('#planOut .plan-check[data-tid="' + tid + '"]');
          allDone = boxes.length > 0 && boxes.every(function (x) { return x.checked; });
          var t = S.tasks.filter(function (x) { return x.id === tid; })[0];
          if (t) t.done = allDone;
        }
        save();
        var cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
        toast(this.checked ? (allDone ? '整件事拿下了！' + cheer : cheer) : '撤销了这一格');
        renderPlan(); renderTasks(); renderDDL(); syncChrome();
      };
    });
  }
  $('#planBtn').addEventListener('click', function () {
    planDate = $('#planDate').value || ymd();
    renderPlan();
    toast('已按课表、DDL 和考试排到具体时段');
  });
  $('#planDate').addEventListener('change', function () { planDate = this.value || ymd(); renderPlan(); });
  $('#planPrev').addEventListener('click', function () { planDate = addDays(planDate, -1); renderPlan(); });
  $('#planNext').addEventListener('click', function () { planDate = addDays(planDate, 1); renderPlan(); });
  $('#bulkToggle').addEventListener('click', function () {
    var b = $('#bulkBox');
    b.hidden = !b.hidden;
  });
  $('#bulkAdd').addEventListener('click', function () {
    var lines = $('#bulkText').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var n = 0;
    lines.forEach(function (ln) {
      var p = ln.split('|').map(function (s) { return s.trim(); });
      if (!p[0]) return;
      S.tasks.push({
        id: 't' + Date.now() + n,
        title: p[0],
        cat: '作业',
        course: /视听说/.test(p[0]) ? '法语视听说' : /法语|Leçon|lecon/i.test(p[0]) ? '基础法语' : '通识',
        ddl: /^\d{4}-\d{2}-\d{2}$/.test(p[1] || '') ? p[1] : '',
        est: +p[2] || 30,
        pri: /高|中|低/.test(p[3] || '') ? p[3] : '中',
        done: false
      });
      n++;
    });
    $('#bulkText').value = '';
    save(); renderTasks(); renderDDL(); renderPlan(); syncChrome();
    toast('导入了 ' + n + ' 条');
  });

  /* ---------- PWA 安装 ---------- */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var b = $('#btnInstall');
    if (b) b.textContent = '安装应用';
  });
  $('#btnInstall').addEventListener('click', function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (r) {
        deferredPrompt = null;
        if (r && r.outcome === 'accepted') toast('正在安装…');
      });
    } else {
      toast('Chrome 菜单 → 「安装应用」；若无此项，点「添加到主屏幕」');
    }
  });
  window.addEventListener('appinstalled', function () {
    var b = $('#btnInstall');
    if (b) { b.textContent = '已安装'; b.disabled = true; }
    toast('安装完成');
  });
  /* 已安装（standalone）时按钮转为不可用 */
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
    var b = $('#btnInstall');
    if (b) { b.textContent = '已安装'; b.disabled = true; }
  }

  /* ---------- 备份 ---------- */
  $('#btnExport').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'workbench-' + ymd() + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('备份已下载');
  });
  $('#btnImport').addEventListener('click', function () { $('#fileImport').click(); });
  $('#mExport').addEventListener('click', function () { $('#btnExport').click(); });
  $('#mImport').addEventListener('click', function () { $('#btnImport').click(); });
  $('#fileImport').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var obj = JSON.parse(fr.result);
        if (!obj || !obj.water) throw new Error('bad');
        if (!confirm('导入会覆盖当前数据，确定吗？')) return;
        S = obj;
        if (!S.water) S.water = { goal: 1800, log: {} };
        if (!S.ex) S.ex = { log: {} };
        if (!S.study) S.study = { log: {} };
        if (!S.makeup) S.makeup = { log: {} };
        if (!S.sleep) S.sleep = { log: {} };
        if (!S.fr) S.fr = { base: { lessons: {}, hw: [] }, oral: { lessons: {}, hw: [] } };
        if (!S.tasks) S.tasks = [];
        if (!S.ddl || !Array.isArray(S.ddl)) S.ddl = [];
        if (!S.planDone || typeof S.planDone !== 'object') S.planDone = {};
        if (!S.liveFeed || typeof S.liveFeed !== 'object') S.liveFeed = { at: '', cats: {} };
        if (!S.liveFeed.cats || typeof S.liveFeed.cats !== 'object') S.liveFeed.cats = {};
        if (!S.ui) S.ui = { course: 'base', cat: 'ai', filter: 'open', pf: 'all', auto: false };
        if (!S.ui.pf) S.ui.pf = 'all';
        save(); renderAll(); setTimeout(function () { refreshFeed(true); }, 300); toast('导入完成');
      } catch (e) { toast('文件格式不对'); }
    };
    fr.readAsText(f);
    this.value = '';
  });

  /* ---------- 启动 ---------- */
  function syncTabs() {
    $$('#intelTabs .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.cat === S.ui.cat); });
    $$('#frCourse .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.course === S.ui.course); });
    $$('#taskFilters .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.filter === S.ui.filter); });
    $$('#pfTabs .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.pf === S.ui.pf); });
  }
  function renderAll() {
    syncTabs();
    ['intel', 'fr', 'body', 'task'].forEach(function (v) { renderView(v, true); });
    syncChrome();
  }

  /* 首屏只画情报站；其余栏目第一次点开才渲染，省掉一整屏的等待 */
  syncTabs();
  renderView('intel');
  syncChrome();
  save();
  (function initNote() {
    var m = VIEW_META.intel;
    $('#viewNote').textContent = m.note;
    $('#viewTitle').style.backgroundImage = 'url(assets/wash-' + m.wash + '.webp)';
  })();
  $('#brandDate').textContent = ymd().replace(/-/g, '.');
  if (S.ui.auto) setAuto(true);
  /* 启动不自动抓热榜：首屏只读静态精选，秒开。点「刷新情报」才联网。 */
})();
