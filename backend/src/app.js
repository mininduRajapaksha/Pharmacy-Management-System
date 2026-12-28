import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { healthRouter } from './routes/health.routes.js';
import { employeesRouter } from './routes/employees.routes.js';
import { medicinesRouter } from './routes/medicines.routes.js';
import { settingsRouter } from './routes/settings.routes.js';
import { dashboardRouter } from './routes/dashboard.routes.js';
import { reportsRouter } from './routes/reports.routes.js';
import { exportsRouter } from './routes/exports.routes.js';
import { auditRouter } from './routes/audit.routes.js';

export const app = express();
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/employees', employeesRouter);
app.use('/api/medicines', medicinesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/reports/export', exportsRouter);
app.use('/api/audit-logs', auditRouter);

app.use((_request, response) => response.status(404).json({ error: 'Route not found' }));
app.use((error, _request, response, _next) => {
  if (error.code === 'P2002') return response.status(409).json({ error: 'A record with this value already exists' });
  const status = Number(error.status) || 500;
  if (status >= 500) console.error(error);
  return response.status(status).json({ error: error.message || 'Internal server error' });
});
