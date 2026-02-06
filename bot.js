const puppeteer = require('puppeteer');

const ADMIN_COOKIE = {
    name: 'auth_token',
    value: 'admin_secret_token',
    domain: 'localhost',
    path: '/',
    httpOnly: true,
    sameSite: 'Lax'
};

async function visit(url) {
    console.log(`Bot visiting: ${url}`);
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Set cookie
    await page.setCookie(ADMIN_COOKIE);

    try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 5000 });
        console.log("Visit complete.");
    } catch (e) {
        console.error("Visit error:", e.message);
    } finally {
        await browser.close();
    }
}

module.exports = { visit };
