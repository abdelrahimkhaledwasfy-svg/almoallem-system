// تشخيص (قراية بس): استخدام أبليكيشن العملاء
process.env.TZ = 'Africa/Cairo';
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const D = 86400000, now = Date.now();
(async () => {
  const ac = await db.collection('appCustomers').get();
  console.log('حسابات العملاء على الأبليكشن:', ac.size, '| اتعملت آخر 30 يوم:', ac.docs.filter(d => (d.data().createdAt || 0) > now - 30 * D).length);
  const carts = await db.collection('customerCarts').get();
  const seen = carts.docs.filter(d => d.id.indexOf('seen_') === 0).map(d => Number(d.data().lastSeenAt) || 0);
  console.log('فتحوا الأبليكشن: آخر يوم', seen.filter(t => t > now - D).length, '| آخر 7 أيام', seen.filter(t => t > now - 7 * D).length, '| آخر 30 يوم', seen.filter(t => t > now - 30 * D).length);
  const cartDocs = carts.docs.filter(d => d.id.indexOf('seen_') !== 0).map(d => d.data());
  const withItems = cartDocs.filter(c => (c.items || []).length);
  console.log('سلال فيها حاجة ومتطلبتش:', withItems.length, '| قيمتها التقريبية:', Math.round(withItems.reduce((s, c) => s + (c.items || []).reduce((a, it) => a + (Number(it.price) || 0) * (Number(it.qty) || 0), 0), 0)));
  const o = (await db.collection('customerOrders').where('createdAt', '>=', now - 30 * D).get()).docs.map(d => d.data());
  const app = o.filter(x => !x.repCode && x.source !== 'rep'), rep = o.filter(x => x.repCode || x.source === 'rep');
  const ok = x => !['rejected', 'cancelled', 'merged'].includes(x.status);
  const sum = a => Math.round(a.reduce((s, x) => s + (Number(x.total) || 0), 0));
  console.log('طلبات آخر 30 يوم — من العميل نفسه:', app.filter(ok).length, 'بقيمة', sum(app.filter(ok)), '| عملاء مختلفين', new Set(app.filter(ok).map(x => x.customerCode)).size);
  console.log('طلبات آخر 30 يوم — من المندوب:', rep.filter(ok).length, 'بقيمة', sum(rep.filter(ok)));
  console.log('مرفوض/ملغي:', o.filter(x => ['rejected', 'cancelled'].includes(x.status)).length, '| أسباب:', JSON.stringify(o.filter(x => x.rejectReason || x.cancelReason).slice(0, 12).map(x => x.rejectReason || x.cancelReason)));
  const byHour = {}; app.filter(ok).forEach(x => { const h = new Date(x.createdAt).getHours(); byHour[h] = (byHour[h] || 0) + 1; }); console.log('ساعات الطلب من العميل:', JSON.stringify(byHour));
  const repeat = {}; app.filter(ok).forEach(x => { repeat[x.customerCode] = (repeat[x.customerCode] || 0) + 1; }); const r = Object.values(repeat); console.log('عملاء طلبوا مرة واحدة:', r.filter(n => n === 1).length, '| 2-3:', r.filter(n => n >= 2 && n <= 3).length, '| 4+:', r.filter(n => n >= 4).length);
  const avg = app.filter(ok).length ? Math.round(sum(app.filter(ok)) / app.filter(ok).length) : 0; console.log('متوسط الطلب من الأبليكشن:', avg);
  const rt = await db.collection('appMeta').doc('ratings').get().catch(() => null); if (rt && rt.exists) console.log('تقييمات:', JSON.stringify(rt.data()).slice(0, 300));
  process.exit(0);
})().catch(e => { console.log('diag failed', e.code, e.message); process.exit(0); });
