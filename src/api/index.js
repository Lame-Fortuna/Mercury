import express from 'express';
//import multer from 'multer';
//import path from 'path';

import dotenv from 'dotenv';
dotenv.config();

import apiKeyAuth from './middlewares/auth.js'
import rateLimit from './middlewares/rateLimit.js';
import { addCampaign } from "../queue/EmailQueue.js";
import prisma from '../prisma.ts'


const app = express();
app.use(express.json());

app.get('/', (_, res) => {
  res.send('Hello World!')
})

/* GROUP ROUTES */

// Get all groups
app.get('/groups', apiKeyAuth , async (req, res) => {
  try {
    const groups = await prisma.group.findMany()
    res.json(groups)
  } catch (err) {
    console.error("DATABASE_ERROR:", err); // This will print the actual error to your terminal
    res.status(500).json({ error: err.message });
  }
})

// Get group 
app.get('/groups/:slug', apiKeyAuth , async (req, res) => {
  const { slug } = req.params

  try {
    const group = await prisma.group.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: { members: true },
        },
      },
    })

    if (!group) return res.status(404).send('Group not found')
    res.json(group)
  } catch (err) {
    console.error("DATABASE_ERROR:", err); // This will print the actual error to your terminal
    res.status(500).json({ error: err.message });
  }
})

// Create
app.post('/groups', apiKeyAuth , async (req, res) => {
  const { name, slug, description } = req.body

  try {
    await prisma.group.create({
      data: {
        name,
        slug,
        description,
      },
    })
    res.send('Group created')
  } catch (err) {
    console.error("DATABASE_ERROR:", err); // This will print the actual error to your terminal
    res.status(500).json({ error: err.message });
  }
})

// Delete 
app.delete('/groups/:slug', apiKeyAuth , async (req, res) => {
  const { slug } = req.params

  try {
    await prisma.group.delete({
      where: { slug },
    })
    res.send('Group deleted')
  } catch (err) {
    console.error("DATABASE_ERROR:", err); // This will print the actual error to your terminal
    res.status(500).json({ error: err.message });
  }
})

/* MEMBERSHIP ROUTES */

// Subscribe member to group
// Updated Subscribe Route
app.post('/groups/:slug/subscribe', async (req, res) => {
  const { slug } = req.params;
  const { email, name } = req.body;

  try {
    const group = await prisma.group.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!group) return res.status(404).send('Group not found');

    await prisma.groupMember.create({
      data: {
        // Fix: Use the connect object instead of just passing groupId
        group: {
          connect: { id: group.id }
        },
        member: {
          connectOrCreate: {
            where: { email },
            create: { email, name },
          },
        },
      },
    });

    res.send('Subscribed to group');
  } catch (err) {
    console.error("DATABASE_ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

// Unsubscribe member from group
app.delete('/groups/:slug/unsubscribe', async (req, res) => {
  const { slug } = req.params
  const { email } = req.body

  try {
    const group = await prisma.group.findUnique({
      where: { slug },
      select: { id: true },
    })

    if (!group) return res.status(404).send('Group not found')

    await prisma.groupMember.deleteMany({
      where: {
        groupId: group.id,
        member: { email },
      },
    })

    res.send('Unsubscribed from group')
  }  catch(err) {
    console.error("DATABASE_ERROR:", err);
    res.status(500).json({ error: err.message });
  }
})

// Email Activities
app.post("/campaigns", apiKeyAuth, rateLimit , async (req, res) => {
  try {
    const { groups = [], userEmails = [], subject, body, sendAt } = req.body;

    if ((!groups.length && !userEmails.length) || !subject || !body) {
      return res.status(400).json({ error: "Invalid campaign payload" });
    }

    const delay = sendAt ? new Date(sendAt).getTime() - Date.now() : 0;

    if (delay < 0) {
      return res.status(400).json({ error: "sendAt must be in the future" });
    }

    const job = await addCampaign(
      {
        campaignId: `campaign_${Date.now()}`,
        groups,
        userEmails,
        subject,
        body,
      },
      delay ? { delay } : undefined
    );

    res.json({ success: true, campaignId: job.id, });
  } catch (err) {
    console.error("CAMPAIGN_QUEUE_ERROR:", err);
    res.status(500).json({ error: "Failed to queue campaign" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});