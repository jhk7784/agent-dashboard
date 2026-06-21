import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { join } from 'path';

const dbPath = join(process.cwd(), 'data', 'usage.db');

let db: Database<sqlite3.Database, sqlite3.Statement> | null = null;

export async function getDb(): Promise<Database<sqlite3.Database, sqlite3.Statement>> {
  if (!db) {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });
    await initSchema();
  }
  return db;
}

async function initSchema() {
  if (!db) return;
  
  // Usage records - per request
  await db.exec(`
    CREATE TABLE IF NOT EXISTS usage_records (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0,
      cached_tokens INTEGER DEFAULT 0,
      reasoning_tokens INTEGER DEFAULT 0,
      cost_usd REAL NOT NULL DEFAULT 0,
      request_id TEXT,
      status TEXT NOT NULL DEFAULT 'success',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Daily aggregations
  await db.exec(`
    CREATE TABLE IF NOT EXISTS daily_aggregations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      total_requests INTEGER NOT NULL DEFAULT 0,
      total_prompt_tokens INTEGER NOT NULL DEFAULT 0,
      total_completion_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0,
      total_cost_usd REAL NOT NULL DEFAULT 0,
      UNIQUE(date, provider, model)
    );
  `);

  // Provider configs
  await db.exec(`
    CREATE TABLE IF NOT EXISTS provider_configs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      api_key TEXT,
      base_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Insert default providers
  const providers = [
    { id: 'openrouter', name: 'OpenRouter', base_url: 'https://openrouter.ai/api/v1' },
    { id: 'deepseek', name: 'DeepSeek', base_url: 'https://api.deepseek.com' },
    { id: 'minimax', name: 'MiniMax', base_url: 'https://api.minimax.chat' },
    { id: 'kimi', name: 'Kimi (Moonshot)', base_url: 'https://api.moonshot.ai/v1' },
    { id: 'glm', name: 'GLM (Z.ai)', base_url: 'https://api.z.ai/api/openai/v1' },
  ];

  for (const p of providers) {
    await db.run(
      `INSERT OR IGNORE INTO provider_configs (id, name, base_url, is_active) VALUES (?, ?, ?, 1)`,
      [p.id, p.name, p.base_url]
    );
  }
}
