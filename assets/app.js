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
      makeup: { log: {} },
      sleep: { log: {} },
      fr: { base: { lessons: {}, hw: [] }, oral: { lessons: {}, hw: [] } },
      tasks: [],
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
  if (!S.makeup) S.makeup = { log: {} };
  if (!S.sleep) S.sleep = { log: {} };
  if (!S.fr) S.fr = { base: { lessons: {}, hw: [] }, oral: { lessons: {}, hw: [] } };
  if (!S.ui) S.ui = { course: 'base', cat: 'ai', filter: 'open', pf: 'all', auto: false };
  if (!S.tasks) S.tasks = [];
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
    task: { kicker: 'STATION 04 / 任务', title: '任务台', sub: '收口所有 DDL，按剩余时间倒排', note: 'one thing at a time', wash: 'yellow' }
  };

  function switchView(v) {
    $$('.nav-item').forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); });
    $$('.view').forEach(function (s) { s.classList.toggle('on', s.id === 'view-' + v); });
    var m = VIEW_META[v];
    $('#viewKicker').textContent = m.kicker;
    $('#viewTitle').textContent = m.title;
    $('#viewSub').textContent = m.sub;
    $('#viewNote').textContent = m.note;
    $('#viewTitle').style.backgroundImage = 'url(assets/wash-' + m.wash + '.png)';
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
          return '<div class="ex-item"><span>' + x.type + ' · ' + x.min + ' 分钟</span><em>' + x.t + '</em></div>';
        }).join('')
      : '<p class="empty">今天还没动。15 分钟快走也算。</p>';
    $('#exWeek').textContent = '本周 ' + exWeekTotal() + ' 分钟 · ' + exWeekCount() + ' 次';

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
        '<span style="color:var(--ink-3)">' + list.map(function (x) { return x.type + ' ' + x.min + '′'; }).join(' / ') + '</span>' +
        '<em>' + list.reduce(function (s, x) { return s + x.min; }, 0) + ' 分钟</em></div>';
    }
    var wl = $('#exWeekList');
    if (wl) {
      wl.innerHTML = rows
        ? '<div class="tgroup-h" style="margin-top:14px">近 7 天</div>' + rows
        : '';
    }
  }
  $('#exAdd').addEventListener('click', function () {
    var type = $('#exType').value;
    var min = Math.max(5, +$('#exMin').value || 30);
    var d = ymd();
    if (!S.ex.log[d]) S.ex.log[d] = [];
    S.ex.log[d].push({ type: type, min: min, t: hhmm(new Date()) });
    save(); renderEx(); toast(type + ' ' + min + ' 分钟，记下了');
  });

  /* ---------- 学习打卡 ---------- */
  function studyWeekTotal() {
    var t = 0;
    for (var i = 6; i >= 0; i--) {
      t += (S.study.log[addDays(ymd(), -i)] || []).reduce(function (s, x) { return s + x.min; }, 0);
    }
    return t;
  }
  function renderStudy() {
    var arr = S.study.log[ymd()] || [];
    $('#studyLog').innerHTML = arr.length
      ? arr.map(function (x) {
          return '<div class="ex-item"><span>' + x.type + ' · ' + x.min + ' 分钟</span><em>' + x.t + '</em></div>';
        }).join('')
      : '<p class="empty">今天还没记。学一会儿就点一下。</p>';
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
  var schedDay = '周一';
  function renderSchedule() {
    if (!SC) return;
    var list = SC.courses[schedDay] || [];
    $('#schedCourses').innerHTML = list.length
      ? list.map(function (c) {
          return '<div class="sched-item"><span class="p">' + c.p + '</span>' +
            '<span class="n">' + c.name + (c.note ? ' <em style="font-size:11px;color:var(--ink-3)">· ' + c.note + '</em>' : '') + '</span>' +
            '<span class="pl">' + c.place + '</span></div>';
        }).join('')
      : '<p class="sched-empty">今天没有课，适合安排复习和番茄专注。</p>';
    var today = ymd();
    var exams = SC.exams.slice().filter(function (e) { return e.date; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    $('#examList').innerHTML = exams.map(function (e) {
      var left = dayDiff(today, e.date);
      var soon = left >= 0 && left <= 7;
      return '<div class="exam-item' + (soon ? ' soon' : '') + '"><span class="d">' + e.date.slice(5) + '</span>' +
        '<span class="n">' + e.name + '</span>' +
        '<span class="t">' + e.time + (left >= 0 ? ' · 还有 ' + left + ' 天' : '') + '</span></div>';
    }).join('');
    $('#schedStamp').textContent = '已导入 ' + exams.length + ' 门';
  }
  $$('#schedTabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      schedDay = b.dataset.day;
      $$('#schedTabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderSchedule();
    });
  });

  /* =========================================================
     04 任务台
     ========================================================= */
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
          t.done = this.checked; save(); renderTasks(); syncChrome();
        };
        $('.del', row).onclick = function () {
          S.tasks = S.tasks.filter(function (x) { return x.id !== id; });
          save(); renderTasks(); syncChrome();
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
    save(); renderTasks(); syncChrome(); toast('加进去了');
  });

  $$('#taskFilters .tab').forEach(function (b) {
    b.addEventListener('click', function () {
      S.ui.filter = b.dataset.filter; save();
      $$('#taskFilters .tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderTasks();
    });
  });

  /* ---------- 按时段 + 25 分钟番茄排期 ---------- */
  function toMin(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function toTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function classBusy(day) {
    var R = SC && SC.routine;
    var c = (SC && SC.courses[day]) || [];
    var busy = [];
    c.forEach(function (x) {
      var p = x.p.split('-').map(function (n) { return SC.periods[n]; });
      if (p.length === 2) busy.push({ s: toMin(p[0]), e: toMin(p[1]), label: x.name });
    });
    /* 固定生活时段 */
    var wake = R ? R.wake[day === '周六' || day === '周日' ? 'weekend' : (c.some(function (k) { return k.note === '早八'; }) ? 'earlyClass' : 'noEarlyClass')] : '08:00';
    var w = toMin(wake);
    busy.push({ s: w, e: w + R.morningWashMin + R.breakfastMin, label: '洗漱 + 早饭' });
    busy.push({ s: toMin('12:00'), e: toMin('12:00') + R.lunchMin + R.napMin, label: '午饭 + 午休' });
    busy.push({ s: toMin('18:00'), e: toMin('18:00') + R.dinnerMin + R.afterDinnerWalkMin, label: '晚饭 + 散步' });
    var sleep = toMin(R.sleepTarget);
    busy.push({ s: sleep - R.winddownMin, e: sleep, label: '洗漱 + 洗衣服' });
    return { busy: busy, wake: w, sleep: sleep };
  }
  function freeSlots(day) {
    var R = SC.routine, info = classBusy(day);
    var blocks = [
      { s: info.wake + R.morningWashMin + R.breakfastMin + 15, e: toMin('11:55') },
      { s: toMin('13:00'), e: toMin('17:30') },
      { s: toMin('19:00'), e: info.sleep - R.winddownMin }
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
    SC.review.forEach(function (r) {
      r.rounds.forEach(function (rd) {
        var d = addDays(r.exam, rd.d);
        if (d === date) out.push({ course: r.course, focus: rd.focus, note: rd.note, exam: r.exam });
      });
    });
    return out;
  }
  function buildPlan(date) {
    var day = weekdayCN(date), R = SC.routine;
    var special = (SC.specialDays || []).filter(function (x) { return x.date === date; })[0];
    if (special && special.noOtherTasks) {
      var h = '<div class="plan-row special"><b>☀</b><span>' + special.label + ' · 今天只排地铁轻任务</span><em>不排其他任务</em></div>';
      special.light.forEach(function (t) {
        h += '<div class="plan-row"><b>' + t.min + '′</b><span>' + t.title + '</span><em>地铁上 · 25 分钟番茄</em></div>';
      });
      return h;
    }
    var slots = freeSlots(day);
    var reviews = reviewFor(date);
    var tasks = openTasks().slice().sort(function (a, b) {
      if ((a.ddl || '9999') !== (b.ddl || '9999')) return (a.ddl || '9999') < (b.ddl || '9999') ? -1 : 1;
      return priWeight(a.pri) - priWeight(b.pri);
    });
    var items = [];
    reviews.forEach(function (r) {
      items.push({ title: r.course + '复习 · ' + r.focus, min: 50,
        tag: r.note || ('考前 ' + Math.abs(SC.review.filter(function (x) { return x.course === r.course; })[0].rounds.filter(function (q) { return addDays(r.exam, q.d) === date; })[0].d) + ' 天'),
        note: r.note });
    });
    tasks.forEach(function (t) { items.push({ title: t.title, min: t.est || 30, tag: t.ddl ? t.ddl.slice(5) + ' 截止' : '无 DDL' }); });
    var h = '', si = 0, ci = 0, total = 0, deferred = [];
    var MAX_DAY = 12, MAX_ITEM = 4;
    items.forEach(function (it) {
      var need = Math.min(Math.ceil(it.min / R.pomodoroMin), MAX_ITEM);
      if (need < Math.ceil(it.min / R.pomodoroMin)) deferred.push(it.title);
      if (total >= MAX_DAY * R.pomodoroMin) { deferred.push(it.title); return; }
      need = Math.min(need, MAX_DAY - Math.floor(total / R.pomodoroMin));
      var placed = 0;
      while (placed < need && si < slots.length) {
        var sl = slots[si];
        if (sl.e - sl.s < R.pomodoroMin) { si++; continue; }
        var t0 = sl.s;
        var sessions = Math.min(need - placed, Math.floor((sl.e - sl.s) / (R.pomodoroMin + R.breakMin)) + 1);
        for (var k = 0; k < sessions; k++) {
          h += '<div class="plan-row"><b>' + toTime(t0) + '</b><span>' + (k === 0 ? it.title : '继续 · ' + it.title) +
            '</span><em>' + R.pomodoroMin + '′ 番茄 · ' + it.tag + '</em></div>' + (it.note && k === 0 ? '<div class="plan-note">' + it.note + '</div>' : '');
          t0 += R.pomodoroMin + R.breakMin; total += R.pomodoroMin;
        }
        placed += sessions;
        sl.s = t0;
        if (sl.e - sl.s < R.pomodoroMin) si++;
      }
    });
    if (!h) h = '<p class="empty">今天没有待办和复习节点。看书、出去逛逛，也是正事。</p>';
    else {
      h += '<div class="plan-row total"><b>' + total + '′</b><span>今日专注</span><em>约 ' + (Math.round(total / R.pomodoroMin)) + ' 个番茄 · 每 25 分钟休息 5 分钟</em></div>';
      if (deferred.length) h += '<div class="plan-row quiet"><b>→</b><span>顺延明天：' + deferred.slice(0, 4).join('、') + (deferred.length > 4 ? ' 等' : '') + '</span><em>劳逸结合，不硬塞</em></div>';
      h += '<div class="plan-row quiet"><b>☕</b><span>看书 / 出去逛逛</span><em>闲暇时 · 劳逸结合</em></div>';
    }
    return h;
  }
  $('#planBtn').addEventListener('click', function () {
    if (!SC) { $('#planOut').innerHTML = '<p class="empty">日程数据未载入。</p>'; return; }
    $('#planOut').innerHTML = buildPlan(ymd());
    toast('已按课表、DDL 和复习节点排好');
  });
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
    save(); renderTasks(); syncChrome();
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
  function renderAll() {
    renderBrief(); renderFeed(); renderTabCounts(); renderSignal();
    $$('#intelTabs .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.cat === S.ui.cat); });
    $$('#frCourse .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.course === S.ui.course); });
    $$('#taskFilters .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.filter === S.ui.filter); });
    $$('#pfTabs .tab').forEach(function (x) { x.classList.toggle('on', x.dataset.pf === S.ui.pf); });
    renderUnits(); renderReview(); renderHw(); renderLinks();
    renderWater(); renderEx(); renderStudy(); renderMakeup(); renderSleep(); renderMonday();
    renderSchedule();
    renderTasks();
    syncChrome();
  }

  renderAll();
  if (SC && $('#planOut')) $('#planOut').innerHTML = buildPlan(ymd());
  save();
  (function initNote() {
    var m = VIEW_META.intel;
    $('#viewNote').textContent = m.note;
    $('#viewTitle').style.backgroundImage = 'url(assets/wash-' + m.wash + '.png)';
  })();
  $('#brandDate').textContent = ymd().replace(/-/g, '.');
  if (S.ui.auto) setAuto(true);
  /* 启动不自动抓热榜：首屏只读静态精选，秒开。点「刷新情报」才联网。 */
})();
