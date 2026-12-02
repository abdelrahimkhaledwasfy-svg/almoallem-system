// تشخيص (قراية بس): الأصناف P001-P003 — مقارنة بالنسخة الاحتياطية + طلبات/فواتير النهارده عليها + تنبيهات الأمان
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const C = ['P001', 'P002', 'P003'];
(async () => {
  const parts = (await db.collection('backups').doc('2026-12-02').collection('parts').get()).docs.map(d => d.data()).sort((a, b) => a.i - b.i);
  const j = JSON.parse(parts.map(p => p.data).join(''));
  const bk = {}; (j.products || []).forEach(p => { bk[p.code] = p; });
  for (const c of C) {
    const s = await db.collection('productRecords').doc(c).get();
    console.log('LIVE', c, s.exists ? JSON.stringify(s.data()).slice(0, 400) : 'MISSING');
    console.log('BACK', c, JSON.stringify(bk[c] || null).slice(0, 400));
    const inv = await db.collection('inventoryRecords').doc(c).get();
    console.log('INV ', c, inv.exists ? JSON.stringify(inv.data()).slice(0, 200) : 'MISSING', '| backup inv', JSON.stringify((j.inventory || {})[c] || null).slice(0, 200));
  }
  const since = new Date('2026-12-02T00:00:00Z').getTime();
  const ords = (await db.collection('customerOrders').where('createdAt', '>=', since).get()).docs.map(d => Object.assign({ id: d.id }, d.data()));
  ords.forEach(o => (o.items || []).filter(x => C.includes(x.productCode)).forEach(x => console.log('ORDER', o.id, o.status, x.productCode, x.productName, 'qty', x.qty, 'price', x.price)));
  const invs = (await db.collection('invoiceRecords').get()).docs.map(d => d.data()).filter(i => String(i.date || '') >= '2026-12-02');
  invs.forEach(i => (i.items || []).filter(x => C.includes(x.productCode)).forEach(x => console.log('INVOICE', i.id, i.type, x.productCode, x.productName, 'qty', x.qty || x.quantity, 'price', x.price)));
  const logs = (await db.collection('auditLogRecords').where('date', '>=', '2026-11-26').get()).docs.map(d => d.data()).filter(l => /تنبيه أمان/.test(l.type || '') || /local products|تجريبي/.test(String(l.details || '')));
  logs.sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(l => console.log('SEC', l.date, l.fullName || l.username, l.role, '|', l.type, '|', String(l.details || '').slice(0, 220)));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
