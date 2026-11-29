import assert from "node:assert/strict";
import test from "node:test";

import { syncOperationSchema } from "../src/validation.ts";

const trabajoId = "9d00de52-4b28-4e5d-a876-41f96ef137d1";

test("la sincronización acepta una evidencia de audio con ruta de almacenamiento", () => {
  const parsed = syncOperationSchema.safeParse({
    id: 1,
    event_id: "9d00de52-4b28-4e5d-a876-41f96ef137d2",
    entity: "evidencias",
    entity_id: "AUDIO-123",
    operation: "INSERT",
    payload: { trabajo_id: trabajoId, tipo: "AUDIO", storage_path: "tecnico/audio.m4a" },
  });

  assert.equal(parsed.success, true);
});

test("la sincronización sigue rechazando tipos de evidencia no admitidos", () => {
  const parsed = syncOperationSchema.safeParse({
    id: 1,
    event_id: "9d00de52-4b28-4e5d-a876-41f96ef137d2",
    entity: "evidencias",
    entity_id: "VIDEO-123",
    operation: "INSERT",
    payload: { trabajo_id: trabajoId, tipo: "VIDEO", storage_path: "tecnico/video.mp4" },
  });

  assert.equal(parsed.success, false);
});

test("la sincronización rechaza event_id malformados", () => {
  const parsed = syncOperationSchema.safeParse({
    id: 1,
    event_id: "no-es-un-uuid",
    entity: "trabajos",
    entity_id: trabajoId,
    operation: "UPDATE",
    payload: { estado: "EN_CAMINO" },
  });

  assert.equal(parsed.success, false);
});

test("la sincronización conserva compatibilidad con clientes anteriores sin event_id", () => {
  const parsed = syncOperationSchema.safeParse({
    id: 1,
    entity: "trabajos",
    entity_id: trabajoId,
    operation: "UPDATE",
    payload: { estado: "EN_CAMINO" },
  });

  assert.equal(parsed.success, true);
});
