const fs = require('fs');
const path = require('path');

const DATA_FOLDER = './my_data_folder'; 
const allResults = [];
const uniqueUrls = new Set();

if (!fs.existsSync(DATA_FOLDER)) {
    console.log(`Error: ${DATA_FOLDER} folder not found!`);
    process.exit(1);
}

const files = fs.readdirSync(DATA_FOLDER).filter(file => file.endsWith('.txt'));
console.log(`Found ${files.length} text files to process...`);

files.forEach(file => {
    try {
        const filePath = path.join(DATA_FOLDER, file);
        const rawContent = fs.readFileSync(filePath, 'utf8');
        let extractedData = [];

        // Try parsing as JSON first
        try {
            let cleaned = rawContent.trim();
            if (cleaned.startsWith("'") && cleaned.endsWith("'")) { 
                cleaned = cleaned.substring(1, cleaned.length - 1); 
            }
            cleaned = cleaned.replace(/\\n/g, '\n');
            extractedData = JSON.parse(cleaned);
        } catch (e) {
            // If not JSON, use regex to extract name and url
            const nameRegex = /"name":\s*"([^"]+)"/g;
            const urlRegex = /"url":\s*"([^"]+)"/g;
            let nameMatch, urlMatch;
            while ((nameMatch = nameRegex.exec(rawContent)) !== null && (urlMatch = urlRegex.exec(rawContent)) !== null) {
                extractedData.push({ name: nameMatch[1], url: urlMatch[1] });
            }
        }

        extractedData.forEach(item => {
            if (item.url && !uniqueUrls.has(item.url)) {
                uniqueUrls.add(item.url);
                allResults.push(item);
            }
        });
        console.log(`- Processed ${file}: Found ${extractedData.length} items.`);
    } catch (err) { 
        console.error(`Error processing ${file}:`, err.message); 
    }
});

fs.writeFileSync('urls.json', JSON.stringify(allResults, null, 2));
console.log(`\n✅ Done! Combined ${allResults.length} unique items into urls.json`);
