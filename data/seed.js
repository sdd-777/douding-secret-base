/* 一次性种子：上课记录 + 任务清单。版本化注入，不覆盖用户已有数据。 */
window.WB_SEED = {
  v: '20261207c',
  fr: {
    base: {
      lessons: {
        "15": { date: '2026-12-04', theme: 'Le dimanche matin · 周日早晨', ppt: true, hw: false, rev: {}, mastery: 0 },
        "16": { date: '2026-12-04', theme: 'Une journée avec Laure Manaudou · 游泳运动员的一天', ppt: true, hw: false, rev: {}, mastery: 0 }
      }
    },
    oral: {
      lessons: {
        "9": { date: '2026-12-04', theme: 'Bon week-end ! · 周末（起床/运动休闲/听音频辨认活动）', ppt: true, hw: false, rev: {}, mastery: 0 }
      }
    }
  },
  tasks: [
    { id: 'seed01', title: '12.24英语演讲与辩论理论考', cat: '考试', course: '通识', ddl: '2026-12-24', est: 120, pri: '高', done: false },
    { id: 'seed02', title: '12.8卫生保健期末考', cat: '考试', course: '通识', ddl: '2026-12-08', est: 120, pri: '高', done: false },
    { id: 'seed03', title: '12.7号前拍好法语vlog"我的一天"（基础法语作业）', cat: '作业', course: '基础法语', ddl: '2026-12-07', est: 80, pri: '高', done: false },
    { id: 'seed04', title: '在这周末补齐法语作业（从第一课补到16课）', cat: '作业', course: '基础法语', ddl: '2026-12-06', est: 240, pri: '高', done: false },
    { id: 'seed05', title: '周末找时间恶补python（三小时B站网课）', cat: '复习', course: '通识', ddl: '2026-12-06', est: 180, pri: '中', done: false },
    { id: 'seed06', title: '练习发音', cat: '复习', course: '基础法语', ddl: '', est: 15, pri: '中', done: false },
    { id: 'seed07', title: '完善豆丁の秘密基地', cat: '其他', course: '生活', ddl: '', est: 60, pri: '中', done: false },
    { id: 'seed08', title: '晚上出去散步或骑行一次（周末）', cat: '生活', course: '生活', ddl: '2026-12-06', est: 45, pri: '低', done: false },
    { id: 'seed09', title: '12.13前练两次跳绳（晚上体育场十点关门）', cat: '生活', course: '生活', ddl: '2026-12-13', est: 40, pri: '中', done: false },
    { id: 'seed10', title: '12.13前去练一次游泳（目标：学会蛙泳腿和手，并尝试换气，可通过B站课程练习）', cat: '生活', course: '生活', ddl: '2026-12-13', est: 90, pri: '中', done: false },
    { id: 'seed11', title: '做一次英语shadow（15min左右）', cat: '复习', course: '通识', ddl: '', est: 15, pri: '中', done: false },
    { id: 'seed12', title: '领取一个月一次的垃圾袋', cat: '生活', course: '生活', ddl: '', est: 10, pri: '低', done: false },
    { id: 'seed13', title: '第09讲作业：听音频回答问题（见PPT第三部分，答学生材料表格，有时间听写段落）', cat: '作业', course: '法语视听说', ddl: '2026-12-11', est: 30, pri: '高', done: false },
    /* 12-07 新增：卫生保健 12-08 考试，她有题库 + 复习资料 */
    { id: 'seed14', title: '卫生保健：题库刷一遍，标记不确定的题', cat: '复习', course: '通识', ddl: '2026-12-08', est: 80, pri: '高', done: false },
    { id: 'seed15', title: '卫生保健：复习资料过重点，把错题整理成一页', cat: '复习', course: '通识', ddl: '2026-12-08', est: 60, pri: '高', done: false },
    { id: 'seed16', title: '卫生保健：错题二刷 + 速记易错点', cat: '复习', course: '通识', ddl: '2026-12-08', est: 50, pri: '高', done: false },
    { id: 'seed17', title: '卫生保健：考前 30 分钟速过错题页', cat: '复习', course: '通识', ddl: '2026-12-08', est: 30, pri: '高', done: false }
  ]
};
