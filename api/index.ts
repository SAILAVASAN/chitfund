import { createApp } from '../backend/dist/app.js';
import { getDb } from '../backend/dist/db/database.js';

getDb();
const app = createApp();

export default app;
