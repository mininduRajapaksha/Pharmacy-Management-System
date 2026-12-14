import { useState } from 'react'
import { Plus, Mail, Lock, UserRound, Hash } from 'lucide-react'
import Button from '../../components/common/Button'
import ActionButton from '../../components/common/ActionButton'
import InputField from '../../components/common/InputField'
import SearchBar from '../../components/common/SearchBar'

const records = [
  { id: '001', name: 'Ocean View Hotel', type: 'Hotel' },
  { id: '002', name: 'City Pharmacy', type: 'Pharmacy' },
  { id: '003', name: 'Central Clinic', type: 'Clinic' },
  { id: '004', name: 'Learning Centre', type: 'Learning' },
]

function PreviewCard({ number, title, description, children }) {
  return (
    <article className="min-w-0 rounded-[10px] border border-divider bg-white p-5">
      <div className="mb-5 border-b border-divider pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-[6px] bg-primary-light px-2 py-1 text-label font-semibold text-primary-dark">{number}</span>
          <h3 className="text-section-heading font-medium text-body-text">{title}</h3>
        </div>
        <p className="mt-2 text-body text-muted">{description}</p>
      </div>
      {children}
    </article>
  )
}

function PreviewLabel({ children }) {
  return <p className="mb-2 text-label font-medium text-body-text">{children}</p>
}

export default function Components01To04() {
  const [lastButton, setLastButton] = useState('No button clicked yet.')
  const [lastAction, setLastAction] = useState('No record action clicked yet.')
  const [fields, setFields] = useState({ name: '', email: '', password: '', number: '', invalidEmail: 'not-an-email', validName: 'Sample user' })
  const [query, setQuery] = useState('')

  const changeField = (key) => (value) => setFields((previous) => ({ ...previous, [key]: value }))
  const results = records.filter(({ id, name, type }) => `${id} ${name} ${type}`.toLowerCase().includes(query.trim().toLowerCase()))
  const invalidEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.invalidEmail)

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PreviewCard number="01" title="Buttons" description="Primary, secondary, danger and success variants; disabled and loading states.">
        <PreviewLabel>Button variants</PreviewLabel>
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={<Plus />} onClick={() => setLastButton('Primary button clicked.')}>Add New</Button>
          <Button variant="secondary" onClick={() => setLastButton('Secondary button clicked.')}>Cancel</Button>
          <Button variant="danger" onClick={() => setLastButton('Danger button clicked.')}>Delete</Button>
          <Button variant="success" onClick={() => setLastButton('Success button clicked.')}>Approve</Button>
        </div>
        <div className="mt-5">
          <PreviewLabel>Interaction states</PreviewLabel>
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled>Disabled</Button>
            <Button loading loadingText="Saving...">Save</Button>
            <Button variant="secondary" loading>Loading...</Button>
          </div>
        </div>
        <p role="status" className="mt-5 rounded-[6px] bg-app-background p-3 text-label text-muted">{lastButton}</p>
      </PreviewCard>

      <PreviewCard number="02" title="Action buttons" description="Compact view, edit, delete and download controls with accessible labels.">
        <PreviewLabel>Action variants</PreviewLabel>
        <div className="flex flex-wrap items-center gap-4">
          {['view', 'edit', 'delete', 'download'].map((action) => (
            <div key={action} className="flex flex-col items-center gap-2">
              <ActionButton action={action} onClick={() => setLastAction(`${action[0].toUpperCase()}${action.slice(1)} clicked.`)} />
              <span className="text-label capitalize text-muted">{action}</span>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <PreviewLabel>Example table row</PreviewLabel>
          <div className="overflow-x-auto rounded-[6px] border border-divider">
            <table className="w-full border-collapse text-left text-label">
              <thead className="bg-table-header">
                <tr>
                  <th scope="col" className="px-3 py-3 font-medium">Record</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr className="h-[52px] border-t border-divider">
                  <td className="px-3 whitespace-nowrap">Sample record 001</td>
                  <td className="px-3">
                    <div className="flex justify-end gap-1.5">
                      {['view', 'edit', 'delete', 'download'].map((action) => (
                        <ActionButton key={action} action={action} label={`${action[0].toUpperCase()}${action.slice(1)} record 001`} onClick={() => setLastAction(`${action} requested for record 001 (demo only).`)} />
                      ))}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p role="status" className="mt-5 rounded-[6px] bg-app-background p-3 text-label text-muted">{lastAction}</p>
      </PreviewCard>

      <PreviewCard number="03" title="Input fields" description="Text, email, password and number inputs with labels, icons and validation states.">
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Full name" placeholder="Enter full name" icon={<UserRound />} required value={fields.name} onChange={changeField('name')} autoComplete="off" />
          <InputField label="Email address" type="email" placeholder="Enter email address" icon={<Mail />} required value={fields.email} onChange={changeField('email')} autoComplete="off" />
          <InputField label="Password" type="password" placeholder="Enter a demo password" icon={<Lock />} value={fields.password} onChange={changeField('password')} autoComplete="new-password" />
          <InputField label="Quantity" type="number" min={0} placeholder="Enter quantity" icon={<Hash />} value={fields.number} onChange={changeField('number')} />
          <InputField label="Error example" type="email" value={fields.invalidEmail} onChange={changeField('invalidEmail')} error={invalidEmail ? 'Enter a valid email address.' : undefined} success={!invalidEmail} helperText={!invalidEmail ? 'Email format is valid.' : undefined} />
          <InputField label="Success example" value={fields.validName} onChange={changeField('validName')} success={fields.validName.trim().length > 0} helperText={fields.validName.trim() ? 'Name looks good.' : undefined} />
          <InputField label="Disabled field" value="Not editable" disabled />
          <InputField label="Plain input" placeholder="Without an icon" />
        </div>
      </PreviewCard>

      <PreviewCard number="04" title="Search" description="Reusable search input with a clear action; the page controls how results are filtered.">
        <PreviewLabel>Live search example</PreviewLabel>
        <SearchBar value={query} onChange={setQuery} label="Search sample records" placeholder="Search by name, type or ID..." />
        <div className="mt-4 overflow-hidden rounded-[6px] border border-divider">
          <div className="flex items-center justify-between bg-table-header px-3 py-2.5">
            <span className="text-label font-medium">Sample records</span>
            <span role="status" className="text-label text-muted">{results.length} result{results.length === 1 ? '' : 's'}</span>
          </div>
          {results.length > 0 ? (
            <ul className="divide-y divide-divider">
              {results.map((record) => (
                <li key={record.id} className="flex min-h-[52px] items-center justify-between gap-3 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-body font-medium">{record.name}</p>
                    <p className="text-label text-muted">ID: {record.id}</p>
                  </div>
                  <span className="shrink-0 text-label text-muted">{record.type}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-center text-body text-muted">No matching records.</p>
          )}
        </div>
        <div className="mt-5">
          <PreviewLabel>Disabled search</PreviewLabel>
          <SearchBar disabled placeholder="Search unavailable" label="Disabled search" />
        </div>
      </PreviewCard>
    </div>
  )
}
