import fs from "fs/promises"

export async function transcribeWithAssemblyAI(audioPath: string): Promise<string> {
  const apiKey = process.env.ASSEMBLYAI_API_KEY!

  const audioBuffer = await fs.readFile(audioPath)

  const uploadResponse = await fetch("https://api.assemblyai.com/v2/upload", {
    method: "POST",
    headers: {
      authorization: apiKey
    },
    body: audioBuffer
  })

  if (!uploadResponse.ok) {
    throw new Error("AssemblyAI upload failed")
  }

  const uploadJson = await uploadResponse.json()
  const audioUrl = uploadJson.upload_url

  const transcriptResponse = await fetch("https://api.assemblyai.com/v2/transcript", {
    method: "POST",
    headers: {
      authorization: apiKey,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      audio_url: audioUrl,
      language_detection: true
    })
  })

  if (!transcriptResponse.ok) {
    throw new Error("AssemblyAI transcript creation failed")
  }

  const transcriptJson = await transcriptResponse.json()
  const transcriptId = transcriptJson.id

  while (true) {
    await sleep(3000)

    const pollingResponse = await fetch(
      `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
      {
        headers: {
          authorization: apiKey
        }
      }
    )

    const pollingJson = await pollingResponse.json()

    if (pollingJson.status === "completed") {
      return pollingJson.text
    }

    if (pollingJson.status === "error") {
      throw new Error(pollingJson.error ?? "AssemblyAI transcription failed")
    }
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
