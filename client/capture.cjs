const puppeteer = require('puppeteer');

(async () => {
  try {
    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    
    page.on('console', msg => {
      console.log(`BROWSER CONSOLE: ${msg.type()} - ${msg.text()}`);
    });
    
    page.on('pageerror', error => {
      console.log(`BROWSER ERROR: ${error.message}`);
    });

    page.on('requestfailed', request => {
      console.log(`BROWSER REQUEST FAILED: ${request.url()} - ${request.failure()?.errorText}`);
    });

    console.log('Navigating to localhost:5173...');
    await page.goto('http://localhost:5173/parent/ledger', { waitUntil: 'networkidle2', timeout: 15000 });
    
    console.log('Waiting 2 seconds...');
    await new Promise(r => setTimeout(r, 2000));
    
    const bodyText = await page.evaluate(() => document.body.innerText);
    console.log(`BODY TEXT:\n${bodyText}`);
    
    const bodyHTML = await page.evaluate(() => document.body.innerHTML);
    console.log(`BODY HTML (first 500 chars):\n${bodyHTML.substring(0, 500)}`);
    
    await browser.close();
  } catch (err) {
    console.error('Puppeteer Script Error:', err);
  }
})();
