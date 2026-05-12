"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
function loadSecretFileIfPresent() {
    const secretFilePath = (0, node_path_1.resolve)(process.cwd(), ".secret.local");
    if (!(0, node_fs_1.existsSync)(secretFilePath)) {
        return;
    }
    const content = (0, node_fs_1.readFileSync)(secretFilePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) {
            continue;
        }
        const separatorIndex = line.indexOf("=");
        if (separatorIndex <= 0) {
            continue;
        }
        const key = line.slice(0, separatorIndex).trim();
        const value = line.slice(separatorIndex + 1).trim();
        if (!process.env[key]) {
            process.env[key] = value;
        }
    }
}
async function main() {
    const args = new Set(process.argv.slice(2));
    const useEmulator = args.has("--emulator");
    const persist = args.has("--write");
    const sendNotifications = args.has("--notify");
    loadSecretFileIfPresent();
    if (!process.env.GCLOUD_PROJECT) {
        process.env.GCLOUD_PROJECT = "stockhelper-93cde";
    }
    if (!process.env.FIREBASE_CONFIG) {
        process.env.FIREBASE_CONFIG = JSON.stringify({
            projectId: process.env.GCLOUD_PROJECT,
        });
    }
    if (useEmulator && !process.env.FIRESTORE_EMULATOR_HOST) {
        process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
    }
    console.log("runPriceAlertSweepLocal starting", {
        persist,
        sendNotifications,
        firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST ?? null,
        usesSecretLocal: (0, node_fs_1.existsSync)((0, node_path_1.resolve)(process.cwd(), ".secret.local")),
    });
    const { runPriceAlertSweepJob } = await import("../features/alerts/jobs/runPriceAlertSweep.js");
    await runPriceAlertSweepJob({
        persist,
        sendNotifications,
    });
    const { db } = await import("../shared/firestore/admin.js");
    await db.terminate();
}
void main().catch((error) => {
    console.error("runPriceAlertSweepLocal failed", error);
    process.exitCode = 1;
});
