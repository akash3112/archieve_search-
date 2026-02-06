const crypto = require('crypto');

// Fixed Key and Nonce for the challenge (VULNERABILITY: Nonce Reuse)
const KEY = crypto.createHash('sha256').update('super_secure_admin_key_123').digest();
const NONCE = Buffer.alloc(12, 0x42); // Fixed IV

function encrypt(text) {
    const cipher = crypto.createCipheriv('chacha20-poly1305', KEY, NONCE, { authTagLength: 16 });
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    return {
        ciphertext: encrypted,
        tag: tag
    };
}

function decrypt(encryptedHex, tagHex) {
    try {
        const decipher = crypto.createDecipheriv('chacha20-poly1305', KEY, NONCE, { authTagLength: 16 });
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch (e) {
        return null; // Decryption failed (mac mismatch)
    }
}

module.exports = { encrypt, decrypt };
