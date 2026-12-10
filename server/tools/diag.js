// تشخيص (قراية بس): هل تأكيد الطلبات شغال؟ — عدد الطلبات بالساعة + سلات فيها حاجة ومفيش طلب + مخزون الأبليكشن (stockLevels) قصاد المخزن
// مفيش أسماء عملاء أو أرقام بتتطبع — أسماء أصناف وأعداد بس
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
const fmt = t => new Date(t + 2 * 3600000).toISOString().slice(5, 16).replace('T', ' ');
(async () => {
  const now = Date.now(), since = now - 4 * 86400000;
  const ords = (await db.collection('customerOrders').where('createdAt', '>=', since).get()).docs.map(d => d.data());
  const byDay = {};
  ords.forEach(o => { const k = fmt(o.createdAt).slice(0, 5) + (o.source === 'rep' ? ' rep' : ' cust'); byDay[k] = (byDay[k] || 0) + 1; });
  console.log('ORDERS_BY_DAY', JSON.stringify(byDay));
  const today = ords.filter(o => now - o.createdAt < 14 * 3600000).sort((a, b) => b.createdAt - a.createdAt);
  console.log('LAST_ORDERS', today.slice(0, 15).map(o => fmt(o.createdAt) + ' ' + (o.source || 'cust') + ' ' + o.status).join(' | '));
  const [prods, inv, sl, carts] = await Promise.all(['productRecords', 'inventoryRecords', 'stockLevels', 'customerCarts'].map(c => db.collection(c).get()));
  const P = {}; prods.docs.forEach(d => { P[d.id] = d.data(); });
  const I = {}; inv.docs.forEach(d => { I[d.id] = d.data(); });
  const S = {}; sl.docs.forEach(d => { S[d.id] = d.data(); });
  console.log('COUNTS products', prods.size, 'inventory', inv.size, 'stockLevels', sl.size);
  const slNewest = Math.max(...sl.docs.map(d => d.data().updatedAt || 0)); console.log('STOCKLEVELS_LAST_UPDATE', fmt(slNewest));
  let diff = 0; const ex = [];
  Object.keys(I).forEach(c => { const a = Number(I[c].qty) || 0, b = S[c] ? Number(S[c].qty) || 0 : null; if (b === null || Math.abs(a - b) > 0.01) { diff++; if (ex.length < 25 && P[c] && P[c].showInApp !== false) ex.push(`${c} ${P[c].name}: مخزن ${a} / أبليكشن ${b}`); } });
  console.log('STOCK_MISMATCH', diff); ex.forEach(x => console.log('  MM', x));
  // سلات اتحدثت في آخر 6 ساعات وفيها حاجة
  const recent = carts.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => !String(c.id).startsWith('seen_') && c.cart && Object.keys(c.cart).length && now - (c.updatedAt || 0) < 6 * 3600000);
  console.log('ACTIVE_CARTS_6H', recent.length);
  const short = {};
  recent.forEach(c => Object.keys(c.cart).forEach(code => { const e = c.cart[code], p = P[code]; if (!p) { short[code + ' (صنف مش موجود)'] = (short[code + ' (صنف مش موجود)'] || 0) + 1; return; }
    const f = e.unit === 'secondary' && p.secondaryUnit && p.secondaryUnit.factor ? 1 / Number(p.secondaryUnit.factor) : 1; const need = (Number(e.qty) || 0) * f; const have = S[code] ? Number(S[code].qty) || 0 : 0;
    if (have < need - 1e-9) { const k = `${code} ${p.name} (أبليكشن ${have}، مطلوب ${+need.toFixed(2)})`; short[k] = (short[k] || 0) + 1; } }));
  Object.keys(short).forEach(k => console.log('  CART_SHORT', short[k] + 'x', k));
  const st = (await db.collection('meta').doc('serverStatus').get()).data() || {};
  console.log('SERVER_ERRORS', JSON.stringify(st.lastErrors || null).slice(0, 300));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
