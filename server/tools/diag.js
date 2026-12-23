// تشخيص (قراية بس): الإشعارات — أوقات آخر تشغيل وعدد الأخطاء وأعداد الإشعارات التلقائية بالنوع. مفيش أسماء أو أرقام أو نصوص رسايل.
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const iso = t => t ? new Date(t + 2 * 3600000).toISOString().slice(5, 16).replace('T', ' ') : '-';
const scrub = s => String(s || '').replace(/\d{6,}/g, '#').replace(/[\u0600-\u06FF][\u0600-\u06FF\s]{2,}/g, '…').slice(0, 140);
(async () => {
  let st;
  try { st = (await db.collection('meta').doc('serverStatus').get()).data() || {}; console.log('FS OK'); } catch (e) { console.log('FS_FAIL', e.code); process.exit(0); }
  Object.keys(st).forEach(k => { const v = st[k] || {}; console.log('STATUS', k, 'at', iso(v.at), 'v', v.v || '', 'errs', (v.errs || []).length); (v.errs || []).slice(0, 5).forEach(e => console.log('   ERR', scrub(e))); });
  const ym = new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 7).replace('-', '');
  const d = (await db.collection('meta').doc('autoNotif_' + ym).get()).data() || {};
  const byType = {}, byDay = {};
  Object.keys(d).forEach(k => { const t = k.split('_')[0]; byType[t] = (byType[t] || 0) + 1; const at = typeof d[k] === 'number' ? d[k] : (d[k] && d[k].at); if (at) { const day = iso(at).slice(0, 5); byDay[day] = (byDay[day] || 0) + 1; } });
  console.log('AUTONOTIF_BY_TYPE', JSON.stringify(byType)); console.log('AUTONOTIF_BY_DAY', JSON.stringify(byDay));
  process.exit(0);
})().catch(e => { console.error('ERR', e.code || ''); process.exit(1); });
