/* 你好法语 A1（Le Nouveau Taxi ! 1）课程结构：9 个 Unité × 4 个 Leçon = 36 课
   课名以老师 PPT 为准，theme 字段可随时在页面上改。
   对应自学网站：https://sdd-777.github.io/bonjour-fr-a1/ （教材同步已录入 Leçon 1-36）*/
window.FR_UNITS = [
  { u: 1, theme: "问候 · 自我介绍", lessons: [1, 2, 3, 4] },
  { u: 2, theme: "人物 · 职业 · 描述", lessons: [5, 6, 7, 8] },
  { u: 3, theme: "方位 · 城市 · 问路", lessons: [9, 10, 11, 12] },
  { u: 4, theme: "日常作息 · 时间", lessons: [13, 14, 15, 16] },
  { u: 5, theme: "饮食 · 购物", lessons: [17, 18, 19, 20] },
  { u: 6, theme: "过去的事 · 叙述", lessons: [21, 22, 23, 24] },
  { u: 7, theme: "计划 · 将来", lessons: [25, 26, 27, 28] },
  { u: 8, theme: "感受 · 建议", lessons: [29, 30, 31, 32] },
  { u: 9, theme: "综合运用 · 收尾", lessons: [33, 34, 35, 36] }
];

/* 自学网站的练习入口 */
window.FR_SITE = {
  home: "https://sdd-777.github.io/bonjour-fr-a1/",
  links: [
    { k: "教材同步", d: "课文朗读 + 单词表 + 语法注释", u: "https://sdd-777.github.io/bonjour-fr-a1/" },
    { k: "句型造句", d: "看中文逐词打出法语句", u: "https://sdd-777.github.io/bonjour-fr-a1/" },
    { k: "朗读跟读", d: "原速 / 慢速 / 逐词 + 打分", u: "https://sdd-777.github.io/bonjour-fr-a1/" },
    { k: "默写错题本", d: "拍照识别 → 默写 → 检查", u: "https://sdd-777.github.io/bonjour-fr-a1/" }
  ]
};

/* 复习节奏：上课后 D1 / D3 / D7 各过一遍 */
window.FR_REVIEW_DAYS = [1, 3, 7];
