const express = require('express');

const router = express.Router();

const SAMPLE_ARTICLES = [
  { title: 'Technology Innovation Summit 2026', source: 'Tech Daily', url: 'https://www.techcrunch.com' },
  { title: 'Global Markets Rally on Strong Earnings', source: 'Business Weekly', url: 'https://www.bloomberg.com' },
  { title: 'Green Energy Breakthrough Announced', source: 'Clean Energy News', url: 'https://www.renewable-energy-hub.com' },
  { title: 'Space Exploration Milestones Reached', source: 'Space & Science', url: 'https://www.nasa.gov' },
  { title: 'Healthcare Tech Transforms Patient Care', source: 'Health Innovation', url: 'https://www.healthcareitnews.com' },
  { title: 'Cybersecurity Report Reveals New Threats', source: 'Cyber Security Today', url: 'https://www.darkreading.com' }
];

router.get('/trending', (req, res) => {
  const publishedAt = new Date().toISOString();
  res.json({ articles: SAMPLE_ARTICLES.map((article) => ({ ...article, publishedAt })) });
});

module.exports = router;
