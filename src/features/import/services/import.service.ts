import api from "@/services/api";
import type { ImportConfirmPayload, ImportResult } from "../types/import.types";

export async function confirmImport(
  payload: ImportConfirmPayload,
): Promise<ImportResult> {
  const response = await api.post("/imports/confirm", payload);
  return response.data;
}
