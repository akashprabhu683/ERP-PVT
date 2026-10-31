const express = require('express');
const cors = require('cors');
const serverless = require('serverless-http');
const apiRouter = require('../../routes/api');

const app = express();

app.use(cors());
app.use(express.json());

// Strip Netlify's internal function path prefix if present
app.use((req, res, next) => {
  if (req.url.startsWith('/.netlify/functions/api')) {
    req.url = req.url.replace('/.netlify/functions/api', '') || '/';
  }
  next();
});

// Support both /api/... and /... seamlessly regardless of redirect rewrite
app.use('/api', apiRouter);
app.use('/', apiRouter);

module.exports.handler = serverless(app);
