import '@fontsource-variable/inter'
import { useMemo, useState } from 'react'
import { Info, RotateCcw } from 'lucide-react'
import Spinner from '../../components/common/Spinner'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import EmptyState from '../../components/common/EmptyState'
import Tooltip from '../../components/common/Tooltip'
import Table from '../../components/common/Table'
import TableHeader from '../../components/common/TableHeader'
import TableRow from '../../components/common/TableRow'
import TableCell from '../../components/common/TableCell'
import TableSortControl from '../../components/common/TableSortControl'

const employeeRows = [
  {
    id: 'EMP-014',
    initials: 'NJ',
    employee: 'Nimali Jayawardena',
    email: 'nimali.j@dineflow.lk',
    role: 'Restaurant Manager',
    schedule: 'Morning (07:00 – 15:00)',
    status: 'Active',
  },
  {
    id: 'EMP-019',
    initials: 'RS',
    employee: 'Roshan Silva',
    email: 'roshan.s@dineflow.lk',
    role: 'Chef',
    schedule: 'Evening (15:00 – 23:00)',
    status: 'Active',
  },
  {
    id: 'EMP-022',
    initials: 'TF',
    employee: 'Tharindu Fernando',
    email: 'tharindu.f@dineflow.lk',
    role: 'Waiter',
    schedule: 'Morning (07:00 – 15:00)',
    status: 'Active',
  },
  {
    id: 'EMP-025',
    initials: 'DM',
    employee: 'Dilani Mendis',
    email: 'dilani.m@dineflow.lk',
    role: 'Cashier',
    schedule: 'Evening (15:00 – 23:00)',
    status: 'Active',
  },
  {
    id: 'EMP-011',
    initials: 'KP',
    employee: 'Kavinda Perera',
    email: 'kavinda.p@dineflow.lk',
    role: 'Inventory Staff',
    schedule: 'Unassigned',
    status: 'Inactive',
  },
]

function PreviewCard({ number, title, description, children }) {
  return (
    <article className="min-w-0 rounded-[10px] border border-divider bg-white p-5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]">
      <div className="mb-5 border-b border-divider pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-[6px] bg-primary-light px-2 py-1 text-label font-semibold text-primary-dark">
            {number}
          </span>
          <h3 className="text-section-heading font-medium text-body-text">
            {title}
          </h3>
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

export default function Components13To16() {
  // 13 – Loading state
  const [spinnerSize, setSpinnerSize] = useState('md')
  const [spinnerVariant, setSpinnerVariant] = useState('primary')

  // 14 – Empty states state
  const [filteredOut, setFilteredOut] = useState(false)

  // 15 – Tooltip state
  const [tooltipPlacement, setTooltipPlacement] = useState('top')
  const [tooltipStatus, setTooltipStatus] = useState(
    'Hover or focus a button to view contextual information.'
  )

  // 16 – Table elements state
  const [sortBy, setSortBy] = useState('employee')
  const [sortDirection, setSortDirection] = useState('asc')
  const [tableView, setTableView] = useState('data') // 'data' | 'loading' | 'empty'
  const [selectedRowId, setSelectedRowId] = useState(null)

  const sortedEmployees = useMemo(() => {
    if (tableView !== 'data') return []
    const items = [...employeeRows]
    items.sort((a, b) => {
      const aVal = String(a[sortBy] ?? '').toLowerCase()
      const bVal = String(b[sortBy] ?? '').toLowerCase()
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
    return items
  }, [sortBy, sortDirection, tableView])

  function handleSort(columnKey, nextDir) {
    setSortBy(columnKey)
    setSortDirection(nextDir)
  }

  const columns = [
    {
      key: 'employee',
      label: 'Employee',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-label font-semibold text-primary-dark">
            {row.initials}
          </span>
          <div className="min-w-0">
            <p className="text-body font-medium text-body-text">{row.employee}</p>
            <p className="text-label text-muted">
              {row.id} • {row.email}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'schedule', label: 'Shift / Schedule', sortable: true },
    { key: 'status', label: 'Account Status', sortable: true },
  ]

  return (
    <div className="grid gap-5 lg:grid-cols-2 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]">
      {/* 13 – Loading */}
      <PreviewCard
        number="13"
        title="Loading"
        description="Spinner and skeleton loader variants for async states, cards, text blocks and table rows."
      >
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <PreviewLabel>Spinner sizes & variants</PreviewLabel>
              <div className="flex flex-wrap items-center gap-1.5">
                {['sm', 'md', 'lg'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSpinnerSize(size)}
                    className={`rounded-[6px] border px-2.5 py-1 text-label font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                      spinnerSize === size
                        ? 'border-primary bg-primary text-white'
                        : 'border-divider bg-white text-body-text hover:bg-app-background'
                    }`}
                  >
                    {size}
                  </button>
                ))}
                {['primary', 'dark', 'light'].map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSpinnerVariant(variant)}
                    className={`rounded-[6px] border px-2.5 py-1 text-label font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                      spinnerVariant === variant
                        ? 'border-primary bg-primary-light text-primary-dark'
                        : 'border-divider bg-white text-body-text hover:bg-app-background'
                    }`}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-[6px] border border-divider bg-app-background px-4 py-3">
              <Spinner size="sm" variant={spinnerVariant} label="Small..." />
              <Spinner size="md" variant={spinnerVariant} label="Loading records..." />
              <Spinner size={spinnerSize} variant={spinnerVariant} />
            </div>
          </div>

          <div className="border-t border-divider pt-4">
            <PreviewLabel>Skeleton loader variants</PreviewLabel>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[6px] border border-divider p-3.5">
                <p className="mb-2 text-label text-muted">Text & avatar</p>
                <div className="flex items-start gap-3">
                  <SkeletonLoader variant="circle" />
                  <SkeletonLoader variant="text" lines={3} />
                </div>
              </div>

              <div className="rounded-[6px] border border-divider p-3.5">
                <p className="mb-2 text-label text-muted">Block & card</p>
                <div className="space-y-3">
                  <SkeletonLoader variant="rect" className="h-12" />
                  <SkeletonLoader variant="card" />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-divider pt-4">
            <PreviewLabel>Table row skeleton</PreviewLabel>
            <div className="overflow-hidden rounded-[6px] border border-divider">
              <SkeletonLoader variant="table-row" columns={4} />
              <SkeletonLoader variant="table-row" columns={4} />
            </div>
          </div>
        </div>
      </PreviewCard>

      {/* 14 – Empty states */}
      <PreviewCard
        number="14"
        title="Empty states"
        description="Reusable no-data and no-search-results states with configurable icons, messages and actions."
      >
        <div className="space-y-5">
          <div>
            <PreviewLabel>No data</PreviewLabel>
            <EmptyState
              variant="no-data"
              title="No records found"
              description="There are no records available to display right now."
            />
          </div>

          <div className="border-t border-divider pt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <PreviewLabel>No search results</PreviewLabel>
              {filteredOut && (
                <button
                  type="button"
                  onClick={() => setFilteredOut(false)}
                  className="inline-flex items-center gap-1 text-label font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <EmptyState
              variant="no-results"
              title={
                filteredOut
                  ? 'Search filters reset'
                  : 'No matching results found'
              }
              description={
                filteredOut
                  ? 'Click below to view the no-search-results state again.'
                  : 'Try adjusting your search query or clearing active filters.'
              }
              action={
                <button
                  type="button"
                  onClick={() => setFilteredOut((prev) => !prev)}
                  className="inline-flex h-[40px] items-center justify-center rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                >
                  {filteredOut ? 'Show No Results' : 'Clear Filters'}
                </button>
              }
            />
          </div>
        </div>
      </PreviewCard>

      {/* 15 – Tooltip */}
      <PreviewCard
        number="15"
        title="Tooltip"
        description="Contextual information shown on hover or keyboard focus with top, right, bottom and left placement."
      >
        <div className="space-y-5">
          <div>
            <PreviewLabel>Placement</PreviewLabel>
            <div className="flex flex-wrap items-center gap-2">
              {['top', 'right', 'bottom', 'left'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setTooltipPlacement(pos)}
                  className={`rounded-[6px] border px-3 py-1.5 text-label font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                    tooltipPlacement === pos
                      ? 'border-primary bg-primary text-white'
                      : 'border-divider bg-white text-body-text hover:bg-app-background'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 rounded-[6px] border border-divider bg-app-background px-4 py-8">
            <Tooltip
              content={`Shift roster info (${tooltipPlacement})`}
              placement={tooltipPlacement}
            >
              <button
                type="button"
                onClick={() =>
                  setTooltipStatus(
                    `Clicked shift info trigger (${tooltipPlacement}).`
                  )
                }
                className="inline-flex h-[40px] items-center justify-center gap-2 rounded-[6px] bg-primary px-4 text-[14px] font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
              >
                <Info className="size-4" aria-hidden="true" />
                <span>Hover or Focus</span>
              </button>
            </Tooltip>

            <Tooltip content="Role-based access permissions" placement="bottom">
              <button
                type="button"
                onClick={() =>
                  setTooltipStatus('Clicked RBAC info trigger.')
                }
                className="inline-flex h-[40px] items-center justify-center rounded-[6px] border border-input-border bg-white px-4 text-[14px] font-medium text-body-text transition-colors hover:bg-table-header focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
              >
                RBAC Info
              </button>
            </Tooltip>
          </div>

          <p
            role="status"
            className="rounded-[6px] bg-app-background p-3 text-label text-muted"
          >
            {tooltipStatus}
          </p>
        </div>
      </PreviewCard>

      {/* 16 – Table elements */}
      <PreviewCard
        number="16"
        title="Table elements"
        description="Table header, row, cell and sort control with 52px row height, sorting, loading and empty states."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PreviewLabel>Employee directory table</PreviewLabel>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'data', label: 'Rows' },
                { id: 'loading', label: 'Loading' },
                { id: 'empty', label: 'Empty' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setTableView(mode.id)}
                  className={`rounded-[6px] border px-2.5 py-1 text-label font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                    tableView === mode.id
                      ? 'border-primary bg-primary text-white'
                      : 'border-divider bg-white text-body-text hover:bg-app-background'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <Table
            columns={columns}
            data={sortedEmployees}
            rowKey="id"
            selectedRowKey={selectedRowId}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            onRowClick={(row) =>
              setSelectedRowId((prev) => (prev === row.id ? null : row.id))
            }
            loading={tableView === 'loading'}
            emptyVariant="no-data"
          />

          <div className="overflow-x-auto rounded-[6px] border border-divider">
            <table className="w-full border-collapse">
              <TableHeader
                columns={[
                  {
                    key: 'primitive',
                    label: 'TableHeader / TableRow / TableCell',
                    sortable: false,
                  },
                ]}
              />
              <tbody>
                <TableRow
                  row={{ value: 'Individual cell & row primitive' }}
                  columns={[
                    {
                      key: 'value',
                      label: 'Primitive',
                      render: (row) => (
                        <TableCell className="px-0 py-0">{row.value}</TableCell>
                      ),
                    },
                  ]}
                />
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-divider bg-app-background px-3.5 py-2.5">
            <span className="text-label text-muted">Sort control</span>
            <TableSortControl
              label="Sort by Employee"
              active={sortBy === 'employee'}
              direction={sortDirection}
              onSort={(nextDir) => {
                setSortBy('employee')
                setSortDirection(nextDir)
                setTableView('data')
              }}
            />
          </div>
        </div>
      </PreviewCard>
    </div>
  )
}