
import { useMemo, useState } from 'react'
import {
  Plus,
  Users,
  UserRoundCheck,
  UserRoundX,
  UserRound,
  AlertTriangle,
  Trash2,
  X,
} from 'lucide-react'

import ActionButton from '../../components/common/ActionButton'
import Button from '../../components/common/Button'
import InputField from '../../components/common/InputField'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import Toggle from '../../components/common/Toggle'
import StatusBadge from '../../components/common/StatusBadge'
import Table from '../../components/common/Table'
import Pagination from '../../components/common/Pagination'

// Initial sample users
const initialUsers = [
  {
    id: 'UID456256',
    name: 'Minindu Rajapaksha',
    email: 'minindu@exa.com',
    role: 'Admin',
    status: 'Active',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Minindu Rajapaksha',
  },
  {
    id: 'UID456257',
    name: 'Kavindu Perera',
    email: 'kavindu@exa.com',
    role: 'Pharmacy Manager',
    status: 'Inactive',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Kavindu Perera',
  },
  {
    id: 'UID456258',
    name: 'Dhanushan Oditha',
    email: 'danu@exa.com',
    role: 'Pharmacist',
    status: 'Active',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Dhanushan Oditha',
  },
  {
    id: 'UID456259',
    name: 'Lakshan Perera',
    email: 'lakshan@exa.com',
    role: 'Cashier',
    status: 'Active',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Lakshan Perera',
  },
  {
    id: 'UID456260',
    name: 'Nadun Sandeepa',
    email: 'nadun@exa.com',
    role: 'Pharmacy Manager',
    status: 'Active',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Nadun Sandeepa',
  },
  {
    id: 'UID456261',
    name: 'Nirmal Senevirathna',
    email: 'nirmal@exa.com',
    role: 'Pharmacist',
    status: 'Inactive',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Nirmal Senevirathna',
  },
  {
    id: 'UID456262',
    name: 'Harshani Perera',
    email: 'harshani@exa.com',
    role: 'Pharmacist',
    status: 'Active',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Harshani Perera',
  },
  {
    id: 'UID456263',
    name: 'Pasindu Budhina',
    email: 'pasindu@exa.com',
    role: 'Cashier',
    status: 'Inactive',
    lastLogin: '05 Dec 2025 21:50',
    employee: 'Pasindu Budhina',
  },
]

const roles = [
  'Pharmacy Owner / Super Admin',
  'Pharmacy Manager',
  'Pharmacist',
  'Cashier',
  'Inventory Staff',
  'Customer',
]

const employees = initialUsers.map(({ employee }) => employee)

const emptyForm = {
  name: '',
  email: '',
  employee: '',
  role: '',
  status: 'Active',
}

function PharmacyUsers() {
  const [users, setUsers] = useState(initialUsers)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All Roles')
  const [statusFilter, setStatusFilter] = useState('All Statuses')

  const [currentPage, setCurrentPage] = useState(1)
  const usersPerPage = 8

  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [deletingUser, setDeletingUser] = useState(null)

  const [formData, setFormData] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  // Filter users
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const query = search.toLowerCase()

      const matchesSearch =
        user.id.toLowerCase().includes(query) ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)

      const matchesRole =
        roleFilter === 'All Roles' || user.role === roleFilter

      const matchesStatus =
        statusFilter === 'All Statuses' || user.status === statusFilter

      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, roleFilter, statusFilter])

  // Pagination calculations
  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / usersPerPage)
  )

  const page = Math.min(currentPage, totalPages)

  const paginatedUsers = filteredUsers.slice(
    (page - 1) * usersPerPage,
    page * usersPerPage
  )

  // Close form modal
  const closeForm = () => {
    setShowForm(false)
  }

  // Open Add User modal
  const openAdd = () => {
    setEditingUser(null)
    setFormData(emptyForm)
    setErrors({})
    setShowForm(true)
  }

  // Open Edit User modal
  const openEdit = (user) => {
    setEditingUser(user)

    setFormData({
      name: user.name,
      email: user.email,
      employee: user.employee || '',
      role: user.role,
      status: user.status,
    })

    setErrors({})
    setShowForm(true)
  }

  // Form validation
  const validateForm = () => {
    const nextErrors = {}

    if (!formData.name.trim()) {
      nextErrors.name = 'Full name is required.'
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Email address is required.'
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      nextErrors.email = 'Enter a valid email address.'
    } else if (
      users.some(
        (user) =>
          user.email.toLowerCase() ===
            formData.email.trim().toLowerCase() &&
          user.id !== editingUser?.id
      )
    ) {
      nextErrors.email = 'This email address is already registered.'
    }

    if (!formData.role) {
      nextErrors.role = 'Please select a role.'
    }

    setErrors(nextErrors)

    return Object.keys(nextErrors).length === 0
  }

  // Add or update user
  const handleSubmit = (event) => {
    event.preventDefault()

    if (!validateForm()) return

    if (editingUser) {
      setUsers((prev) =>
        prev.map((user) =>
          user.id === editingUser.id
            ? {
                ...user,
                ...formData,
                name: formData.name.trim(),
                email: formData.email.trim(),
              }
            : user
        )
      )
    } else {
      setUsers((prev) => [
        {
          id: `UID${Date.now().toString().slice(-6)}`,
          ...formData,
          name: formData.name.trim(),
          email: formData.email.trim(),
          lastLogin: 'Never',
        },
        ...prev,
      ])

      setCurrentPage(1)
    }

    closeForm()
  }

  // Delete user
  const confirmDelete = () => {
    if (!deletingUser) return

    setUsers((prev) =>
      prev.filter((user) => user.id !== deletingUser.id)
    )

    setDeletingUser(null)
    setCurrentPage(1)
  }

  // Update form fields
  const updateForm = (key) => (value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  // Table columns
  const columns = [
    {
      key: 'id',
      label: 'System ID',
      cellClassName: 'font-medium',
    },
    {
      key: 'name',
      label: 'Full Name & Email',
      render: (user) => (
        <div className="flex items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-medium text-primary">
            {user.name
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="font-medium text-body-text">
              {user.name}
            </p>

            <p className="text-xs text-muted">
              {user.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (user) => (
        <StatusBadge
          status="info"
          label={user.role}
          showDot={false}
        />
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (user) => (
        <StatusBadge status={user.status.toLowerCase()} />
      ),
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      render: (user) => (
        <div className="flex justify-center gap-2">
          <ActionButton
            action="edit"
            label={`Edit ${user.name}`}
            onClick={() => openEdit(user)}
          />

          <ActionButton
            action="delete"
            label={`Delete ${user.name}`}
            onClick={() => setDeletingUser(user)}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-body-text">
            User & Role Management
          </h1>

          <p className="mt-1 text-sm text-muted">
            Create, manage user accounts and assign roles
          </p>
        </div>

        <Button icon={<Plus />} onClick={openAdd}>
          Add User
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={users.length}
          description="All accounts"
          icon={Users}
          color="blue"
        />

        <StatCard
          title="Active Users"
          value={users.filter((user) => user.status === 'Active').length}
          description="Can sign in"
          icon={UserRoundCheck}
          color="green"
        />

        <StatCard
          title="Inactive Users"
          value={users.filter((user) => user.status === 'Inactive').length}
          description="Deactivated accounts"
          icon={UserRoundX}
          color="red"
        />

        <StatCard
          title="Signed In Today"
          value="8"
          description="Based on last login"
          icon={UserRound}
          color="yellow"
        />
      </div>

      {/* Users Table Section */}
      <section className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">

        {/* Search and Filters */}
        <div className="flex flex-col gap-3 border-b border-divider p-6 sm:flex-row sm:flex-wrap sm:items-center">

          {/* Search */}
          <div className="w-full sm:w-[340px] sm:flex-none">
            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value)
                setCurrentPage(1)
              }}
              placeholder="Search by ID, name or email"
              label="Search users"
            />
          </div>

          {/* Role Filter */}
          <div className="w-full sm:w-[220px] sm:flex-none">
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(value) => {
                setRoleFilter(value)
                setCurrentPage(1)
              }}
              options={[
                'All Roles',
                ...new Set([...roles, 'Admin']),
              ]}
            />
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-[180px] sm:flex-none">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setCurrentPage(1)
              }}
              options={[
                'All Statuses',
                'Active',
                'Inactive',
              ]}
            />
          </div>

        </div>

        {/* Users Table */}
        <Table
          columns={columns}
          data={paginatedUsers}
          rowKey="id"
          emptyTitle="No users found"
          emptyDescription="Try changing your search or filters."
          className="rounded-none border-0"
        />

        {/* Pagination */}
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredUsers.length}
          itemsPerPage={usersPerPage}
          className="border-t-0 px-6 pb-6"
        />

      </section>

      {/* Add / Edit User Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm()
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-form-title"
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl"
          >
            {/* Modal Header */}
            <header className="flex items-center justify-between border-b border-divider px-6 py-4">
              <div>
                <h2
                  id="user-form-title"
                  className="text-page-title font-semibold text-body-text"
                >
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {editingUser
                    ? 'Edit system user account.'
                    : 'Create a new system user account.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-muted hover:bg-app-background"
              >
                <X size={20} />
              </button>
            </header>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">

                <InputField
                  label="Full Name"
                  required
                  value={formData.name}
                  onChange={updateForm('name')}
                  placeholder="Enter full name"
                  error={errors.name}
                />

                <InputField
                  label="Email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={updateForm('email')}
                  placeholder="medipharm@example.com"
                  error={errors.email}
                />

                <Select
                  label="Link to employee"
                  value={formData.employee}
                  onChange={updateForm('employee')}
                  placeholder="Select employee"
                  options={employees}
                />

                <Select
                  label="Role"
                  required
                  value={formData.role}
                  onChange={updateForm('role')}
                  placeholder="Select role"
                  options={roles}
                  error={errors.role}
                />

                <div>
                  <Toggle
                    label="Active user"
                    description={formData.status}
                    checked={formData.status === 'Active'}
                    onChange={(checked) =>
                      updateForm('status')(
                        checked ? 'Active' : 'Inactive'
                      )
                    }
                  />
                </div>

              </div>

              {/* Modal Footer */}
              <footer className="flex justify-end gap-3 border-t border-divider px-6 py-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeForm}
                >
                  Cancel
                </Button>

                <Button type="submit">
                  {editingUser ? 'Save Changes' : 'Create User'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDeletingUser(null)
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-start gap-4">
              <div className="shrink-0 rounded-full bg-danger-light p-3 text-danger">
                <AlertTriangle size={22} />
              </div>

              <div>
                <h2
                  id="delete-title"
                  className="text-page-title font-semibold text-body-text"
                >
                  Delete User?
                </h2>

                <p className="mt-2 text-body leading-6 text-muted">
                  Are you sure you want to delete{' '}
                  <strong className="text-body-text">
                    {deletingUser.name}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDeletingUser(null)}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="danger"
                onClick={confirmDelete}
              >
                Delete User
              </Button>
            </div>
          </section>
        </div>
      )}

    </div>
  )
}

// Statistics Card Component
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}) {
  const colors = {
    blue: 'bg-primary-light text-primary',
    green: 'bg-success/10 text-success',
    red: 'bg-danger-light text-danger',
    yellow: 'bg-warning/10 text-warning',
  }

  return (
    <div className="rounded-xl border border-divider bg-white px-5 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <div
          className={`flex size-9 items-center justify-center rounded-lg ${colors[color]}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-2 text-2xl font-semibold text-body-text">
        {value}
      </p>

      <p className="mt-3 text-sm text-muted">
        {description}
      </p>
    </div>
  )
}

export default PharmacyUsers
