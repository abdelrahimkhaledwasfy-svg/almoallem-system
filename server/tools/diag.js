// تشخيص (قراية بس): حساب واحد بعينه — من غير طباعة بيانات عملاء تانيين
process.env.TZ = 'Africa/Cairo';
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const t = v => v ? new Date(typeof v === 'object' && v.toMillis ? v.toMillis() : v).toLocaleString('en-GB') : '-';
(async () => {
  const id = '0123456789';
  const ac = await db.collection('appCustomers').doc(id).get();
  const d = ac.exists ? ac.data() : null;
  console.log('appCustomers exists:', ac.exists, '| fields:', d ? Object.keys(d).filter(k => !/pass|hash/i.test(k)).join(',') : '-');
  if (d) console.log('createdAt:', t(d.createdAt), '| createdByRep:', d.createdByRep || '-', '| createdFrom:', d.createdFrom || '-', '| name:', d.name || d.shopName || '-');
  const cr = await db.collection('customerRecords').where('phone', '==', id).get();
  console.log('customerRecords:', cr.size, cr.docs.map(x => (x.data().code || x.id) + ' / ' + (x.data().name || '') + ' / ' + (x.data().shopName || '') + ' / created ' + t(x.data().createdAt)).join(' | '));
  const seen = await db.collection('customerCarts').doc('seen_' + id).get();
  console.log('last seen:', seen.exists ? t(seen.data().lastSeenAt) : '-', seen.exists ? '| device: ' + (seen.data().platform || seen.data().ua || '-').toString().slice(0, 80) : '');
  const o = await db.collection('customerOrders').where('phone', '==', id).get();
  console.log('orders:', o.size, o.docs.map(x => t(x.data().createdAt) + ' ' + x.data().status + ' ' + x.data().total).join(' | '));
  const au = await db.collection('auditLogRecords').orderBy('date', 'desc').limit(3000).get();
  au.docs.map(x => x.data()).filter(x => String(x.details || '').includes(id) || String(x.details || '').includes('تجريبي')).slice(0, 10).forEach(x => console.log('audit:', t(x.date), '|', x.fullName, '|', x.type, '|', String(x.details).slice(0, 120)));
  process.exit(0);
})().catch(e => { console.log('diag failed', e.code, e.message); process.exit(0); });
