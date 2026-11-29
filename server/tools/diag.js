// تشخيص (قراية بس، أرقام إجمالية): طلبات العملاء من الأبليكشن بالساعة/اليوم آخر 5 أيام
process.env.TZ = 'Africa/Cairo';
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
(async () => {
  const o = (await db.collection('customerOrders').where('createdAt', '>=', Date.now() - 5 * 86400000).get()).docs.map(d => d.data());
  const day = {};
  o.forEach(x => { const d = new Date(x.createdAt); const k = (d.getMonth() + 1) + '-' + d.getDate(); const t = (x.repCode || x.source === 'rep') ? 'rep' : 'app'; day[k] = day[k] || { app: 0, rep: 0 }; day[k][t]++; });
  console.log('طلبات باليوم (app = العميل نفسه، rep = المندوب):', JSON.stringify(day));
  const last = o.filter(x => !(x.repCode || x.source === 'rep')).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8).map(x => new Date(x.createdAt).toLocaleString('en-GB') + ' ' + x.status);
  console.log('آخر طلبات من العملاء:', last.join(' | '));
  const h = {}; o.filter(x => !(x.repCode || x.source === 'rep') && x.createdAt > Date.now() - 86400000).forEach(x => { const k = new Date(x.createdAt).getHours(); h[k] = (h[k] || 0) + 1; });
  console.log('آخر 24 ساعة بالساعة:', JSON.stringify(h));
  // سلال فيها أصناف واتحدثت آخر 24 ساعة ومفيش طلب بعدها (ممكن يكون عميل وقف عند التأكيد)
  const carts = (await db.collection('customerCarts').get()).docs.filter(d => d.id.indexOf('seen_') !== 0).map(d => d.data());
  const recentCarts = carts.filter(c => (c.items && Object.keys(c.items).length) && (Number(c.updatedAt) || 0) > Date.now() - 86400000);
  console.log('سلال فيها أصناف ومتحدثة آخر 24 ساعة:', recentCarts.length);
  process.exit(0);
})().catch(e => { console.log('diag failed', e.code, e.message); process.exit(0); });
