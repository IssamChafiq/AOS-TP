import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import yaml from 'yaml';
import { logger } from '../logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Sert la documentation Swagger UI sur /docs à partir de docs/openapi.yaml
 */
export async function setupDocs(app: Router): Promise<void> {
  try {
    const yamlPath = join(__dirname, '../../../docs/openapi.yaml');
    const swaggerDoc = yaml.parse(await readFile(yamlPath, 'utf-8'));
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
  } catch (err) {
    logger.warn({ err }, 'Impossible de charger openapi.yaml pour /docs');
  }
}
