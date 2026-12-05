/* 手机 WorkBuddy → 工作台通用更新通道
   电脑离线时，手机端只要能写 GitHub 仓库，就能把更新放进这里；
   工作台联网打开时会自动合并进本机 localStorage，按 id 去重，不会重复导入。

   支持类型：
   task  { id, type:'task', title, ddl?, est?, pri?, cat?, course? }
   ddl   { id, type:'ddl', title, date?, time?, kind? }
   water { id, type:'water', d, t?, ml, note? }

   示例：
   window.WB_PHONE_INBOX = [
     { id:'phone-20261205-001', type:'task', title:'写法语练习册 L1-L4', ddl:'2026-12-08', est:25, pri:'高', cat:'作业', course:'基础法语' },
     { id:'phone-20261205-002', type:'ddl', title:'交卫生保健作业', date:'2026-12-08', kind:'作业' },
     { id:'phone-20261205-003', type:'water', d:'2026-12-05', t:'15:30', ml:260, note:'手机 WorkBuddy' }
   ];
*/
window.WB_PHONE_INBOX = [];
