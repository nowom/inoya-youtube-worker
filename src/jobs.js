"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processYoutubeJob = processYoutubeJob;
const supabase_1 = require("./supabase");
const youtube_1 = require("./youtube");
const assembly_1 = require("./assembly");
async function processYoutubeJob({ jobId, url, userId }) {
    try {
        await updateJob(jobId, { status: "checking_captions" });
        const metadata = await (0, youtube_1.getYoutubeMetadata)(url);
        if (metadata.durationSeconds && metadata.durationSeconds > 1800) {
            await updateJob(jobId, {
                status: "failed",
                error: "Video is longer than 30 minutes"
            });
            return;
        }
        const captions = await (0, youtube_1.tryGetCaptions)(url);
        let transcript;
        let transcriptSource;
        if (captions) {
            transcript = captions;
            transcriptSource = "captions";
        }
        else {
            await updateJob(jobId, { status: "downloading_audio" });
            const audioPath = await (0, youtube_1.downloadAudio)(url);
            await updateJob(jobId, { status: "transcribing" });
            transcript = await (0, assembly_1.transcribeWithAssemblyAI)(audioPath);
            transcriptSource = "assemblyai";
        }
        await updateJob(jobId, {
            status: "done",
            video_title: metadata.title,
            video_duration_seconds: metadata.durationSeconds,
            transcript,
            transcript_source: transcriptSource
        });
    }
    catch (e) {
        await updateJob(jobId, {
            status: "failed",
            error: e instanceof Error ? e.message : String(e)
        });
    }
}
async function updateJob(jobId, values) {
    const { error } = await supabase_1.supabase
        .from("youtube_import_jobs")
        .update({
        ...values,
        updated_at: new Date().toISOString()
    })
        .eq("id", jobId);
    if (error)
        throw error;
}
//# sourceMappingURL=jobs.js.map