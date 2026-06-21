"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const jobs_1 = require("./jobs");
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.post("/youtube/process", async (req, res) => {
    const auth = req.headers.authorization;
    const expected = `Bearer ${process.env.WORKER_SECRET}`;
    if (auth !== expected) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    const { jobId, url, userId } = req.body;
    if (!jobId || !url || !userId) {
        return res.status(400).json({ error: "Missing jobId, url or userId" });
    }
    res.json({ accepted: true });
    (0, jobs_1.processYoutubeJob)({ jobId, url, userId }).catch((e) => {
        console.error("Job failed", e);
    });
});
app.get("/health", (_, res) => {
    res.json({ ok: true });
});
const port = process.env.PORT || 8080;
app.listen(port, () => {
    console.log(`YouTube worker running on ${port}`);
});
//# sourceMappingURL=index.js.map