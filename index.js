const path = require("path");
const fs = require("fs");
const readline = require("readline-sync");
const qrcode = require("qrcode-terminal");
const { getUserGifs } = require("./services/api");
const { downloadBatch } = require("./services/downloader");

const BTC_ADDRESS = "bc1q3vnmexqhnv7m6wl3hzl8gtmvggec0ap4cte45j2jpxujmwkjxd9spwaaht";

function showQR() {
    qrcode.generate(BTC_ADDRESS, { small: true });
}

function extractUsername(url) {
    const parts = url.split("/users/");
    return parts[1]?.replace("/", "");
}

async function main() {

    console.log("🚀 RedGifs Modern Downloader v1.0.0\n");

    const profileUrl = readline.question("Enter the RedGifs profile URL: ");
    const username = extractUsername(profileUrl);

    if (!username) {
        console.log("❌ Invalid profile URL.");
        return;
    }

    const option = readline.question("Download (1) everything or (2) 500 videos? ");
    const maxLimit = option === "2" ? 500 : Infinity;

    const downloadFolder = path.join(__dirname, "downloads", username);
    fs.mkdirSync(downloadFolder, { recursive: true });

    let page = 1;
    let collected = [];

    while (true) {

        console.log(`🔎 Fetching page ${page}...`);
        const gifs = await getUserGifs(username, page);

        if (!gifs.length) break;

        for (const gif of gifs) {
            const videoUrl = gif.urls.hd || gif.urls.sd;
            collected.push(videoUrl);

            if (collected.length >= maxLimit) break;
        }

        if (collected.length >= maxLimit) break;

        page++;
    }

    console.log(`📦 Total videos found: ${collected.length}`);

    await downloadBatch(collected, downloadFolder, 5, {
        address: BTC_ADDRESS,
        showQR
    });

    console.log("\n🎉 Download completed successfully!");
}

main().catch(console.error);
