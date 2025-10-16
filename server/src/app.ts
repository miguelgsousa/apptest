import 'express-async-errors';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';
import errorHandler, { notFoundHandler } from './middleware/error-handler';
import rateLimiter from './middleware/rate-limiter';
import authRoutes from './routes/auth.routes';
import accountRoutes from './routes/account.routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', rateLimiter);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
