// استرجاع (2026-12-02، بموافقة المدير): كولا كنز P003 من نسخة الفجر + رصيده 30 (آخر رصيد في حركات المخزن)، وإخفاء P001/P002 (التجريبيين) من الأبليكشن
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
(async () => {
  const parts = (await db.collection('backups').doc('2026-12-02').collection('parts').get()).docs.map(d => d.data()).sort((a, b) => a.i - b.i);
  const j = JSON.parse(parts.map(p => p.data).join(''));
  const p3 = (j.products || []).find(p => p.code === 'P003');
  const inv3 = (j.inventory || {}).P003;
  if (!p3 || !/كنز/.test(p3.name)) throw new Error('backup P003 not found');
  const pRef = db.collection('productRecords').doc('P003'), iRef = db.collection('inventoryRecords').doc('P003');
  const [ps, is] = await Promise.all([pRef.get(), iRef.get()]);
  if (!ps.exists) { await pRef.set(p3); console.log('RESTORED product P003', p3.name, p3.price); } else console.log('P003 product exists, skipped:', ps.data().name);
  if (!is.exists) { await iRef.set(Object.assign({}, inv3, { qty: 30 })); console.log('RESTORED inventory P003 qty 30'); } else console.log('P003 inventory exists, skipped qty', is.data().qty);
  for (const c of ['P001', 'P002']) { const r = db.collection('productRecords').doc(c); const s = await r.get(); if (s.exists && /تجريبي/.test(s.data().name || '')) { await r.set({ showInApp: false }, { merge: true }); console.log('HIDDEN', c); } }
  const id = Date.now() + '-restore';
  await db.collection('auditLogRecords').doc(id).set({ id, date: new Date().toISOString(), username: 'server', fullName: 'السيرفر (تلقائي)', role: '-', type: 'استرجاع صنف', details: 'رجّعنا "كولا كنز 300 مل *24 قطعة" (P003) من نسخة 2-12 الفجر برصيد 30، وأخفينا P001/P002 (أصناف تجريبية) من الأبليكشن' });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
