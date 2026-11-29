import type { SQLiteDatabase } from "expo-sqlite";
import { randomUUID } from "expo-crypto";

// Compartido con la tarea de segundo plano, que abre la base por su cuenta.
export const NOMBRE_BASE_DATOS = "empleados.db";

export async function initializeDatabase(database: SQLiteDatabase) {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS trabajos (
      id TEXT PRIMARY KEY NOT NULL,
      tecnico_id TEXT NOT NULL,
      cliente TEXT NOT NULL,
      direccion TEXT NOT NULL DEFAULT '',
      descripcion TEXT NOT NULL DEFAULT '',
      hora_programada TEXT,
      llegada_at TEXT,
      hora_salida TEXT,
      observaciones TEXT NOT NULL DEFAULT '',
      motivo_cancelacion TEXT,
      estado TEXT NOT NULL DEFAULT 'ASIGNADO',
      sync TEXT NOT NULL DEFAULT 'SOLO_LOCAL',
      reporte TEXT NOT NULL DEFAULT 'SIN_AUDIO',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidencias (
      id TEXT PRIMARY KEY NOT NULL,
      trabajo_id TEXT NOT NULL REFERENCES trabajos(id) ON DELETE CASCADE,
      tipo TEXT NOT NULL,
      storage_path TEXT,
      contenido TEXT,
      captured_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      operation TEXT NOT NULL,
      payload TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      actor_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS trabajos_tecnico_idx ON trabajos(tecnico_id);
    CREATE INDEX IF NOT EXISTS trabajos_estado_idx ON trabajos(estado);
    CREATE INDEX IF NOT EXISTS evidencias_trabajo_idx ON evidencias(trabajo_id);
    CREATE INDEX IF NOT EXISTS sync_queue_created_idx ON sync_queue(created_at);
  `);

  const queueColumns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(sync_queue)");
  if (!queueColumns.some((column) => column.name === "event_id")) {
    try {
      await database.execAsync("ALTER TABLE sync_queue ADD COLUMN event_id TEXT");
    } catch (error) {
      const currentColumns = await database.getAllAsync<{ name: string }>("PRAGMA table_info(sync_queue)");
      if (!currentColumns.some((column) => column.name === "event_id")) throw error;
    }
  }
  const queuedWithoutEventId = await database.getAllAsync<{ id: number }>(
    "SELECT id FROM sync_queue WHERE event_id IS NULL OR event_id = ''",
  );
  if (queuedWithoutEventId.length > 0) {
    await database.withTransactionAsync(async () => {
      for (const operation of queuedWithoutEventId) {
        await database.runAsync(
          "UPDATE sync_queue SET event_id = ? WHERE id = ? AND (event_id IS NULL OR event_id = '')",
          randomUUID(),
          operation.id,
        );
      }
    });
  }
  await database.execAsync(
    "CREATE UNIQUE INDEX IF NOT EXISTS sync_queue_event_id_unique ON sync_queue(event_id)",
  );

  try {
    await database.execAsync("ALTER TABLE trabajos ADD COLUMN llegada_at TEXT");
  } catch {
    // La columna ya existe en bases inicializadas anteriormente.
  }
  try { await database.execAsync("ALTER TABLE trabajos ADD COLUMN hora_salida TEXT"); } catch { }
  try { await database.execAsync("ALTER TABLE trabajos ADD COLUMN observaciones TEXT NOT NULL DEFAULT ''"); } catch { }
  try { await database.execAsync("ALTER TABLE trabajos ADD COLUMN motivo_cancelacion TEXT"); } catch { }
  try { await database.execAsync("ALTER TABLE sync_queue ADD COLUMN actor_id TEXT"); } catch { }
}
