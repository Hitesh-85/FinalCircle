import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();
const port = Number(process.env.PORT ?? 4000);
const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';

// Basic security headers and CORS for the Vite dev server
app.use(helmet());
app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  }),
);
app.use(express.json());

// Health check endpoint used by monitoring and local smoke tests
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'finalcircle-server',
    timestamp: new Date().toISOString(),
  });
});

app.listen(port, () => {
  console.log(`FinalCircle server listening on http://localhost:${port}`);
});
