import admin from 'firebase-admin';
import fs from 'fs';

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(fs.readFileSync('./serviceAccountKey.json')))
});

const snap = await admin.firestore().collection('products').get();
const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
fs.writeFileSync('products-backup.json', JSON.stringify(data, null, 2));
console.log(data.length + ' məhsul yazıldı');