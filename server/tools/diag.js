// تشخيص (قراية بس): Firestore بيرد ولا الحصة خلصت؟
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
admin.firestore().collection('meta').doc('serverStatus').get().then(s => { console.log('FS_READ_OK', JSON.stringify((s.data() || {}).lastErrors || null).slice(0, 300)); process.exit(0); })
  .catch(e => { console.log('FS_READ_FAIL', e.code, String(e.message).slice(0, 200)); process.exit(0); });
