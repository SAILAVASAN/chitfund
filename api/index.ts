import type { Request, Response } from 'express';

let cachedApp: ((req: Request, res: Response) => unknown) | null = null;

export default async function handler(req: Request, res: Response) {
  try {
    if (!cachedApp) {
      const [{ createApp }, { getDb }] = await Promise.all([
        import('../backend/dist/app.js'),
        import('../backend/dist/db/database.js'),
      ]);
      getDb();
      cachedApp = createApp();
    }
    return cachedApp(req, res);
  } catch (err) {
    console.error('[VercelAPIError]', err);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_INIT_ERROR',
        message: err instanceof Error ? err.message : 'Server initialization failed',
      },
    });
  }
}
