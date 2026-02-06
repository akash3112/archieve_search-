const sqlite3 = require('sqlite3').verbose();
const { encrypt } = require('./crypto');

// In-memory database for fresh state on restart
const db = new sqlite3.Database(':memory:');

db.serialize(() => {
    db.run("CREATE TABLE secrets (id INTEGER PRIMARY KEY, content_enc TEXT, tag TEXT)");

    const secrets = [
        "Welcome to the admin panel.",
        "System maintenance scheduled for Sunday.",
        "Alice's password is 'wonderland'",
        "Bob's password is 'builder'",
        "The weather is nice today.",
        Buffer.from("bnBmbGFne3QxbTFuZ19uX24wbmNlX24wbnNlbnNlfQ==", 'base64').toString('utf-8'), // The Flag (Obfuscated)
        "Don't forget to backup the database.",
        "Meeting at 10 AM.",
        "Project X is confidential.",
        "Launch codes: 1234-5678"
    ];

    const stmt = db.prepare("INSERT INTO secrets (content_enc, tag) VALUES (?, ?)");
    secrets.forEach(secret => {
        const { ciphertext, tag } = encrypt(secret);
        stmt.run(ciphertext, tag);
    });
    stmt.finalize();
    console.log("Database seeded with encrypted secrets.");
});

module.exports = db;
