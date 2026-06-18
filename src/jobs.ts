import { supabase } from "./supabase"
import {
  getYoutubeMetadata,
  tryGetCaptions,
  downloadAudio
} from "./youtube"
import { transcribeWithAssemblyAI } from "./assembly"

type JobInput = {
  jobId: string
  url: string
  userId: string
}

export async function processYoutubeJob({ jobId, url, userId }: JobInput) {
  try {
    await updateJob(jobId, { status: "checking_captions" })

    const metadata = await getYoutubeMetadata(url)

    if (metadata.durationSeconds && metadata.durationSeconds > 1800) {
      await updateJob(jobId, {
        status: "failed",
        error: "Video is longer than 30 minutes"
      })
      return
    }

    const captions = await tryGetCaptions(url)

    let transcript: string
    let transcriptSource: string

    if (captions) {
      transcript = captions
      transcriptSource = "captions"
    } else {
      await updateJob(jobId, { status: "downloading_audio" })

      const audioPath = await downloadAudio(url)

      await updateJob(jobId, { status: "transcribing" })

      transcript = await transcribeWithAssemblyAI(audioPath)
      transcriptSource = "assemblyai"
    }

    await updateJob(jobId, {
      status: "done",
      video_title: metadata.title,
      video_duration_seconds: metadata.durationSeconds,
      transcript,
      transcript_source: transcriptSource
    })
  } catch (e) {
    await updateJob(jobId, {
      status: "failed",
      error: e instanceof Error ? e.message : String(e)
    })
  }
}

async function updateJob(jobId: string, values: Record<string, unknown>) {
  const { error } = await supabase
    .from("youtube_import_jobs")
    .update({
      ...values,
      updated_at: new Date().toISOString()
    })
    .eq("id", jobId)

  if (error) throw error
}
