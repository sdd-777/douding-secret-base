/* GitHub Actions 每日情报生成：抓 4 平台热榜 → 关键词归类 → 写 data/feed.js
   保留 feed.seed.js 里的精选（含出海政策 scope），实时条目合并到对应分类前面。
   纯 Node 内置模块，无依赖。 */
'use strict';
var fs = require('fs');
var https = require('https');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var SRC = [
  { k: 'weibo', name: '微博', id: 'KqndgxeLl9' },
  { k: 'zhihu', name: '知乎', id: 'mproPpoq6O' },
  { k: 'baidu', name: '百度', id: 'Jb0vmloB1G' },
  { k: 'toutiao', name: '头条', id: 'toutiao' }
];
var KW = {
  ai: ['AI', '人工智能', '大模型', '芯片', '算力', '机器人', '智能', '算法', '自动驾驶', 'ChatGPT', 'OpenAI', '英伟达', 'GPU', '神经网络', '具身', '文心', '通义', '豆包', 'DeepSeek', 'Sora', '智谱', '月之暗面', 'AIGC', '生成式', '数字人', '苹果', '发布会'],
  social: ['教育', '医疗', '医保', '房价', '楼市', '社保', '高考', '中考', '民生', '消费', '食品安全', '天气', '台风', '暴雨', '地震', '事故', '火灾', '通胀', '养老', '生育', '房贷', '物价', '假期', '旅游', '外卖', '快递', '校园', '医生', '医院', '药品', '诈骗', '拐卖', '公交', '地铁'],
  politics: ['国务院', '中央', '政策', '会议', '外交', '中美', '中日', '中俄', '人大', '政协', '总书记', '总理', '部署', '全会', '五年规划', '十五五', '国企', '反腐', '纪检监察', '统一大市场', '政治局', '公报', '决定', '通知', '意见', '两会', '南海', '军演', '主权'],
  jobs: ['就业', '招聘', '裁员', '薪资', '工资', '应届', '毕业生', '求职', '岗位', '失业', '春招', '秋招', '考公', '编制', '公务员', '事业单位', '面试', '实习', '劳动', '灵活就业', '人才', '用工', '工作'],
  global: ['出海', '外贸', '出口', '进口', '跨境', '海外', '关税', '反倾销', '制裁', '欧盟', 'CBAM', '碳关税', '东盟', '东南亚', '中东', '非洲', '海外仓', '对外投资', '离岸', '汇率', '中欧班列', '外资', '外企', '免签', '贸易', 'WTO', '欧洲', '一带一路', 'RCEP', '供应链', '转口', '工厂', '制造']
};
var CATS = ['ai', 'social', 'politics', 'jobs', 'global'];

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function stamp(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function norm(t) { return String(t || '').replace(/[\s·・:：,，.。「」【】\[\]（）()!！?？"'“"]/g, '').toLowerCase(); }
function esc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' '); }

function fetchJSON(url) {
  return new Promise(function (resolve) {
    var done = false;
    function fin(v) { if (!done) { done = true; resolve(v); } }
    var req = https.get(url, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } }, function (r) {
      var buf = '';
      r.setEncoding('utf8');
      r.on('data', function (c) { buf += c; if (buf.length > 2e6) req.destroy(); });
      r.on('end', function () { try { fin(JSON.parse(buf)); } catch (e) { fin(null); } });
    });
    req.on('timeout', function () { req.destroy(); });
    req.on('error', function () { fin(null); });
  });
}

// 读 seed 里的精选（安全：本地可信文件）
function loadSeed() {
  try {
    var text = fs.readFileSync(path.join(ROOT, 'data', 'feed.seed.js'), 'utf8');
    var sandbox = { window: {} };
    require('vm').runInNewContext(text, sandbox);
    return sandbox.window.WB_FEED || {};
  } catch (e) { return {}; }
}

Promise.all(SRC.map(function (s) {
  return fetchJSON('https://api.codelife.cc/api/top/list?lang=cn&id=' + encodeURIComponent(s.id)).then(function (j) {
    var rows = (j && j.data) || [];
    return rows.slice(0, 18).map(function (r, i) {
      return { title: r.title, hot: r.hotValue || '', link: r.link || '#', pf: s.name, rank: i + 1 };
    });
  }).catch(function () { return []; });
})).then(function (results) {
  var ok = results.filter(function (r) { return r.length; }).length;
  console.log('[gen_feed] platforms', ok + '/' + SRC.length);

  var merged = [], seen = {};
  for (var i = 0; i < 18; i++) {
    results.forEach(function (rows) {
      var r = rows[i];
      if (!r) return;
      var k = norm(r.title);
      if (!k || seen[k]) return;
      seen[k] = 1; merged.push(r);
    });
  }

  var seed = loadSeed();
  var cats = {}, used = {};
  CATS.forEach(function (c) {
    cats[c] = [];
    (seed[c] || []).forEach(function (n) {
      var k = norm(n.t);
      if (!k || used[k]) return;
      used[k] = 1;
      cats[c].push(n);
    });
  });

  var d = stamp().slice(0, 10).slice(5);
  merged.forEach(function (r) {
    var hit = CATS.filter(function (c) {
      return (KW[c] || []).some(function (w) { return String(r.title).indexOf(w) > -1; });
    });
    if (!hit.length) return;
    var k = norm(r.title);
    if (used[k]) return;
    used[k] = 1;
    hit.forEach(function (c) {
      cats[c].unshift({
        tag: '实时·' + r.pf,
        t: r.title,
        s: r.hot ? ('热度 ' + r.hot + ' · 来自' + r.pf + '实时热榜') : ('来自' + r.pf + '实时热榜'),
        src: r.pf,
        d: d,
        url: r.link,
        live: true
      });
    });
  });

  // 今日要点：每类取一条，标题去重
  var brief = [], usedBrief = {};
  [['ai', 'AI'], ['global', '出海'], ['jobs', '就业'], ['social', '民生']].forEach(function (p) {
    var list = cats[p[0]] || [];
    for (var j = 0; j < list.length; j++) {
      var k = norm(list[j].t);
      if (usedBrief[k]) continue;
      usedBrief[k] = 1;
      brief.push(p[1] + '：' + list[j].t);
      break;
    }
  });
  if (!brief.length) brief = seed.brief || [];

  function arr(items) {
    return items.map(function (n) {
      var parts = [];
      if (n.scope) parts.push('      scope: "' + esc(n.scope) + '",');
      parts.push('      tag: "' + esc(n.tag) + '",');
      parts.push('      t: "' + esc(n.t) + '",');
      parts.push('      s: "' + esc(n.s) + '",');
      parts.push('      src: "' + esc(n.src) + '",');
      parts.push('      d: "' + esc(n.d) + '",');
      parts.push('      url: "' + esc(n.url) + '"');
      if (n.live) parts[parts.length - 1] += ',\n      live: true';
      return '    {\n' + parts.join('\n') + '\n    }';
    }).join(',\n');
  }

  var out = '/* 每日情报源 · GitHub Actions 自动生成于 ' + stamp() + '（' + ok + '/4 平台）\n'
    + '   结构：brief / ai / social / politics / jobs / global（含 scope 境内·境外） */\n'
    + 'window.WB_FEED = {\n'
    + '  updatedAt: "' + stamp() + '",\n'
    + '  brief: [\n' + brief.map(function (s) { return '    "' + esc(s) + '"'; }).join(',\n') + '\n  ],\n'
    + CATS.map(function (c) { return '  ' + c + ': [\n' + arr(cats[c].slice(0, 20)) + '\n  ]'; }).join(',\n')
    + '\n};\n\n'
    + '/* 实时热榜接口（浏览器直连） */\n'
    + 'window.WB_LIVE = [\n'
    + SRC.map(function (s) { return '  { k: "' + s.k + '", name: "' + s.name + '", id: "' + s.id + '" }'; }).join(',\n')
    + '\n];\n\n'
    + 'window.WB_GLOBAL_KW = ' + JSON.stringify(KW.global) + ';\n';

  fs.writeFileSync(path.join(ROOT, 'data', 'feed.js'), out, 'utf8');
  console.log('[gen_feed] wrote data/feed.js', CATS.map(function (c) { return c + ':' + cats[c].length; }).join(' '));
}).catch(function (e) {
  console.error('[gen_feed] failed', e);
  process.exit(1);
});
