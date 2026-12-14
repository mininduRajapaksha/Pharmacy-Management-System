import { useState } from 'react'
import Select from '../../components/common/Select'
import Checkbox from '../../components/common/Checkbox'
import RadioButton from '../../components/common/RadioButton'
import Toggle from '../../components/common/Toggle'
import DatePicker from '../../components/common/DatePicker'
import DateRangePicker from '../../components/common/DateRangePicker'
import TimePicker from '../../components/common/TimePicker'
import Textarea from '../../components/common/Textarea'
import StatusBadge from '../../components/common/StatusBadge'

const departmentOptions = [
  { value: 'engineering', label: 'Engineering' },
  { value: 'operations', label: 'Operations' },
  { value: 'finance', label: 'Finance' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'archived', label: 'Archived (unavailable)', disabled: true },
]

const statusOptions = [
  { value: 'success', label: 'Success' },
  { value: 'warning', label: 'Warning' },
  { value: 'error', label: 'Error' },
  { value: 'info', label: 'Info' },
  { value: 'neutral', label: 'Neutral' },
]

function PreviewCard({ number, title, description, children }) {
  return (
    <article className="min-w-0 rounded-[10px] border border-divider bg-white p-5">
      <div className="mb-5 border-b border-divider pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-primary-light px-2 py-1 text-label font-semibold text-primary-dark">{number}</span>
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

export default function Components05To08() {
  // 05 – Selection state
  const [department, setDepartment] = useState('')
  const [role, setRole] = useState('editor')
  const [permissions, setPermissions] = useState({ emailAlerts: true, auditLog: false, terms: false })
  const [plan, setPlan] = useState('standard')
  const [toggles, setToggles] = useState({ notifications: true, autoApprove: false })

  // 06 – Date and Time state
  const [appointmentDate, setAppointmentDate] = useState('2026-12-15')
  const [dateRange, setDateRange] = useState({ startDate: '2026-12-11', endDate: '2026-12-18' })
  const [appointmentTime, setAppointmentTime] = useState('09:30')

  // 07 – Text Fields state
  const [notes, setNotes] = useState('')
  const [summary, setSummary] = useState('Quarterly review completed and approved by team lead.')

  // 08 – Status state
  const [badgeStatus, setBadgeStatus] = useState('success')
  const [badgeLabel, setBadgeLabel] = useState('Active')

  const selectedCount = Number(permissions.emailAlerts) + Number(permissions.auditLog)
  const allPermissionsSelected = selectedCount === 2
  const somePermissionsSelected = selectedCount > 0 && selectedCount < 2

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* 05 – Selection */}
      <PreviewCard
        number="05"
        title="Selection"
        description="Dropdown select, checkbox, radio button and toggle switch controls with validation and disabled states."
      >
        <div className="space-y-5">
          <div>
            <PreviewLabel>Dropdown / Select</PreviewLabel>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Department"
                placeholder="Select department"
                options={departmentOptions}
                value={department}
                onChange={setDepartment}
                required
                error={!department ? 'Please select a department.' : undefined}
                success={Boolean(department)}
                helperText={department ? 'Department selected.' : undefined}
              />
              <Select
                label="Access level"
                options={[
                  { value: 'viewer', label: 'Viewer' },
                  { value: 'editor', label: 'Editor' },
                  { value: 'admin', label: 'Administrator' },
                ]}
                value={role}
                onChange={setRole}
              />
              <Select
                label="Disabled select"
                options={['Locked option']}
                defaultValue="Locked option"
                disabled
                className="sm:col-span-2"
              />
            </div>
          </div>

          <div className="border-t border-divider pt-4">
            <PreviewLabel>Checkbox</PreviewLabel>
            <div className="space-y-2.5">
              <Checkbox
                label="Select all notifications"
                checked={allPermissionsSelected}
                indeterminate={somePermissionsSelected}
                onChange={(checked) => setPermissions((prev) => ({ ...prev, emailAlerts: checked, auditLog: checked }))}
              />
              <div className="space-y-2 pl-6">
                <Checkbox
                  label="Email alerts"
                  description="Receive updates when a record status changes."
                  checked={permissions.emailAlerts}
                  onChange={(checked) => setPermissions((prev) => ({ ...prev, emailAlerts: checked }))}
                />
                <Checkbox
                  label="Audit log digest"
                  checked={permissions.auditLog}
                  onChange={(checked) => setPermissions((prev) => ({ ...prev, auditLog: checked }))}
                />
              </div>
              <Checkbox
                label="Accept terms and conditions"
                required
                checked={permissions.terms}
                onChange={(checked) => setPermissions((prev) => ({ ...prev, terms: checked }))}
                error={!permissions.terms ? 'You must accept the terms to continue.' : undefined}
              />
              <Checkbox label="Disabled checkbox" defaultChecked disabled />
            </div>
          </div>

          <div className="grid gap-5 border-t border-divider pt-4 sm:grid-cols-2">
            <fieldset className="border-0 p-0">
              <legend className="mb-2 text-label font-medium text-body-text">Radio button</legend>
              <div className="space-y-2.5">
                <RadioButton
                  name="plan"
                  value="standard"
                  label="Standard"
                  description="Daily sync schedule"
                  checked={plan === 'standard'}
                  onChange={setPlan}
                />
                <RadioButton
                  name="plan"
                  value="priority"
                  label="Priority"
                  description="Real-time updates"
                  checked={plan === 'priority'}
                  onChange={setPlan}
                />
                <RadioButton
                  name="plan"
                  value="legacy"
                  label="Legacy (disabled)"
                  checked={plan === 'legacy'}
                  onChange={setPlan}
                  disabled
                />
              </div>
            </fieldset>

            <div>
              <PreviewLabel>Toggle / Switch</PreviewLabel>
              <div className="space-y-3">
                <Toggle
                  label="Push notifications"
                  description={toggles.notifications ? 'Enabled' : 'Disabled'}
                  checked={toggles.notifications}
                  onChange={(checked) => setToggles((prev) => ({ ...prev, notifications: checked }))}
                />
                <Toggle
                  label="Auto-approve requests"
                  checked={toggles.autoApprove}
                  onChange={(checked) => setToggles((prev) => ({ ...prev, autoApprove: checked }))}
                />
                <Toggle label="Maintenance mode" defaultChecked disabled />
              </div>
            </div>
          </div>
        </div>
      </PreviewCard>

      {/* 06 – Date and Time */}
      <PreviewCard
        number="06"
        title="Date and time"
        description="Date picker, date range picker and time picker controls with validation and disabled states."
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <DatePicker
              label="Appointment date"
              required
              value={appointmentDate}
              onChange={setAppointmentDate}
              helperText="Select a preferred booking date."
            />
            <DatePicker
              label="Disabled date"
              defaultValue="2026-12-11"
              disabled
            />
          </div>

          <div className="border-t border-divider pt-4">
            <DateRangePicker
              label="Reporting period"
              required
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onChange={setDateRange}
              success={Boolean(dateRange.startDate && dateRange.endDate && dateRange.startDate <= dateRange.endDate)}
              helperText={
                dateRange.startDate && dateRange.endDate
                  ? `Selected range: ${dateRange.startDate} to ${dateRange.endDate}`
                  : 'Choose both start and end dates.'
              }
            />
          </div>

          <div className="grid gap-4 border-t border-divider pt-4 sm:grid-cols-2">
            <TimePicker
              label="Start time"
              required
              value={appointmentTime}
              onChange={setAppointmentTime}
              error={!appointmentTime ? 'Start time is required.' : undefined}
              helperText={appointmentTime ? `Scheduled for ${appointmentTime}` : undefined}
            />
            <TimePicker
              label="Disabled time"
              defaultValue="17:00"
              disabled
            />
          </div>
        </div>
      </PreviewCard>

      {/* 07 – Text Fields */}
      <PreviewCard
        number="07"
        title="Text fields"
        description="Multiline textarea with character count, validation states, resize support and disabled state."
      >
        <div className="space-y-4">
          <Textarea
            label="Internal notes"
            placeholder="Enter remarks or follow-up details..."
            required
            value={notes}
            onChange={setNotes}
            maxLength={200}
            showCount
            error={notes.trim().length === 0 ? 'Notes cannot be empty.' : undefined}
            success={notes.trim().length > 0}
            helperText={notes.trim().length > 0 ? 'Notes ready to save.' : undefined}
          />
          <Textarea
            label="Approval summary"
            rows={3}
            value={summary}
            onChange={setSummary}
            showCount
            helperText="Visible to reviewers on the summary sheet."
          />
          <Textarea
            label="Disabled textarea"
            rows={2}
            defaultValue="This archived record description is read-only and cannot be edited."
            disabled
            resize="none"
          />
        </div>
      </PreviewCard>

      {/* 08 – Status */}
      <PreviewCard
        number="08"
        title="Status"
        description="Configurable status badges with semantic colors for success, warning, error, info and neutral states."
      >
        <div className="space-y-5">
          <div>
            <PreviewLabel>Semantic variants</PreviewLabel>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status="active" />
              <StatusBadge status="inactive" />
              <StatusBadge status="pending" />
              <StatusBadge status="approved" />
              <StatusBadge status="rejected" />
              <StatusBadge status="completed" />
              <StatusBadge status="cancelled" />
              <StatusBadge status="scheduled" />
              <StatusBadge status="on-leave" />
              <StatusBadge status="in-progress" />
              <StatusBadge status="expired" />
              <StatusBadge status="confirmed" />
              <StatusBadge status="unpaid" />
              <StatusBadge status="paid" />
              <StatusBadge status="partial" />
              <StatusBadge status="custom-info" />
            </div>
          </div>

          <div className="border-t border-divider pt-4">
            <PreviewLabel>Without indicator dot</PreviewLabel>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status="success" label="Completed" showDot={false} />
              <StatusBadge status="warning" label="Expiring Soon" showDot={false} />
              <StatusBadge status="error" label="Overdue" showDot={false} />
              <StatusBadge status="info" label="Scheduled" showDot={false} />
              <StatusBadge status="neutral" label="Archived" showDot={false} />
            </div>
          </div>

          <div className="border-t border-divider pt-4">
            <PreviewLabel>Interactive preview</PreviewLabel>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Semantic color"
                options={statusOptions}
                value={badgeStatus}
                onChange={setBadgeStatus}
              />
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor="status-badge-label-input" className="text-label font-medium text-body-text">
                  Status label
                </label>
                <input
                  id="status-badge-label-input"
                  type="text"
                  value={badgeLabel}
                  onChange={(event) => setBadgeLabel(event.target.value)}
                  placeholder="Enter badge label"
                  className="h-10.5 w-full rounded-md border border-input-border bg-white px-3 text-body text-body-text outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-md bg-app-background px-3 py-2.5">
              <span className="text-label text-muted">Live badge preview</span>
              <StatusBadge status={badgeStatus} label={badgeLabel.trim() || 'Status'} />
            </div>
          </div>
        </div>
      </PreviewCard>
    </div>
  )
}
