import { db, SYNCED_TABLES, type Base } from '../db'
import type { Table } from 'dexie'

export interface BackupFile {
  app: 'lifehub'
  version: 1
  exportedAt: string
  tables: Record<string, unknown[]>
}

export async function exportAll(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  for (const name of SYNCED_TABLES) tables[name] = await db.table(name).toArray()
  return { app: 'lifehub', version: 1, exportedAt: new Date().toISOString(), tables }
}

export function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Merge a backup into the local DB: for each record the newest updatedAt wins. Returns rows written. */
export async function importBackup(file: BackupFile): Promise<number> {
  if (file?.app !== 'lifehub' || !file.tables) throw new Error('File non valido: non è un backup di Life Hub')
  let written = 0
  await db.transaction('rw', SYNCED_TABLES.map((n) => db.table(n)), async () => {
    for (const name of SYNCED_TABLES) {
      const rows = (file.tables[name] ?? []) as Base[]
      const table = db.table(name) as Table<Base, string>
      for (const row of rows) {
        if (!row?.id) continue
        const cur = await table.get(row.id)
        if (!cur || (row.updatedAt ?? 0) > (cur.updatedAt ?? 0)) {
          await table.put(row)
          written++
        }
      }
    }
  })
  return written
}
