import 'dotenv/config';
import createServer from './createServer.js';

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';

createServer().httpServer.listen(port, host, () => {
  console.log(`Red Tetris listening on http://${host}:${port}/<room>/<player_name>`);
});
