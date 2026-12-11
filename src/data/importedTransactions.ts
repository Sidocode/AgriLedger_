export type ImportedTransaction = {
  farmer: string
  date: string
  type: string
  description: string
  quantity: number | null
  unit: string
  unitPrice: number | null
  total: number
}

export const transactionImportKey = 'agriledger.staff.imported-transactions'
export const transactionHeaders = [
  'Farmer Name', 'Transaction Date', 'Transaction Type', 'Product / Description',
  'Quantity', 'Unit', 'Unit Price', 'Total Amount (PHP)',
]

export function loadImportedTransactions(): ImportedTransaction[] {
  try {
    const records = JSON.parse(sessionStorage.getItem(transactionImportKey) ?? '[]')
    return Array.isArray(records) ? records : []
  } catch {
    return []
  }
}

export function transactionKey(record: ImportedTransaction) {
  return JSON.stringify([
    record.farmer.toLowerCase(), record.date, record.type,
    record.description.toLowerCase(), record.quantity, record.unit.toLowerCase(), record.unitPrice, record.total,
  ])
}

const transactionTypes = [
  'Farm Input', 'Cash Assistance', 'Opening Balance', 'Opening Balance / Adjustment',
]

export function parseTransaction(
  fields: string[], dateCell: unknown, importStatus: string,
): ImportedTransaction | string {
  const [farmer, dateText, rawType, description, quantityText, unit, priceText, totalText] = fields
  if (importStatus && importStatus.toLowerCase() !== 'ready') return 'Marked for verification'
  const date = dateCell instanceof Date && Number.isFinite(dateCell.valueOf())
    ? dateCell.toISOString().slice(0, 10) : dateText
  const parsedDate = new Date(date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.valueOf()) ||
    parsedDate.toISOString().slice(0, 10) !== date) return 'Missing or unconfirmed date'
  const type = transactionTypes.find(value => value.toLowerCase() === rawType.toLowerCase())
  if (!type) return 'Unknown transaction type'
  if (!farmer || !description || /\bunclear\b/i.test(description)) return 'Missing or unclear farmer or description'

  const quantity = quantityText ? Number(quantityText) : null
  const unitPrice = priceText ? Number(priceText) : null
  const total = Number(totalText)
  const validMoney = (value: number) => Number.isSafeInteger(Math.round(value * 100)) &&
    Math.round(value * 100) / 100 === value
  if (!totalText || !validMoney(total) || (total <= 0 && type !== 'Opening Balance / Adjustment') ||
    (unitPrice !== null && (!validMoney(unitPrice) || unitPrice < 0))) return 'Missing or invalid amount'
  if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0 || !unit)) return 'Invalid quantity or unit'
  if (quantity !== null && unitPrice !== null && Math.round(quantity * unitPrice * 100) !== Math.round(total * 100)) {
    return 'Quantity × unit price differs from total'
  }
  return { farmer, date, type, description, quantity, unit, unitPrice, total }
}
