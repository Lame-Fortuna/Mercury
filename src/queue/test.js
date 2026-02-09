import { emailQueue } from "./EmailQueue.js"; 

const campaignId = "test-campaign";
const subject = "Test Email";

const emails = [
  ...Array(250).fill("whispers@filmatlas.online"),
  "thedrunkshinigami@gmail.com"
];

const jobs = emails.map((email, index) => ({
  name: "send-email",
  data: {
    campaignId,
    email,
    subject,
    body: `This is a test email sent from my domain. ${index}`,
  },
  opts: {
    jobId: `${campaignId}_${email}_${index}`, // unique job IDs
    delay: 0
  }
}));

emailQueue.addBulk(jobs)
  .then(() => console.log(`Added ${jobs.length} jobs to the queue.`))
  .catch(err => console.error("Error adding jobs:", err));
