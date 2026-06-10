const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
    if (!fs.existsSync("urls.json")) {
        console.error("Error: urls.json not found!");
        return;
    }
    const urls = JSON.parse(fs.readFileSync("urls.json", "utf8"));

    console.log("Businesses Found:", urls.length);

    const browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
    });

    const results = [];
    const MAX_CONCURRENT_TABS = 15; // Turbo Mode: ১৫টি ট্যাব একসাথে
    const MAX_RETRIES = 2;
    let activeCount = 0;
    let finishedCount = 0;
    let currentIndex = 0;

    console.log(`🚀 TURBO MODE: Running with ${MAX_CONCURRENT_TABS} concurrent tabs...`);

    async function scrapeUrl(business, index, retryCount = 0) {
        const context = await browser.newContext({
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36'
        });
        const page = await context.newPage();
        const globalIndex = index + 1;

        // ছবি, ফন্ট এবং স্টাইল লোড বন্ধ করা (সর্বোচ্চ গতির জন্য)
        await page.route('**/*', (route) => {
            const type = route.request().resourceType();
            if (['image', 'font', 'stylesheet', 'media'].includes(type)) {
                route.abort();
            } else {
                route.continue();
            }
        });

        if (retryCount === 0) {
            console.log(`[${globalIndex}/${urls.length}] Opening: ${business.name}`);
        }

        try {
            // টাইমআউট কমিয়ে ৩০ সেকেন্ড করা হয়েছে গতির জন্য
            await page.goto(business.url, {
                waitUntil: "domcontentloaded",
                timeout: 30000 
            });

            // ডাটা লোড হওয়ার জন্য ২.৫ সেকেন্ড অপেক্ষা (স্মার্ট ওয়েটিং)
            await page.waitForTimeout(2500);

            const bodyText = await page.locator("body").innerText();
            const lines = bodyText.split("\n").map(x => x.trim()).filter(Boolean);
            const cleanName = business.name.replace(" · Visited link", "").trim();

            // ================== CATEGORY ==================
            let category = "N/A";
            const nameIndex = lines.findIndex(l => l.toLowerCase().includes(cleanName.toLowerCase()));
            if (nameIndex !== -1) {
                for (let j = 1; j <= 8; j++) {
                    const line = lines[nameIndex + j];
                    if (!line || line.toLowerCase().includes(cleanName.toLowerCase()) || (/\d\.\d/.test(line) && line.includes("(")) || /United Kingdom|United States|USA|Canada|Australia/i.test(line) || /^\+?\d/.test(line) || /Open|Closed|Opens|Closes/i.test(line) || /Directions|Save|Nearby|Share|Website|Call|Get app|Menu|Order|Reserve|Updates|Reviews|About|Photos|Send to|Add a photo|Claim this business/i.test(line)) continue;
                    if (line.length >= 3 && line.length <= 40) {
                        category = line;
                        break;
                    }
                }
            }

            // ================== PHONE ==================
            let phone = lines.find(x => /^(\+\d{1,3}\s?)?[\d\s\-\(\)]{9,}$/.test(x)) || "N/A";

            // ================== ADDRESS ==================
            let address = lines.find(x => 
                /\d/.test(x) && (
                    x.includes("United Kingdom") || x.includes("United States") || x.includes("USA") || 
                    /[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}/.test(x) || /\b[A-Z]{2}\s\d{5}\b/.test(x)
                )
            ) || lines.find(x => /\d/.test(x) && (x.includes(",") || x.length > 20)) || "N/A";

            // ================== PLUS CODE ==================
            let plusCode = lines.find(x => /^[A-Z0-9]{4,}\+[A-Z0-9]/i.test(x)) || "N/A";

            // ================== WEBSITE ==================
            let website = "N/A";
            const websiteLink = await page.locator('a[data-item-id="authority"]').first().getAttribute('href').catch(() => null);
            if (websiteLink && !websiteLink.includes("google.com")) {
                website = websiteLink;
            } else {
                const websiteMatch = bodyText.match(/(https?:\/\/(?!google\.com )[^\s"<>]+)|(www\.[^\s"<>]+)/i);
                if (websiteMatch) website = websiteMatch[0];
            }

            // ================== REGION ==================
            let region = "N/A";
            if (address !== "N/A") {
                const parts = address.split(",");
                region = parts.length >= 2 ? parts.slice(-2).join(",").trim() : address;
            }

            const result = { name: cleanName, category, phone, address, region, plusCode, website };
            
            // যদি গুরুত্বপূর্ণ ডাটা মিস হয়, তবে একবার রিট্রাই করবে
            if (address === "N/A" && phone === "N/A" && retryCount < 1) {
                throw new Error("Data incomplete");
            }

            console.log(result);
            results.push(result);
            finishedCount++;

        } catch (err) {
            await page.close();
            await context.close();
            
            if (retryCount < MAX_RETRIES) {
                return scrapeUrl(business, index, retryCount + 1);
            } else {
                console.log(`❌ FAILED: ${business.name}`);
                results.push({ name: business.name, category: "ERROR", phone: "N/A", address: "N/A", region: "N/A", plusCode: "N/A", website: "N/A" });
                finishedCount++;
            }
            return;
        } finally {
            if (page && !page.isClosed()) await page.close();
            if (context) await context.close();
        }
    }

    async function startScraping() {
        const pool = [];
        while (currentIndex < urls.length) {
            if (activeCount < MAX_CONCURRENT_TABS) {
                const business = urls[currentIndex];
                const index = currentIndex;
                currentIndex++;
                activeCount++;
                
                const promise = scrapeUrl(business, index).then(() => {
                    activeCount--;
                });
                pool.push(promise);
                // ট্যাব শুরুর মাঝে খুব সামান্য বিরতি
                await new Promise(resolve => setTimeout(resolve, 300)); 
            } else {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        await Promise.all(pool);
    }

    await startScraping();

    const uniqueResults = Array.from(new Map(results.map(x => [x.name.toLowerCase(), x])).values());
    const csvRows = ["Name,Category,Phone,Address,Region,PlusCode,Website"];
    for (const row of uniqueResults) {
        const escape = (text) => `"${(text || "").toString().replace(/"/g, '""')}"`;
        csvRows.push(`${escape(row.name)},${escape(row.category)},${escape(row.phone)},${escape(row.address)},${escape(row.region)},${escape(row.plusCode)},${escape(row.website)}`);
    }

    try {
        fs.writeFileSync("output.csv", csvRows.join("\n"));
        console.log("\n🎉 DONE! Saved: output.csv");
    } catch (e) {
        fs.writeFileSync(`output_${Date.now()}.csv`, csvRows.join("\n"));
    }

    await browser.close();
})();
