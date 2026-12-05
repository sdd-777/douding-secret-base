/* 喝水提醒会话 → 工作台的同步区。
   规则：每次有人在聊天里回复「喝了多少」，就在这里追加一条，id 用 日期+时间 保证唯一。
   格式：{ id:'inbox-YYYYMMDD-HHMM', d:'YYYY-MM-DD', t:'HH:MM', ml:数字, note:'来源' }
   前端按 id 去重合并进 localStorage，不会重复计数。 */
window.WB_WATER_INBOX = [
  { id: 'inbox-20261205-1422', d: '2026-12-05', t: '14:22', ml: 260, note: '12:30提醒 · 半杯（520ml 保温杯）' }
];
