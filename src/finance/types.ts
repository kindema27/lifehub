import type { Base } from '../db'

export interface Account extends Base {
  name: string
  kind: 'conto' | 'carta' | 'contanti'
  provider: 'manuale' | 'file' | 'banca'
  externalId?: string
  iban?: string // masked
  balance?: number | null
  balanceAt?: string | null
}

export interface Txn extends Base {
  accountId: string
  date: string // YYYY-MM-DD (booking)
  amount: number // negative = uscita
  description: string
  counterparty?: string
  categoryId: string | null
  categorizedBy?: 'regola' | 'memoria' | 'manuale' | null
  source: 'file' | 'banca' | 'manuale'
  hash: string // dedup key
  note?: string
}

export interface Category extends Base {
  name: string
  parentId: string | null
  type: 'spesa' | 'entrata' | 'trasferimento'
  color?: string
  order: number
}

export interface Rule extends Base {
  contains: string // case-insensitive substring of description/counterparty
  categoryId: string
}

/** id = categoryId (macro or sub) */
export interface Budget extends Base {
  categoryId: string
  monthly: number
}

export interface Deadline extends Base {
  title: string
  kind: 'auto' | 'casa' | 'documenti' | 'salute' | 'altro'
  due: string // YYYY-MM-DD
  repeatMonths: number | null
  remindDays: number
  amount?: number | null
  notes?: string
  done?: boolean
}
