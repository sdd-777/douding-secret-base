/* 学习日常聊天窗 → 工作台的同步区。
   规则：聊天里说「我开始写X了」记一条 start；说「我写完了，学到了Y」记一条 done。
   id 用 日期+时间 保证唯一，前端按 id 去重合并进 localStorage。

   格式：
   { id:'study-YYYYMMDD-HHMM', d:'YYYY-MM-DD', t:'HH:MM', phase:'start', title:'法语作业' }
   { id:'study-YYYYMMDD-HHMM', d:'YYYY-MM-DD', t:'HH:MM', phase:'done', title:'法语作业', learned:'学到了...', min:25 }

   phase: start=开始 / done=完成；learned=学到了什么；min=这次学了多久（可空）。 */
window.WB_STUDY_INBOX = [
  { id:'study-20261206-1214', d:'2026-12-06', t:'12:14', phase:'start', title:'法语作业第五课练习', learned:'', min:0 },
  { id:'study-20261206-1309', d:'2026-12-06', t:'13:09', phase:'done', title:'法语作业第五课练习', learned:'家具/衣服类词阴阳性；les/des 区分；单词含义与写法', min:0 },
  { id:'study-20261206-1448', d:'2026-12-06', t:'14:48', phase:'start', title:'法语作业第六课练习', learned:'', min:0 },
  { id:'study-20261206-1558', d:'2026-12-06', t:'15:58', phase:'done', title:'法语作业第六课练习', learned:'主有形容词与后接名词一致（非拥有者）；重读人称代词形式与用法；否定句形式', min:0 },
  { id:'study-20261206-1633', d:'2026-12-06', t:'16:33', phase:'start', title:'法语作业第七课练习', learned:'', min:0 }
,
  { id:"study-20261206-1718", d:"2026-12-06", t:"17:18", phase:"done", title:"法语作业第七课练习", learned:"指示形容词；quel、comment、combien 的用法", min:0 }
,
  { id:"study-20261206-1904", d:"2026-12-06", t:"19:04", phase:"start", title:"法语作业第九课练习", learned:"", min:0 }
,
  { id:"study-20261206-2034", d:"2026-12-06", t:"20:34", phase:"start", title:"法语第十七课预习", learned:"", min:0 }
,
  { id:'study-20261207-1540', d:'2026-12-07', t:'15:40', phase:'start', title:'卫生保健题库复习', learned:'', min:25 },
  { id:'study-20261208-1024', d:'2026-12-08', t:'10:24', phase:'done', title:'法语 L17 口语句子练习', learned:'Il faut + 部分冠词 du/de la/des；量词后要用 de（deux bouteilles de lait）', min:3 }
,
  { id:'study-20261208-1025', d:'2026-12-08', t:'10:25', phase:'start', title:'卫生保健知识点复习', learned:'', min:25 }
,
  { id:'study-20261208-1124', d:'2026-12-08', t:'11:24', phase:'done', title:'卫生保健知识点复习', learned:'', min:59 }
];
