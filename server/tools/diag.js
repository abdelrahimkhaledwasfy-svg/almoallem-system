// تشخيص (قراية بس): طلبات عميل معيّن (البحث بالاسم جوه السكريبت — مفيش أسماء أو أرقام بتتطبع)
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const PII = /name|phone|address|location|lat|lng|notes|shop|customer/i;
const t = v => typeof v === 'number' && v > 1.7e12 ? new Date(v).toISOString() : v;
(async () => {
  const since = Date.now() - 4 * 86400000;
  const ords = (await db.collection('customerOrders').where('createdAt', '>=', since).get()).docs.map(d => Object.assign({ id: d.id }, d.data()));
  const mine = ords.filter(o => /عويض/.test(String(o.customerName || '') + String(o.shopName || '') + String(o.name || '')));
  console.log('ORDERS_FOUND', mine.length, 'of', ords.length);
  const ids = new Set();
  mine.sort((a, b) => a.createdAt - b.createdAt).forEach(o => {
    ids.add(o.id); ids.add(String(o.id).slice(-5));
    const meta = {}; Object.keys(o).forEach(k => { if (k === 'items' || PII.test(k)) return; const v = o[k]; meta[k] = (v && typeof v === 'object') ? JSON.stringify(v).slice(0, 150) : t(v); });
    console.log('ORDER', JSON.stringify(meta));
    (o.items || []).forEach(x => console.log('   ITEM', x.productCode, x.productName, 'qty', x.qty, x.unit || '', 'price', x.price));
  });
  const mv = (await db.collection('stockMovementRecords').where('date', '>=', new Date(since).toISOString()).get()).docs.map(d => d.data())
    .filter(m => [...ids].some(id => String(m.reference || '').includes(String(id).slice(-5))));
  mv.sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(m => console.log('MV', m.date, m.productCode, m.productName, m.type, 'qty', m.qty, '|', m.reference, '|', String(m.notes || '').slice(0, 70), '| by', m.user || m.by || ''));
  const logs = (await db.collection('auditLogRecords').where('date', '>=', new Date(since).toISOString()).get()).docs.map(d => d.data())
    .filter(l => [...ids].some(id => String(l.details || '').includes(String(id).slice(-5))));
  logs.forEach(l => console.log('LOG', l.date, l.fullName || l.username, '|', l.type));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
