// تشخيص (قراية بس): أصناف "منتج تجريبي" — هل اتكتبت على أصناف حقيقية؟ (أسماء أصناف بس، مفيش بيانات عملاء)
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const show = p => p ? `${p.code} | ${p.name} | سعر ${p.price} | تكلفة ${p.cost} | وحدة ${p.unit} | في الأبليكشن ${p.showInApp} | addedAt ${p.addedAt ? new Date(p.addedAt).toISOString() : '-'}` : '-';
(async () => {
  const prods = (await db.collection('productRecords').get()).docs.map(d => Object.assign({ _id: d.id }, d.data()));
  console.log('عدد الأصناف:', prods.length);
  prods.filter(p => /تجريبي/.test(p.name || '') || ['P001', 'P002', 'P003'].includes(p.code) || /كنز/.test(p.name || '')).forEach(p => console.log('LIVE', p._id, '=>', show(p)));
  const days = (await db.collection('backups').get()).docs.map(d => d.id).sort().reverse();
  for (const day of days.slice(0, 14)) {
    try {
      const parts = (await db.collection('backups').doc(day).collection('parts').get()).docs.map(d => d.data()).sort((a, b) => a.i - b.i);
      const j = JSON.parse(parts.map(p => p.data).join(''));
      const arr = j.products || Object.values((j.raw || {}).productRecords || {});
      const pick = arr.filter(p => ['P001', 'P002', 'P003'].includes(p.code) || /تجريبي|كنز/.test(p.name || ''));
      console.log('BACKUP', day, 'n=' + arr.length, pick.map(p => `${p.code}:${p.name}:${p.price}`).join(' || '));
    } catch (e) { console.log('BACKUP', day, 'err', e.message); }
  }
  const logs = (await db.collection('auditLogRecords').where('date', '>=', new Date(Date.now() - 20 * 86400000).toISOString()).get()).docs.map(d => d.data())
    .filter(l => /P00[123]\b|تجريبي|كنز/.test(String(l.details || '')) || /صنف|استعادة|مزامنة|استيراد/.test(String(l.type || '')));
  logs.sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(-40).forEach(l => console.log('LOG', l.date, l.fullName || l.username, l.role, '|', l.type, '|', String(l.details || '').slice(0, 160)));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
