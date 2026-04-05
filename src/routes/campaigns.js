const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Global protection over all campaign endpoints
router.use(authenticateToken);

const campaignSchema = z.object({
  name: z.string().min(1, "Name is required"),
  client: z.string().min(1, "Client is required"),
  objective: z.enum(['awareness', 'consideration', 'conversion']),
  audience: z.string().min(1, "Audience is required"),
  budget: z.number().positive("Budget must be positive")
});

const updateCampaignSchema = campaignSchema.partial();

// GET /campaigns
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, sort = 'createdAt', order = 'desc', status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const whereParams = { deletedAt: null };
    if (status) {
      whereParams.status = status;
    }

    const campaigns = await prisma.campaign.findMany({
      where: whereParams,
      skip,
      take: parseInt(limit),
      orderBy: { [sort]: order }
    });

    const total = await prisma.campaign.count({ where: whereParams });

    res.json({
      data: campaigns,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

// POST /campaigns
router.post('/', async (req, res) => {
  try {
    const data = campaignSchema.parse(req.body);
    const campaign = await prisma.campaign.create({ data });
    res.status(201).json(campaign);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to create campaign' });
  }
});

// GET /campaigns/:id
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const campaign = await prisma.campaign.findFirst({
      where: { id, deletedAt: null }
    });

    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch campaign' });
  }
});

// PUT /campaigns/:id
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const data = updateCampaignSchema.parse(req.body);

    const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return res.status(404).json({ error: 'Campaign not found' });

    const campaign = await prisma.campaign.update({
      where: { id },
      data
    });
    res.json(campaign);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to update campaign' });
  }
});

// DELETE /campaigns/:id (Soft-Delete)
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return res.status(404).json({ error: 'Campaign not found' });

    await prisma.campaign.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
    
    res.json({ message: 'Campaign soft-deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle deletion' });
  }
});

module.exports = router;
