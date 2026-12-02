// قراية بس: حركات مخزن كولا كنز (P003) بعد نسخة 2026-12-02 الاحتياطية
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
const db = admin.firestore();
(async () => {
  const meta = (await db.collection('backups').doc('2026-12-02').get()).data();
  console.log('BACKUP_AT', new Date(meta.createdAt).toISOString());
  const mv = (await db.collection('stockMovementRecords').where('productCode', '==', 'P003').get()).docs.map(d => d.data());
  mv.sort((a, b) => String(a.date || a.id).localeCompare(String(b.date || b.id)));
  mv.slice(-12).forEach(m => console.log('MV', m.date, m.type, 'qty', m.qty, 'bal', m.balanceAfter, '|', m.reference, '|', String(m.notes || '').slice(0, 60)));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
