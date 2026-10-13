const db = require('./db/database');

const email = 'ravagnan.auru@gmail.com'; // <-- remplace par ton email

const result = db.prepare(
    "UPDATE utilisateurs SET role='admin' WHERE email=?"
).run(email);

if (result.changes > 0) {
    console.log(`✓ L'utilisateur ${email} est maintenant admin !`);
} else {
    console.log(`✗ Aucun utilisateur trouvé avec l'email : ${email}`);
}