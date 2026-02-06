const express = require('express');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');
const { encrypt, decrypt } = require('./crypto');
const bot = require('./bot');

const app = express();
const PORT = 3000;

app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }));

// Fallback manual route for CSS
app.get('/css/style.css', (req, res) => {
    res.type('css');
    res.sendFile(path.join(__dirname, 'views', 'style.css'));
});

// Robust static file serving
const cwd = __dirname;
console.log('Serving static files from script directory:', cwd);

app.use(express.static(path.join(cwd, 'public')));
app.use(express.static(path.join(cwd, 'views')));
// app.use('/css', express.static(path.join(cwd, 'public', 'css')));

// Middleware: Check if Admin
function isAdmin(req) {
    // Admin check: cookie 'auth_token' must match encrypted 'admin' value?
    // Or just simple check for CTF simplicity.
    // Let's make it so only Admin can SEARCH potentially?
    // Or anyone can search, but only Admin gets the 'real' secrets?
    // Prompt says: "Bot must Log in as admin, Visit URLs".
    // This implies we need to steal something from Admin or use Admin's session.
    // Let's say: The FLAG is visible in search results ONLY if you are Admin.
    return req.cookies.auth_token === 'admin_secret_token';
}

// 1. Search Endpoint (XS-Leak: Response Size)
app.get('/search', (req, res) => {
    const query = req.query.q;

    // Default small response
    const smallResponse = `
        <!DOCTYPE html>
        <html>
        <head><title>Search</title></head>
        <body>
            <h1>Search Results</h1>
            <p>No results found.</p>
            <a href="/">Back</a>
        </body>
        </html>
    `;

    if (!query) {
        return res.send(smallResponse);
    }

    // HARDENING 1: WAF - Block obvious flag probing
    if (query.toLowerCase() === 'npflag' || query.toLowerCase() === 'flag') {
        return res.send(smallResponse);
    }

    // HARDENING 2: Random Jitter (0 - 1000ms) - Increased difficulty
    // High variance makes simple timing checks unreliable.
    const jitter = Math.floor(Math.random() * 1000);

    setTimeout(() => {
        db.all("SELECT content_enc, tag FROM secrets", (err, rows) => {
            if (err) return res.status(500).send("DB Error");

            let found = false;
            let resultsHtml = "<ul>";

            for (const row of rows) {
                const secret = decrypt(row.content_enc, row.tag);
                if (secret && secret.includes(query)) {
                    found = true;
                    // FIX: Do NOT reflect the secret in the HTML.
                    // The attacker must rely on the side-channel (response size/time) to know if they hit.
                    // resultsHtml += `<li>${secret}</li>`; 
                }
            }
            resultsHtml += "</ul>";

            if (found) {
                // HARDENING 3: Variable Signal Size (Hard Mode)
                // The size is not constant anymore, it varies by +/- 5KB
                const baseSize = 30000;
                const randomPadding = Math.floor(Math.random() * 5000); // 0 to 5000 chars extra
                const junk = "<!-- junk -->".repeat(Math.floor((baseSize + randomPadding) / 13));

                const largeResponse = `
                    <!DOCTYPE html>
                    <html>
                    <head><title>Search Results</title></head>
                    <body>
                        <h1>Search Results</h1>
                        <p>Found matches!</p>
                        ${resultsHtml}
                        <div style="display:none">${junk}</div>
                    </body>
                    </html>
                `;
                res.send(largeResponse);
            } else {
                res.send(smallResponse);
            }
        });
    }, jitter);
});


// 3. Login (For Admin Bot)
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin') {
        res.cookie('auth_token', 'admin_secret_token', {
            httpOnly: true,
            sameSite: 'Lax' // Important for XS-Leaks
        });
        return res.redirect('/');
    }
    res.send('Invalid credentials');
});

// 4. Bot trigger (for testing)
app.get('/visit', async (req, res) => {
    const url = req.query.url;
    if (!url) return res.send('Provide ?url=');

    try {
        await bot.visit(url);
        res.send('Admin visited: ' + url);
    } catch (e) {
        res.status(500).send('Bot failed: ' + e.message);
    }
});

// Home
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
