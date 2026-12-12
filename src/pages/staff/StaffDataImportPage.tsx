import { loadImportedTransactions, transactionKey } from '../../data/importedTransactions'
import { useState } from 'react'
import OwnerSidebar from '../../components/layout/OwnerSidebar'
import { SalesDialog, Summary } from '../../components/ui/SalesDialog'
import StatusFilter from '../../components/ui/StatusFilter'
import addIcon from '../../assets/icons/add.svg'
import { importFields, importTypes, loadImportHistory, readImportFile, saveImport, validateImport, type ImportType } from '../../data/staffImport'
import '../../styles/OwnerTransactions.css'
import '../../styles/StaffDataImport.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })
const rows = (count: number) => `${count} ${count === 1 ? 'row' : 'rows'}`

function ImportFlow({ close, saved }: { close: () => void; saved: () => void }) {
  const [stage, setStage] = useState<'upload' | 'preview' | 'confirm' | 'results'>('upload')
  const [type, setType] = useState<ImportType | ''>('')
  const [file, setFile] = useState<File>()
  const [sheet, setSheet] = useState<Awaited<ReturnType<typeof readImportFile>>>()
  const [batch, setBatch] = useState<ReturnType<typeof validateImport>>()
  const [result, setResult] = useState<ReturnType<typeof saveImport>>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const valid = batch?.rows.filter(row => row.record).length ?? 0
  const skipped = (batch?.rows.length ?? 0) - valid
  const titles = { upload: 'Upload file', preview: 'Preview file', confirm: `Import ${valid} valid ${valid === 1 ? 'row' : 'rows'}?`, results: 'Import results' }
  const subtitles = {
    upload: 'Upload a CSV or Excel file to import records.',
    preview: 'Review the validation results.',
    confirm: `Confirm the import for ${file?.name}.`,
    results: file?.name ?? '',
  }

  async function validate() {
    if (!type || !file || busy) return
    setBusy(true)
    setError('')
    try {
      const cells = await readImportFile(file)
      setBatch(validateImport(type, cells))
      setSheet(cells)
      setStage('preview')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not read the file.')
    } finally {
      setBusy(false)
    }
  }

  function confirm() {
    if (!type || !file || !sheet || !batch || !valid) return
    try {
      const current = validateImport(type, sheet)
      if (current.rows.some((row, index) => row.issue !== batch.rows[index]?.issue)) {
        setBatch(current)
        setStage('preview')
        setError('The existing records changed. Review the updated results.')
        return
      }
      setResult(saveImport(current, file.name))
      setStage('results')
      saved()
    } catch {
      setError('Could not save the import. Please try again.')
    }
  }

  return <SalesDialog title={titles[stage]} subtitle={subtitles[stage]} onClose={close}>
    {error && <p className="import-error" role="alert">{error}</p>}
    {stage === 'upload' && <form onSubmit={event => { event.preventDefault(); void validate() }}>
      <div className="import-record-type">
        <span>Record type</span>
        <StatusFilter<ImportType | ''>
          label="Record type"
          placeholder="Select a record type"
          value={type}
          options={importTypes}
          disabled={busy}
          change={option => {
            setType(option)
            setBatch(undefined)
            setSheet(undefined)
            setError('')
          }}
        />
      </div>
      <label className="import-file">File<input type="file" accept=".csv,.xlsx" disabled={busy} aria-describedby={type ? 'import-fields' : undefined}
        onChange={event => { setFile(event.target.files?.[0]); setBatch(undefined); setSheet(undefined); setError('') }} /></label>
      {file && <p className="pos-help">Selected file: {file.name}</p>}
      {type && <p className="pos-help" id="import-fields">Columns: {importFields[type]}</p>}
      <footer><button type="submit" className="pos-primary" disabled={!type || !file || busy}>
        {busy ? 'Validating…' : 'Validate file'}
      </button></footer>
    </form>}
    {stage === 'preview' && batch && <>
      <div className="import-preview" tabIndex={0} aria-label="Row validation results">
        <Summary rows={batch.rows.map(row => [`Row ${row.number} · ${row.name}`,
          row.issue ? `${row.issue} · Skipped` : 'Valid · Ready to import'])} />
      </div>
      <footer>
        <button type="button" onClick={() => { setError(''); setStage('upload') }}>Back</button>
        <button type="button" className="pos-primary" disabled={!valid}
          onClick={() => { setError(''); setStage('confirm') }}>Review import</button>
      </footer>
    </>}
    {stage === 'confirm' && <>
      <Summary rows={[['Record type', type], ['To import', `${valid} valid ${valid === 1 ? 'row' : 'rows'}`], ['To skip', `${rows(skipped)} with validation issues`]]} />
      <footer>
        <button type="button" onClick={() => { setError(''); setStage('preview') }}>Back</button>
        <button type="button" className="pos-primary" onClick={confirm}>Import valid rows</button>
      </footer>
    </>}
    {stage === 'results' && result && <>
      <Summary rows={[['Imported', rows(result.imported)], ['Skipped', rows(result.skipped)]]} />
      <footer><button type="button" className="pos-primary" onClick={close}>Done</button></footer>
    </>}
  </SalesDialog>
}

function ImportedLedger({ records }: { records: ReturnType<typeof loadImportedTransactions> }) {
  if (!records.length) return null
  return <section className="transaction-ledger imported-ledger" aria-labelledby="imported-transactions">
    <h2 id="imported-transactions">Imported transactions</h2>
    <div className="transaction-table-wrap">
      <table className="transaction-table imported-transactions-table">
        <thead><tr>{['Date', 'Farmer', 'Type', 'Description', 'Quantity', 'Unit', 'Unit price', 'Total'].map(label =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{records.map(record => <tr key={transactionKey(record)}>
          <th scope="row"><time dateTime={record.date}>{dateFormat.format(new Date(record.date))}</time></th>
          <td>{record.farmer}</td><td>{record.type}</td><td>{record.description}</td>
          <td>{record.quantity ?? '—'}</td><td>{record.unit || '—'}</td>
          <td>{record.unitPrice === null ? '—' : money.format(record.unitPrice)}</td><td>{money.format(record.total)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>
}

export default function StaffDataImportPage() {
  const [history, setHistory] = useState(loadImportHistory)
  const [transactions, setTransactions] = useState(loadImportedTransactions)
  const [open, setOpen] = useState(false)
  return <div className="owner-dashboard">
    <OwnerSidebar role="staff" activePage="data-import" />
    <main className="owner-main staff-data-import">
      <header className="owner-heading">
        <h1>Data Import</h1>
        <button type="button" className="owner-action-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <img src={addIcon} alt="" /> Upload file
        </button>
      </header>
      <div className="transaction-columns">
        <section className="transaction-ledger import-history" aria-labelledby="import-history">
          <h2 id="import-history">Import history</h2>
          <div className="table-viewport" role="region" aria-label="Import history" tabIndex={0}>
            <table className="transaction-table">
              <thead><tr><th scope="col">Date</th><th scope="col">File</th><th scope="col">Result</th></tr></thead>
              <tbody>{history.map(entry => <tr key={entry.id}>
                <th scope="row"><time dateTime={entry.date}>{dateFormat.format(new Date(entry.date))}</time></th>
                <td>{entry.file}</td><td>{entry.imported} imported</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>
        <aside className="transaction-details" aria-labelledby="accepted-records">
          <h2 id="accepted-records">Accepted records</h2>
          <ul>{importTypes.map(type => <li key={type}>{type}</li>)}</ul>
          <dl className="transaction-breakdown"><div><dt>File formats</dt><dd>CSV or Excel (.xlsx)</dd></div></dl>
        </aside>
      </div>
      <ImportedLedger records={transactions} />
      {open && <ImportFlow close={() => setOpen(false)} saved={() => {
        setHistory(loadImportHistory())
        setTransactions(loadImportedTransactions())
      }} />}
    </main>
  </div>
}
