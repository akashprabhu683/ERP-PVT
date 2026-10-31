require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRouter = require('./routes/api');
const { mongoService } = require('./services/mongoService');
const { erpService } = require('./services/erpService');
const { ccrService } = require('./services/ccrService');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mount Central Tri-Database API Router
app.use('/api', apiRouter);

// Catch-all route to serve the SPA
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server when executed directly
if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`=================================================================`);
    console.log(`🎓 JAYA ENGINEERING COLLEGE — OVERALL SUPER ADMIN PORTAL`);
    console.log(`🌐 Server running at: http://localhost:${PORT}`);
    console.log(`📡 Section 1: ERP Institutional Cockpit (Classes, Students, Depts)`);
    console.log(`📑 Section 2: MongoDB Question Paper Generator (32,641 Questions)`);
    console.log(`📋 Section 3: CCR Course Coverage Register (103 Slots, 41 Faculty, CCMS)`);
    console.log(`=================================================================`);

    // Eager initialization of services
    try {
      await erpService.ensureInitialized();
    } catch (e) {
      console.warn('[Server] ERP eager initialization warning:', e.message);
    }

    try {
      await mongoService.checkHealth();
    } catch (e) {
      console.warn('[Server] MongoDB eager health check warning:', e.message);
    }

    try {
      await ccrService.checkHealth();
    } catch (e) {
      console.warn('[Server] CCR eager health check warning:', e.message);
    }
  });
}

module.exports = app;
