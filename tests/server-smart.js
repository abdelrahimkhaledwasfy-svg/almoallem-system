// اختبار الإشعارات الذكية في السيرفر على قاعدة بيانات وهمية (مفيش أي اتصال حقيقي ومفيش إشعار حقيقي بيتبعت)
// تشغيل: (cd server/functions && npm i) && TZ=Africa/Cairo node tests/server-smart.js
process.env.TZ = 'Africa/Cairo'; process.env.ALMOALLEM_TEST = '1'; process.env.GCLOUD_PROJECT = 'almoallem-system';
const path = require('path');
const T = require(path.join(__dirname, '..', 'server', 'functions', 'index.js')).__test;
const FIX = new Date('2026-12-01T20:20:00+02:00').getTime();   // الساعة 8:20 بالليل
const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(FIX); } static now() { return FIX; } };
const H = 3600000, D = 86400000;
const store = {}, sent = [];
global.fetch = async (url, o) => { sent.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ id: 'x' }) }; };
function q(col, conds) {
  return {
    where: (f, op, v) => q(col, (conds || []).concat([[f, op, v]])), orderBy() { return this; }, limit() { return this; }, select() { return this; },
    get: async () => { const docs = Object.keys(store).filter(k => k.split('/').length === 2 && k.startsWith(col + '/')).map(k => ({ id: k.split('/')[1], data: () => store[k], ref: ref(k) }))
      .filter(d => (conds || []).every(([f, op, v]) => op === '>=' ? (d.data()[f] || 0) >= v : op === '==' ? d.data()[f] === v : true)); return { docs, size: docs.length }; },
    doc: (id) => ref(col + '/' + id)
  };
}
function ref(k) { return { id: k.split('/').pop(), get: async () => ({ exists: !!store[k], data: () => store[k] }), set: async (d, o) => { store[k] = o && o.merge ? Object.assign({}, store[k], d) : d; }, update: async (d) => { const x = Object.assign({}, store[k]); Object.keys(d).forEach(p => { if (p.includes('.')) { const [a, b] = p.split('.'); x[a] = Object.assign({}, x[a]); if (d[p] && d[p].constructor && /Delete/.test(d[p].constructor.name)) delete x[a][b]; else x[a][b] = d[p]; } else x[p] = d[p]; }); store[k] = x; }, collection: (c) => q(k + '/' + c) }; }
T.db.collection = (c) => q(c);
T.db.runTransaction = async (fn) => fn({ get: (r) => r.get(), set: (r, d, o) => r.set(d, o) });
let ok = true; const check = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) ok = false; };
(async () => {
  // بيانات
  store['storeData/main'] = { salesmen: [{ code: 'R1', name: 'احمد علي', status: 'نشط' }] };
  store['meta/salesZones'] = { zones: [{ name: 'خط 1', neighborhoods: ['السيل'], repCodes: ['R1'] }] };
  store['productRecords/P1'] = { code: 'P1', name: 'زيت', price: 90, imageUrl: 'https://x/p1.jpg' };
  store['productRecords/P2'] = { code: 'P2', name: 'سكر', price: 40 };
  store['inventoryRecords/P1'] = { qty: 10 }; store['inventoryRecords/P2'] = { qty: 5 };
  store['customerRecords/C1'] = { code: 'C1', name: 'محل أ', phone: '01011112222', salesmanCode: 'R1' };
  store['customerRecords/C2'] = { code: 'C2', name: 'محل ب', phone: '01033334444', salesmanCode: 'R1' };
  store['customerRecords/C3'] = { code: 'C3', name: 'محل ج', phone: '01055556666', salesmanCode: 'R1' };
  store['appCustomers/01011112222'] = { phone: '01011112222' }; store['appCustomers/01033334444'] = { phone: '01033334444' }; store['appCustomers/01055556666'] = { phone: '01055556666' };
  // (6) C1 فاتح الأبليكشن وسلته فيها حاجة
  store['customerCarts/01011112222'] = { cart: { P1: { unit: 'primary', qty: 5 } }, updatedAt: FIX - 5 * 60000 };
  // (7) عميل جديد في السيل
  store['appCustomers/01077778888'] = { phone: '01077778888', createdAt: FIX - 10 * 60000, profile: { shopName: 'ماركت جديد', neighborhood: 'السيل' } };
  // (2) C2 بيطلب كل 7 أيام الساعة 9 بالليل، وآخر طلب من 7 أيام
  // (3) P1 سعره كان 100 ونزل 90 — C3 بيشتريه
  store['meta/priceSnap'] = { p: { P1: 100, P2: 40 } };
  store['meta/custProfiles'] = { c: { '1033334444': { e: 7, h: 21, l: Math.floor((FIX - 7 * D) / 1000), top: ['P2'] }, '1055556666': { e: 0, h: 12, l: Math.floor((FIX - 3 * D) / 1000), top: ['P1'] } } };
  // (4) C2 طالب "نبهني" على P2 اللي رجع
  store['customerCarts/seen_01033334444'] = { phone: '01033334444', restock: { P2: FIX - D }, restockAt: FIX - D };
  const r = await T.smartNotifTick();
  console.log('النتيجة:', JSON.stringify(r));
  const to = t => sent.filter(s => s.targetPhone === t).map(s => s.title);
  check(to('rep_R1').some(t => /محل أ فاتح الأبليكشن/.test(t)), 'المندوب اتنبه إن عميله فاتح الأبليكشن وسلته فيها حاجة');
  check(to('rep_R1').some(t => /عميل جديد في منطقتك/.test(t)), 'المندوب اتنبه بعميل جديد في منطقته');
  check(to('01055556666').some(t => /نزل سعر زيت/.test(t)), 'العميل اللي بيشتري الزيت اتبعتله نزول السعر');
  const c2 = to('01033334444');
  // "رجع تاني" العميل هو اللي طلبه، فمش محسوب تسويق؛ والتسويقي (ميعاد/سعر/عرض) واحد بس في اليوم
  check(c2.filter(t => /ميعاد طلبيتك|نزل سعر/.test(t)).length === 1 && c2.some(t => /رجع تاني.*سكر/.test(t)), 'العميل التاني: تسويقي واحد بس + "رجع تاني" اللي طلبه: ' + c2.join(' | '));
  check(!(store['customerCarts/seen_01033334444'].restock || {}).P2 || c2.some(t => /ميعاد/.test(t)), 'طلب "نبهني" اتشال بعد ما اتبعت');
  const before = sent.length; await T.smartNotifTick();
  check(sent.length === before, 'تاني تشغيل مبيبعتش نفس الإشعارات تاني (' + (sent.length - before) + ')');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
