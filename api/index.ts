import { createApp } from '../server/src/app.js';
import { createDatabase, resolveDefaultDbPath } from '../server/src/db/connection.js';

const db = createDatabase(resolveDefaultDbPath());
const { app } = createApp(db);

export default app;
