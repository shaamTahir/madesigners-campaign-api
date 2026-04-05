const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const campaignRoutes = require('./routes/campaigns');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Rate Limiter: Max 100 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});

app.use(limiter);

// Routes
app.use('/auth', authRoutes);
app.use('/campaigns', campaignRoutes);

// Generic error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Campaign API Server running on port ${PORT}`);
});
