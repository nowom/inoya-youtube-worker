"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getYoutubeMetadata = getYoutubeMetadata;
exports.tryGetCaptions = tryGetCaptions;
exports.downloadAudio = downloadAudio;
const child_process_1 = require("child_process");
const util_1 = require("util");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
async function getYoutubeMetadata(url) {
    const { stdout } = await execFileAsync("yt-dlp", [
        "--dump-json",
        "--no-playlist",
        url
    ]);
    const json = JSON.parse(stdout);
    return {
        title: json.title ?? null,
        durationSeconds: json.duration ?? null
    };
}
async function tryGetCaptions(url) {
    const dir = `/tmp/youtube-${Date.now()}`;
    await promises_1.default.mkdir(dir, { recursive: true });
    try {
        await execFileAsync("yt-dlp", [
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            "pl,en.*",
            "--sub-format",
            "vtt",
            "-o",
            `${dir}/video.%(ext)s`,
            "--no-playlist",
            url
        ]);
        const files = await promises_1.default.readdir(dir);
        const vttFile = files.find((f) => f.endsWith(".vtt"));
        if (!vttFile)
            return null;
        const content = await promises_1.default.readFile(path_1.default.join(dir, vttFile), "utf-8");
        return cleanVtt(content);
    }
    catch {
        return null;
    }
}
async function downloadAudio(url) {
    const dir = `/tmp/youtube-audio-${Date.now()}`;
    await promises_1.default.mkdir(dir, { recursive: true });
    await execFileAsync("yt-dlp", [
        "-x",
        "--audio-format",
        "mp3",
        "--audio-quality",
        "5",
        "-o",
        `${dir}/audio.%(ext)s`,
        "--no-playlist",
        url
    ]);
    const files = await promises_1.default.readdir(dir);
    const audio = files.find((f) => f.endsWith(".mp3"));
    if (!audio) {
        throw new Error("Audio download failed");
    }
    return path_1.default.join(dir, audio);
}
function cleanVtt(vtt) {
    return vtt
        .split("\n")
        .filter((line) => {
        const trimmed = line.trim();
        return (trimmed &&
            !trimmed.startsWith("WEBVTT") &&
            !trimmed.includes("-->") &&
            !trimmed.startsWith("Kind:") &&
            !trimmed.startsWith("Language:"));
    })
        .map((line) => line.replace(/<[^>]*>/g, ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
}
//# sourceMappingURL=youtube.js.map