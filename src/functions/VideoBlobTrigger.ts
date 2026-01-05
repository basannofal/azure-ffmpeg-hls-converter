import { app, InvocationContext } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";
import { exec, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

/**
 * Prepare FFmpeg in /tmp (Azure Linux safe)
 */
function prepareFFmpeg(context: InvocationContext): string {
    const SOURCE = "/home/site/wwwroot/bin/ffmpeg";
    const TARGET = "/tmp/ffmpeg";

    if (!fs.existsSync(TARGET)) {
        context.log("📦 Copying FFmpeg to /tmp");
        execSync(`cp ${SOURCE} ${TARGET}`);
        execSync(`chmod +x ${TARGET}`);
    }

    return TARGET;
}

/**
 * Azure Blob Trigger Function
 */
export async function videoBlobTrigger(
    blob: Buffer,
    context: InvocationContext
): Promise<void> {

    const fileName = context.triggerMetadata.name as string;
    const baseName = path.parse(fileName).name;

    // Azure Linux-safe paths
    const TMP_ROOT = "/tmp/hls";
    const inputPath = `${TMP_ROOT}/${fileName}`;
    const outputDir = `${TMP_ROOT}/output`;

    context.log("▶️ Blob received:", fileName);
    context.log("▶️ Input path:", inputPath);
    context.log("▶️ Output dir:", outputDir);

    try {
        /* --------------------------------------------------
         * 1️⃣ Prepare directories
         * -------------------------------------------------- */
        fs.mkdirSync(TMP_ROOT, { recursive: true });
        fs.mkdirSync(outputDir, { recursive: true });

        fs.writeFileSync(inputPath, blob);
        context.log("✅ Input file written to /tmp");

        /* --------------------------------------------------
         * 2️⃣ Prepare FFmpeg (CRITICAL FIX)
         * -------------------------------------------------- */
        const FFMPEG_PATH = prepareFFmpeg(context);
        context.log("🎯 FFmpeg path:", FFMPEG_PATH);

        /* --------------------------------------------------
         * 3️⃣ FFmpeg command
         * -------------------------------------------------- */
        const ffmpegCmd =
            `${FFMPEG_PATH} -y -i "${inputPath}" ` +
            `-map 0:v:0 -map 0:a? ` +
            `-c:v libx264 -preset veryfast ` +
            `-c:a aac ` +
            `-hls_time 6 ` +
            `-hls_list_size 0 ` +
            `-hls_segment_filename "${outputDir}/segment_%03d.ts" ` +
            `"${outputDir}/index.m3u8"`;

        context.log("🎬 FFmpeg command:", ffmpegCmd);

        /* --------------------------------------------------
         * 4️⃣ Execute FFmpeg
         * -------------------------------------------------- */
        await new Promise<void>((resolve, reject) => {
            exec(ffmpegCmd, (error, stdout, stderr) => {

                if (stdout) context.log("📤 FFmpeg stdout:", stdout);
                if (stderr) context.log("📥 FFmpeg stderr:", stderr);

                if (error) {
                    context.error("❌ FFmpeg execution failed");
                    return reject(error);
                }

                context.log("✅ FFmpeg execution finished");
                resolve();
            });
        });

        /* --------------------------------------------------
         * 5️⃣ Validate output
         * -------------------------------------------------- */
        const files = fs.readdirSync(outputDir);

        if (!files.length) {
            throw new Error("❌ FFmpeg produced no output files");
        }

        context.log("📁 Generated HLS files:", files);

        /* --------------------------------------------------
         * 6️⃣ Upload to Azure Blob Storage
         * -------------------------------------------------- */
        const blobServiceClient = BlobServiceClient.fromConnectionString(
            process.env.AzureWebJobsStorage!
        );

        const containerClient =
            blobServiceClient.getContainerClient("video-output");

        for (const file of files) {
            const localFilePath = `${outputDir}/${file}`;
            const remotePath = `${baseName}/${file}`;

            context.log(`⬆️ Uploading ${remotePath}`);
            await containerClient
                .getBlockBlobClient(remotePath)
                .uploadFile(localFilePath);
        }

        context.log("🎉 HLS upload completed successfully");

    } catch (err: any) {
        context.error("🔥 Video processing FAILED");
        context.error(err?.stack || err?.message || err);
        throw err;

    } finally {
        /* --------------------------------------------------
         * 7️⃣ Cleanup
         * -------------------------------------------------- */
        try {
            fs.rmSync(TMP_ROOT, { recursive: true, force: true });
            context.log("🧹 Cleaned up /tmp directory");
        } catch (cleanupErr) {
            context.warn("⚠️ Cleanup failed:", cleanupErr);
        }
    }
}

/**
 * 🔔 Function registration
 */
app.storageBlob("videoBlobTrigger", {
    path: "video-input/{name}",
    connection: "AzureWebJobsStorage",
    handler: videoBlobTrigger,
});
