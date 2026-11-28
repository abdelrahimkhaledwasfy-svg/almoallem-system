// تشخيص (قراية بس، أرقام إجمالية فقط): تسجيلات الأبليكشن آخر أيام
process.env.TZ = 'Africa/Cairo';
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const D = 86400000;
(async () => {
  const ac = (await db.collection('appCustomers').where('createdAt', '>=', Date.now() - 10 * D).get()).docs.map(d => d.data());
  const byDay = {}; ac.forEach(a => { const k = new Date(a.createdAt).toISOString().slice(5, 10); byDay[k] = (byDay[k] || 0) + 1; });
  console.log('تسجيلات جديدة باليوم (آخر 10 أيام):', JSON.stringify(byDay));
  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const todays = ac.filter(a => a.createdAt >= today0.getTime());
  console.log('النهارده:', todays.length, '| من مندوب:', todays.filter(a => a.createdByRep).length, '| ليهم موقع:', todays.filter(a => a.profile && a.profile.location).length,
    '| أحياء:', JSON.stringify(todays.reduce((m, a) => { const n = (a.profile && a.profile.neighborhood) || '-'; m[n] = (m[n] || 0) + 1; return m; }, {})));
  const phones = new Set(todays.map(a => String(a.phone || '').slice(-10)));
  const o = (await db.collection('customerOrders').where('createdAt', '>=', today0.getTime()).get()).docs.map(d => d.data());
  const fromNew = o.filter(x => phones.has(String(x.phone || x.customerCode || '').replace(/\D/g, '').slice(-10)));
  console.log('طلبات النهارده:', o.length, '| منهم من حسابات اتعملت النهارده:', fromNew.length, '| حالاتهم:', JSON.stringify(fromNew.reduce((m, x) => { m[x.status] = (m[x.status] || 0) + 1; return m; }, {})), '| قيمتهم:', Math.round(fromNew.reduce((s, x) => s + (Number(x.total) || 0), 0)));
  const ns = await db.collection('storeData').doc('main').get(); const m = ns.data() || {};
  console.log('كود التفعيل مطلوب؟', JSON.stringify(m.requireActivationCode), '| appSettings keys:', Object.keys(m.appSettings || {}).join(','));
  process.exit(0);
})().catch(e => { console.log('diag failed', e.code, e.message); process.exit(0); });
