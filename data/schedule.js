/* 豆丁の秘密基地 · 课表 / 期末排班 / 作息 / 复习计划
   来源：用户 2026-12-05 发的课表截图（第15周）与期末排班截图。
   后续新增日程：在此追加即可，日程引擎会自动重排。 */
window.WB_SCHEDULE = {
  v: '20261205a',
  /* 作息基线 */
  routine: {
    sleepTarget: '00:30',        // 一周渐进后的最终目标
    sleepPlan: [
      { d: '2026-12-06', target: '01:30' },
      { d: '2026-12-07', target: '01:20' },
      { d: '2026-12-08', target: '01:10' },
      { d: '2026-12-09', target: '01:00' },
      { d: '2026-12-10', target: '00:50' },
      { d: '2026-12-11', target: '00:40' },
      { d: '2026-12-12', target: '00:30' }
    ],
    sleepOld: '01:00',
    winddownMin: 60,             // 睡前 1 小时洗漱 + 洗衣服
    morningWashMin: 10,
    breakfastMin: 10,
    lunchMin: 30,
    napMin: 20,
    dinnerMin: 30,
    afterDinnerWalkMin: 10,
    pomodoroMin: 25,
    breakMin: 5,
    longBreakMin: 20,          // 每 4 个番茄后长休
    cycle: 4,                  // 4 个番茄一轮
    maxBlockMin: 50,           // 单个任务块上限，超过就拆行
    wake: { earlyClass: '07:20', noEarlyClass: '08:30', weekend: '09:00' }
  },
  /* 课表：key = 周一..周日；节次按截图时间段 */
  periods: {
    '1': '08:00-08:45', '2': '08:55-09:40',
    '3': '10:05-10:50', '4': '11:00-11:45',
    '5': '11:55-12:40', '6': '13:30-14:15',
    '7': '14:25-15:10', '8': '15:20-16:05',
    '9': '16:20-17:05', '10': '17:15-18:00',
    '11': '18:00-18:45', '12': '18:55-19:40',
    '13': '19:50-20:35', '14': '20:45-21:30'
  },
  courses: {
    '周一': [
      { p: '1-2', name: '基础法语 I', code: '2055', place: '科研实验大楼301 / 8楼B104', note: '早八' },
      { p: '3-4', name: '习近平新时代中国特色社会主义思想概论', code: '1126', place: '固定楼四', note: '' },
      { p: '7-8', name: '卫生保健', code: '0815', place: '在线教学（直播）', note: '' }
    ],
    '周二': [
      { p: '3-4', name: '中西文明对话', code: '2058', place: '二教205', note: '' },
      { p: '5-6', name: '国际组织理论与实践 / 语言技术与数字沟通 / 基础法语 I', code: '2065/2045/2055', place: '教楼331', note: '分周轮换' },
      { p: '7-8', name: '语言技术与数字沟通 / 综合法语视听说 I', code: '2045/2059', place: '教楼331', note: '分周轮换' }
    ],
    '周三': [
      { p: '3-4', name: '微积分', code: '2051', place: '二教211', note: '' },
      { p: '5-6', name: '基础法语 I', code: '2055', place: '科研实验大楼301 / 教楼331', note: '' },
      { p: '7-8', name: '新时代语言景观', code: '2063', place: '科研实验大楼B107', note: '' }
    ],
    '周四': [
      { p: '3-4', name: 'Python程序设计 / 英语演讲与辩论 I', code: '1437/2061', place: '科研实验大楼603 / 科研楼403', note: '' },
      { p: '5-6', name: '语言技术与数字沟通', code: '2045', place: '科研实验大楼B104', note: '' },
      { p: '7-8', name: '国际组织理论与实践', code: '2065', place: '二教109', note: '' }
    ],
    '周五': [
      { p: '3-4', name: '微积分', code: '2051', place: '二教211', note: '' },
      { p: '5-6', name: '体育 I（游泳）', code: '0736', place: '武川游泳馆', note: '' },
      { p: '7-8', name: '基础法语 I / 综合法语视听说 I', code: '2055/2059', place: '教楼331', note: '分周轮换' }
    ],
    '周六': [], '周日': []
  },
  /* 期末排班（截图逐行） */
  exams: [
    { code: '0815', name: '卫生保健', date: '2026-12-08', time: '15:50-16:20', place: '机投228', type: '提前考' },
    { code: '0736', name: '体育 I（游泳）', date: '', time: '待发布', place: '', type: '随班考' },
    { code: '2045', name: '语言技术与数字沟通', date: '2027-01-04', time: '14:00-16:00', place: '一教207', type: '大规模考' },
    { code: '2059', name: '综合法语视听说 I', date: '2027-01-04', time: '09:00-11:00', place: '一教211', type: '大规模考' },
    { code: '2055', name: '基础法语 I', date: '2027-01-05', time: '14:00-16:00', place: '二教214', type: '大规模考' },
    { code: '1126', name: '习近平新时代中国特色社会主义思想概论', date: '2027-01-06', time: '09:00-11:00', place: '二教211', type: '大规模考' },
    { code: '1437', name: 'Python程序设计', date: '2027-01-06', time: '14:00-16:00', place: '科研实验大楼603', type: '大规模考' },
    { code: '2051', name: '微积分', date: '2027-01-07', time: '14:00-16:00', place: '一教101', type: '大规模考' },
    { code: '2061', name: '英语演讲与辩论 I', date: '2026-12-24', time: '理论考', place: '', type: '随班考（按用户口径）' },
    { code: '2058', name: '中文周游对话', date: '2026-11-10', time: '13:00-15:00', place: '一教102', type: '提前考（已过）' },
    { code: '2063', name: '新时代语言景观', date: '', time: '论文/案例/报告/大作业', place: '', type: '非考试' },
    { code: '2065', name: '国际组织理论与实践', date: '', time: '论文/案例/报告/大作业', place: '', type: '非考试' }
  ],
  /* 复习计划：每科按 D-14 / D-7 / D-3 / D-1 四轮；具体内容后续补充 */
  review: [
    { course: '卫生保健', exam: '2026-12-08', rounds: [
      /* D-1 那轮已由任务台里 seed16「错题二刷」承担，这里不再重复排 */
      { d: -3, focus: '通读课件 + 重点概念', note: '12.8 15:50 机投228' },
      { d: -2, focus: '做题/自测', note: '' }
    ]},
    { course: '英语演讲与辩论 I', exam: '2026-12-24', rounds: [
      { d: -14, focus: '理论框架梳理', note: '12.24 理论考（按用户口径）' },
      { d: -7, focus: '题型练习', note: '' },
      { d: -3, focus: '模拟 + 背诵', note: '' },
      { d: -1, focus: '错题速过', note: '' }
    ]},
    { course: '语言技术与数字沟通', exam: '2027-01-04', rounds: [
      { d: -14, focus: '概念 + 课件', note: '1.4 14:00 一教207' },
      { d: -7, focus: '案例练习', note: '' },
      { d: -3, focus: '重点回顾', note: '' },
      { d: -1, focus: '速记', note: '' }
    ]},
    { course: '综合法语视听说 I', exam: '2027-01-04', rounds: [
      { d: -14, focus: 'L09 听力 + 课文', note: '1.4 09:00 一教211' },
      { d: -7, focus: '听写 + 口语', note: '' },
      { d: -3, focus: '错题 + 听音频', note: '' },
      { d: -1, focus: '轻复习', note: '' }
    ]},
    { course: '基础法语 I', exam: '2027-01-05', rounds: [
      { d: -14, focus: 'L15/L16 课文 + 语法', note: '1.5 14:00 二教214' },
      { d: -7, focus: '代词式动词 + lire/écrire', note: '' },
      { d: -3, focus: '听写 + 拼写', note: '' },
      { d: -1, focus: '速过笔记', note: '' }
    ]},
    { course: '习近平新时代中国特色社会主义思想概论', exam: '2027-01-06', rounds: [
      { d: -14, focus: '框架梳理', note: '1.6 09:00 二教211' },
      { d: -7, focus: '重点论述', note: '' },
      { d: -3, focus: '背诵', note: '' },
      { d: -1, focus: '速记', note: '' }
    ]},
    { course: 'Python程序设计', exam: '2027-01-06', rounds: [
      { d: -14, focus: '基础语法 + 例题', note: '1.6 14:00 科研实验大楼603' },
      { d: -7, focus: '刷题', note: '' },
      { d: -3, focus: '错题 + 高频考点', note: '' },
      { d: -1, focus: '速过', note: '' }
    ]},
    { course: '微积分', exam: '2027-01-07', rounds: [
      { d: -14, focus: '章节梳理', note: '1.7 14:00 一教101 · 具体章节待补充' },
      { d: -7, focus: '例题 + 公式', note: '' },
      { d: -3, focus: '真题', note: '' },
      { d: -1, focus: '公式速记', note: '' }
    ]}
  ],
  /* 固定日程（讲座 / 训练 / 约见）：与上课同等地占用时间，排期自动避让 */
  events: [
    { date: '2026-12-06', s: '19:00', e: '20:30', label: '学联内训讲座', place: '梯十二教室' },
    { date: '2026-12-07', s: '19:00', e: '19:30', label: '语音练习', place: '红瓦楼526' },
    { date: '2026-12-08', s: '19:00', e: '21:00', label: '喜剧联盒国盲盒秀', place: '喜联空间·新天地' }
  ],
  /* 法语练习册进度：现在要写到第 17 课，且 4/8/12/16 也得补上（DDL 12-09 中午前）。
     已写完：1/2/3/5/6/7/9；剩 4/8/10/11/12/13/14/15/16/17 共 10 课。
     deferred 只影响顺序：10–17 先写，跳过的 4 和 8 排在队尾。 */
  frWorkbook: {
    total: 17,
    done: [1, 2, 3, 5, 6, 7, 9],
    inProgress: [],
    deferred: [4, 8],
    perDay: 6,                 // DDL 12-09 中午前要收尾，一天最多排 6 课（有空档才排）
    minPerLesson: 45           // 写 + 批改一课
  },
  /* 任务字段补丁：seed 只补缺失任务，不会改已存在的；这里按 id 覆盖指定字段，只跑一次 */
  taskPatches: {
    v: '20261207f',
    list: [
      { id: 'seed04', set: {
        title: '法语练习册写完整（第1–17课，含跳过的4和8）',
        ddl: '2026-12-09', est: 450, pri: '高', pin: 1
      } },
      { id: 'seed02', set: { title: '12.8 卫生保健期末考（15:50 · 机投228）' } },
      /* 时长口径校准：今天下午 + 晚上一共 200 分钟复习，考前 30 分钟速过 */
      { id: 'seed14', set: { est: 80, pin: 1 } },
      { id: 'seed15', set: { est: 60, pin: 1 } },
      { id: 'seed16', set: { est: 50, pin: 1 } },
      { id: 'seed17', set: { title: '卫生保健：考前 30 分钟速过错题页', est: 30, pin: 1 } }
    ],
    ddlAdd: [
      { title: '法语练习册 1–17 课全写完（写 + 批改）', date: '2026-12-09', time: '12:00', kind: '作业' },
      { title: '卫生保健期末考', date: '2026-12-08', time: '15:50', kind: '考试' }
    ]
  },
  /* 特殊日程：不排正式任务，只排地铁轻任务 */
  specialDays: [
    { date: '2026-12-13', type: '出行', label: '和 miki citywalk',
      light: [
        { title: '法语听力：L09 听音频 1 遍', min: 25 },
        { title: '英语 shadow 跟读', min: 25 },
        { title: '看书（随身书）', min: 25 }
      ], noOtherTasks: true }
  ],
  /* 法语周一早八前复习（用户要求督促） */
  frenchMonday: {
    when: '周一 08:00 基础法语 I',
    deadline: '2026-12-07 08:00',
    items: [
      'L15《Le dimanche matin》：代词式动词 se lever / se laver / s’habiller；lire 与 écrire 现在时变位',
      'L16《Une journée avec Laure Manaudou》：se terminer 被动意味；par jour / par nuit 频率表达；核心词 championne, toilette, céréales, piscine, entraînement, nager, kilomètre, libre, se détendre',
      '视听说 L09《Bon week-end !》：周末活动词汇（faire du jogging / regarder un film / écouter de la musique / lire / se promener / faire les courses / faire le ménage）；何时（samedi matin / l’après-midi / vers quinze heures）与频率（souvent / toujours / jamais / généralement / parfois）；听音频回答第09讲作业'
    ]
  }
};
