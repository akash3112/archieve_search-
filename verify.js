const http = require('http');

function get(path) {
    return new Promise((resolve, reject) => {
        http.get(`http://localhost:3000${path}`, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ size: data.length, body: data }));
        }).on('error', reject);
    });
}

(async () => {
    try {
        console.log("Verifying Endpoints...");

        // 1. Search Match (Alice)
        const match = await get('/search?q=Alice');
        console.log(`Search 'Alice' check: Length=${match.size} (Expected > 1MB)`);

        // 2. Search No Match (Zebra)
        const noMatch = await get('/search?q=Zebra12345');
        console.log(`Search 'Zebra' check: Length=${noMatch.size} (Expected < 1KB)`);

        if (match.size > 1000000 && noMatch.size < 2000) {
            console.log("PASS: XS-Leak Size Oracle verified.");
        } else {
            console.error("FAIL: XS-Leak sizes inconsistent.");
        }



    } catch (e) {
        console.error("Verification Error:", e.message);
    }
})();
