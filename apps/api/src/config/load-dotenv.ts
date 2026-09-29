// Em desenvolvimento lê o .env da raiz do monorepo. Em produção as variáveis vêm do docker compose.
import { config } from 'dotenv';

if (process.env.NODE_ENV !== 'production') {
  config({ path: new URL('../../../../.env', import.meta.url), quiet: true });
}
