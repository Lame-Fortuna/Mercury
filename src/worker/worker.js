//import pkg from "bullmq";
import { Worker } from "bullmq";
import redis from "../redis/redis.js";
import { sendEmail } from "./sender.js";

const CONCURRENCY = 10;

export const emailWorker = new Worker(
  "email-campaigns",
  async job => {
    const { email, subject, body } = job.data;

    await sendEmail({ toEmail: email, subject, body });

    return true;
  },
  { connection: redis, concurrency: CONCURRENCY }
);
emailWorker.on("completed", job => {
  console.log(`Job ${job.id} has completed!`);
});
emailWorker.on("failed", (job, err) => {
  console.error(`Job ${job.id} has failed with ${err.message}`);
});