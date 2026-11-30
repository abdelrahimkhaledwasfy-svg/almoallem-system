// تشخيص (قراية بس): حالة السيرفر
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'almoallem-system' });
admin.firestore().collection('meta').doc('serverStatus').get().then(s => { const d = s.data() || {}; ['lastTick', 'lastSmartNotif', 'lastErrors', 'lastProfiles'].forEach(k => console.log('STATUS', k, JSON.stringify(d[k] || null), d[k] && d[k].at ? new Date(d[k].at).toISOString() : '')); process.exit(0); });
