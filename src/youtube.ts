import { execFile } from "child_process"
import { promisify } from "util"
import fs from "fs/promises"
import path from "path"

const execFileAsync = promisify(execFile)

export async function getYoutubeMetadata(url: string) {
  const { stdout } = await execFileAsync("yt-dlp", [
    "--dump-json",
    "--no-playlist",
    url
  ])

  const json = JSON.parse(stdout)

  return {
    title: json.title ?? null,
    durationSeconds: json.duration ?? null
  }
}

export async function tryGetCaptions(url: string): Promise<string | null> {
  const dir = `/tmp/youtube-${Date.now()}`
  await fs.mkdir(dir, { recursive: true })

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
    ])

    const files = await fs.readdir(dir)
    const vttFile = files.find((f) => f.endsWith(".vtt"))

    if (!vttFile) return null

    const content = await fs.readFile(path.join(dir, vttFile), "utf-8")
    return cleanVtt(content)
  } catch {
    return null
  }
}

export async function downloadAudio(url: string): Promise<string> {
  const dir = `/tmp/youtube-audio-${Date.now()}`
  await fs.mkdir(dir, { recursive: true })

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
  ])

  const files = await fs.readdir(dir)
  const audio = files.find((f) => f.endsWith(".mp3"))

  if (!audio) {
    throw new Error("Audio download failed")
  }

  return path.join(dir, audio)
}

function cleanVtt(vtt: string): string {
  return vtt
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim()
      return (
        trimmed &&
        !trimmed.startsWith("WEBVTT") &&
        !trimmed.includes("-->") &&
        !trimmed.startsWith("Kind:") &&
        !trimmed.startsWith("Language:")
      )
    })
    .map((line) => line.replace(/<[^>]*>/g, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
}
