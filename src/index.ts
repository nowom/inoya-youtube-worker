import "dotenv/config"
import express from "express"
import { processYoutubeJob } from "./jobs"

const app = express()
app.use(express.json())

app.post("/youtube/process", async (req, res) => {
  const auth = req.headers.authorization
  const expected = `Bearer ${process.env.WORKER_SECRET}`

  if (auth !== expected) {
    return res.status(401).json({ error: "Unauthorized" })
  }

  const { jobId, url, userId } = req.body

  if (!jobId || !url || !userId) {
    return res.status(400).json({ error: "Missing jobId, url or userId" })
  }

  res.json({ accepted: true })

  processYoutubeJob({ jobId, url, userId }).catch((e) => {
    console.error("Job failed", e)
  })
})

app.get("/health", (_, res) => {
  res.json({ ok: true })
})

const port = process.env.PORT || 8080
app.listen(port, () => {
  console.log(`YouTube worker running on ${port}`)
})
