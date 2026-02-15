const fs = require("fs");
const path = require("path");
const cliProgress = require("cli-progress");
const { apiClient } = require("./auth");

const TIMEOUT = 20000; // 20 seconds per request

async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function downloadFile(url, folder, stats, retries = 3) {
    const fileName = url.split("/").pop();
    const filePath = path.join(folder, fileName);

    if (fs.existsSync(filePath)) {
        stats.completed++;
        return;
    }

    try {
        const writer = fs.createWriteStream(filePath);

        const response = await apiClient.get(url, {
            responseType: "stream",
            timeout: TIMEOUT
        });

        response.data.on("data", chunk => {
            stats.bytes += chunk.length;
        });

        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on("finish", () => {
                stats.completed++;
                resolve();
            });
            writer.on("error", reject);
        });

    } catch (error) {

        if (error.response?.status === 429) {
            stats.rateLimited = true;
        }

        if (retries > 0) {
            await delay(2000);
            return downloadFile(url, folder, stats, retries - 1);
        }

        stats.completed++;
    }
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

async function downloadBatch(urls, folder, concurrency = 5, donationInfo) {

    console.log("\n💛 Support this project (Bitcoin):");
    console.log(donationInfo.address);
    console.log("");

    donationInfo.showQR();
    console.log("\nStarting downloads...\n");

    const stats = {
        completed: 0,
        bytes: 0,
        rateLimited: false
    };

    const startTime = Date.now();

    const bar = new cliProgress.SingleBar({
        format:
            'Downloading [{bar}] {percentage}% | {value}/{total} files | {speed} MB/s | ETA: {eta}',
        barCompleteChar: '█',
        barIncompleteChar: '░',
        hideCursor: true
    });

    bar.start(urls.length, 0, {
        speed: "0",
        eta: "00:00"
    });

    let index = 0;

    async function worker() {
        while (true) {
            const currentIndex = index++;
            if (currentIndex >= urls.length) break;

            await downloadFile(urls[currentIndex], folder, stats);

            const elapsed = (Date.now() - startTime) / 1000;
            const speedMB = (stats.bytes / 1024 / 1024) / elapsed;

            const remaining = urls.length - stats.completed;
            const eta = remaining > 0
                ? formatTime((remaining / (stats.completed / elapsed)))
                : "00:00";

            bar.update(stats.completed, {
                speed: speedMB.toFixed(2),
                eta
            });

            if (stats.rateLimited) {
                concurrency = Math.max(1, concurrency - 1);
                stats.rateLimited = false;
                console.log("\n⚠ Rate limit detected. Reducing concurrency to:", concurrency);
            }
        }
    }

    const workers = Array.from({ length: concurrency }, worker);
    await Promise.all(workers);

    bar.stop();
}

module.exports = { downloadBatch };
