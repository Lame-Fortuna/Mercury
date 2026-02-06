import pkg from "bullmq";
import redis from "../redis/redis.js";

import prisma from "../prisma.ts";

const { Queue } = pkg;

export const emailQueue = new Queue("email-campaigns", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Expand Groups members, remove duplicates, add email jobs to queue
export async function addCampaign(campaignData, options = {}) {
  const { campaignId, groups = [], userEmails = [], subject, body } = campaignData;
  // Ensure delay is a number, not an object
  const delayMs = options.delay || 0;

  let groupEmails = [];
  if (groups.length > 0) {
    const groupMembers = await prisma.groupMember.findMany({
      where: {
        group: {
          slug: {
            in: groups, // FIX: Use the dynamic 'groups' array here
          },
        },
      },
      select: {
        member: { select: { email: true } },
      },
    });

    groupEmails = groupMembers.map(gm => gm.member.email);
  }

  const uniqueEmails = new Set([...groupEmails, ...userEmails]);
  if (uniqueEmails.size === 0) return { added: 0 };

  const jobs = [...uniqueEmails].map(email => ({
    name: "send-email",
    data: {
      campaignId,
      email,
      subject,
      body,
    },
    opts: { 
      // FIX: Use underscore instead of colon
      jobId: `${campaignId}_${email}`, 
      delay: delayMs 
    },
  }));

  try {
    await emailQueue.addBulk(jobs);
    return { added: jobs.length };
  } catch (err) {
    console.error("CAMPAIGN_QUEUE_ERROR:", err);
    throw err; // Re-throw so the API route catches it
  }
}

