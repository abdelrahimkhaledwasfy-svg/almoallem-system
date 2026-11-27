// تشخيص (قراية بس): حسابات الدخول للسيستم
process.env.TZ = 'Africa/Cairo';
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const t = s => s ? new Date(s).toLocaleString('en-GB') : '-';
(async () => {
  console.log('== حسابات الدخول (Firebase Auth) — أنظمة السيستم بس');
  const list = await admin.auth().listUsers(1000);
  list.users.filter(u => /@almoallem-system\.local$/.test(u.email || '')).forEach(u =>
    console.log(u.email, '| disabled:', u.disabled, '| created:', t(u.metadata.creationTime), '| last sign-in:', t(u.metadata.lastSignInTime), '| last refresh:', t(u.metadata.lastRefreshTime)));
  console.log('== systemRoles/main');
  const r = await db.collection('systemRoles').doc('main').get();
  Object.entries((r.exists && r.data()) || {}).forEach(([k, v]) => console.log(k, '|', v && v.username, '|', v && v.role, '| active:', v && v.active));
  console.log('== آخر تسجيلات دخول (audit)');
  const au = await db.collection('auditLogRecords').orderBy('date', 'desc').limit(1500).get();
  au.docs.map(d => d.data()).filter(x => /تسجيل (دخول|خروج)/.test(x.type || '')).slice(0, 15).forEach(x => console.log(t(x.date), '|', x.username, '|', x.fullName, '|', x.type));
  console.log('== serverStatus'); const ss = await db.collection('meta').doc('serverStatus').get(); console.log(JSON.stringify(ss.data() || {}).slice(0, 600));
  process.exit(0);
})().catch(e => { console.log('diag failed', e.code, e.message); process.exit(0); });
