// تجربة الحظر على حساب "تجريبي" (01234567890): بنحظره "ممنوع يطلب"، ونتأكد إن الأبليكشن (من غير صلاحيات) يقدر يقرا الحظر،
// وبعدين بنفك الحظر على طول. مبيلمسش أي عميل تاني.
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
(async () => {
  const ref = db.collection('appMeta').doc('blocked_1234567890');
  await ref.set({ level: 'order', at: Date.now(), test: true });
  console.log('1) اتحظر مؤقتًا (ممنوع يطلب)');
  // قراية زي الأبليكشن بالظبط: REST من غير أي تسجيل دخول (قواعد Firestore بتتطبق)
  const url = 'https://firestore.googleapis.com/v1/projects/almoallem-system/databases/(default)/documents/appMeta/blocked_1234567890?key=AIzaSyCypCZMxYLYCOtQZSCVdQFdf1STPxBKzlc';
  const r = await fetch(url); const j = await r.json().catch(() => ({}));
  console.log('2) الأبليكشن قرا الحظر؟', r.status, r.ok ? ('level=' + ((j.fields || {}).level || {}).stringValue) : JSON.stringify(j).slice(0, 200));
  await ref.set({ level: '', at: Date.now() });
  const r2 = await fetch(url); const j2 = await r2.json().catch(() => ({}));
  console.log('3) اتفك الحظر — الأبليكشن شايف level=' + JSON.stringify(((j2.fields || {}).level || {}).stringValue));
  process.exit(0);
})().catch(e => { console.log('failed', e.code, e.message); process.exit(0); });
