import redis from '../../redis/redis.js';
import prisma from '../../prisma.ts';

export default async function rateLimit(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'];

    const { groups = [], userIds = [] } = req.body;

    // count individual emails
    let totalEmails = userIds.length;

    // count group members
    for (const slug of groups) {
      const group = await prisma.group.findUnique({
        where: { slug },
        select: {
          _count: {
            select: { members: true }
          }
        }
      });

      if (group) {
        totalEmails += group._count.members;
      }
    }

    // get available quota
    const quota = await redis.get('test:key'); // replace with actual key logic

    if (!quota || Number(quota) < totalEmails) {
      return res.status(403).json({
        error: 'API key quota exceeded by' + (totalEmails - (Number(quota) || 0)) + ' emails',
        required: totalEmails,
        quota: Number(quota) || 0
      });
    }

    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}
