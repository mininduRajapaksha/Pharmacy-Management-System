import { useEffect, useState } from "react";
import { Plus, Users, UserRoundCheck, UserRoundX, UserRound, X } from "lucide-react";

import ActionButton from "../../components/common/ActionButton";
import Button from "../../components/common/Button";
import Feedback from "../../components/common/Feedback";
import InputField from "../../components/common/InputField";
import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import Toggle from "../../components/common/Toggle";
import StatusBadge from "../../components/common/StatusBadge";
import Table from "../../components/common/Table";
import Pagination from "../../components/common/Pagination";
import { ConfirmationDialog } from "../../components/common/Overlays";
import StatCard from "../../components/project-specific/StatCard";
import { useAuth } from "../../context/PharmacyAuthContext";
import { deletePharmacyUser, getPharmacyUserStatistics } from "../../services/pharmacyApi";

const USERS_PER_PAGE = 8;
const emptyForm = {
  name: "",
  email: "",
  password: "",
  roleCode: "",
  status: "Active",
};

function mapUser(apiUser) {
  const assignedRole = apiUser.userRoles?.[0]?.role;
  return {
    id: String(apiUser.id),
    name: apiUser.displayName || "Unnamed user",
    email: apiUser.email || "",
    roleCode: assignedRole?.code || "",
    role: assignedRole?.name || "Unassigned",
    status: apiUser.isActive ? "Active" : "Inactive",
    lastLogin: apiUser.lastLoginAt
      ? new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(apiUser.lastLoginAt))
      : "Never",
  };
}

function getSystemIdQuery(value) {
  return value.trim().match(/^(?:UID-?)?([1-9]\d*)$/i)?.[1] || null;
}

function applyLocalFilters(user, roleCode, isActive) {
  return (!roleCode || user.roleCode === roleCode)
    && (isActive === "all" || (isActive === "true") === (user.status === "Active"));
}

function userListUrl({ page, search, roleCode, isActive }) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(USERS_PER_PAGE),
    isActive,
  });
  if (search.trim()) query.set("search", search.trim());
  if (roleCode) query.set("roleCode", roleCode);
  return `/api/v1/users?${query.toString()}`;
}

function getErrorMessage(error, fallback) {
  return error?.message || fallback;
}

function mapBackendFieldErrors(error) {
  const mapped = {};
  for (const item of error?.errors || []) {
    const field = item.field?.split(".")[0];
    const key = field === "displayName" ? "name" : field === "roleCodes" ? "roleCode" : field;
    if (["name", "email", "password", "roleCode"].includes(key) && !mapped[key]) {
      mapped[key] = item.message;
    }
  }
  return mapped;
}

export default function PharmacyUsers() {
  const { authorizedRequest } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [stats, setStats] = useState({ total: "—", active: "—", inactive: "—" });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadedUsersKey, setLoadedUsersKey] = useState(null);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [signedInToday, setSignedInToday] = useState(null);
  const [signedInTodayLoadedKey, setSignedInTodayLoadedKey] = useState(null);
  const [signedInTodayError, setSignedInTodayError] = useState(false);
  const [pageError, setPageError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [notice, setNotice] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const usersRequestKey = `${currentPage}|${search}|${roleFilter}|${statusFilter}|${refreshKey}`;
  const loadingUsers = loadedUsersKey !== usersRequestKey;
  const signedInTodayLoading = signedInTodayLoadedKey !== refreshKey;

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      const systemId = getSystemIdQuery(search);
      try {
        if (systemId) {
          const response = await authorizedRequest(`/api/v1/users/${systemId}`);
          const mappedUser = mapUser(response.data);
          const visible = applyLocalFilters(mappedUser, roleFilter, statusFilter);
          if (active) {
            setPageError("");
            setUsers(visible ? [mappedUser] : []);
            setTotalUsers(visible ? 1 : 0);
            setTotalPages(1);
            setCurrentPage(1);
          }
          return;
        }

        const response = await authorizedRequest(userListUrl({
          page: currentPage,
          search,
          roleCode: roleFilter,
          isActive: statusFilter,
        }));
        const result = response.data;
        const pagination = result.pagination || {};
        const validTotalPages = Math.max(1, pagination.totalPages || 1);

        if (active) {
          setPageError("");
          setUsers((result.users || []).map(mapUser));
          setTotalUsers(pagination.totalUsers || 0);
          setTotalPages(validTotalPages);
          if (currentPage > validTotalPages) setCurrentPage(validTotalPages);
        }
      } catch (error) {
        if (active && systemId && error.status === 404) {
          setPageError("");
          setUsers([]);
          setTotalUsers(0);
          setTotalPages(1);
        } else if (active) {
          setPageError(getErrorMessage(error, "Could not load users."));
        }
      } finally {
        if (active) setLoadedUsersKey(usersRequestKey);
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, [authorizedRequest, currentPage, refreshKey, roleFilter, search, statusFilter, usersRequestKey]);

  useEffect(() => {
    let active = true;

    authorizedRequest("/api/v1/users/roles")
      .then((response) => {
        if (active) {
          setRoles(response.data || []);
          setRoleError("");
        }
      })
      .catch((error) => {
        if (active) setRoleError(getErrorMessage(error, "Could not load roles."));
      })
      .finally(() => {
        if (active) setLoadingRoles(false);
      });

    return () => {
      active = false;
    };
  }, [authorizedRequest]);

  useEffect(() => {
    let active = true;
    const getCount = async (isActive) => {
      const response = await authorizedRequest(
        `/api/v1/users?page=1&limit=1&isActive=${isActive}`,
      );
      return response.data?.pagination?.totalUsers ?? 0;
    };

    Promise.all([getCount("all"), getCount("true"), getCount("false")])
      .then(([total, activeCount, inactiveCount]) => {
        if (active) setStats({ total, active: activeCount, inactive: inactiveCount });
      })
      .catch(() => {
        if (active) setStats({ total: "—", active: "—", inactive: "—" });
      });

    return () => {
      active = false;
    };
  }, [authorizedRequest, refreshKey]);

  useEffect(() => {
    let active = true;

    getPharmacyUserStatistics(authorizedRequest)
      .then((response) => {
        if (!active) return;
        const count = response.data?.signedInToday;
        if (!Number.isInteger(count) || count < 0) {
          throw new Error("The API returned an invalid user statistic.");
        }
        setSignedInToday(count);
        setSignedInTodayError(false);
      })
      .catch(() => {
        if (active) {
          setSignedInToday(null);
          setSignedInTodayError(true);
        }
      })
      .finally(() => {
        if (active) setSignedInTodayLoadedKey(refreshKey);
      });

    return () => {
      active = false;
    };
  }, [authorizedRequest, refreshKey]);

  const closeForm = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData(emptyForm);
    setErrors({});
    setFormError("");
  };

  const openAdd = () => {
    setEditingUser(null);
    setFormData(emptyForm);
    setErrors({});
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (selectedUser) => {
    setEditingUser(selectedUser);
    setFormData({
      name: selectedUser.name,
      email: selectedUser.email,
      password: "",
      roleCode: selectedUser.roleCode,
      status: selectedUser.status,
    });
    setErrors({});
    setFormError("");
    setShowForm(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!formData.name.trim()) nextErrors.name = "Full name is required.";
    if (!formData.email.trim()) nextErrors.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!formData.roleCode) nextErrors.roleCode = "Please select one role.";
    if (!editingUser && formData.password.length < 8) {
      nextErrors.password = "Initial password must contain at least 8 characters.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setNotice(null);
    if (!validateForm()) return;

    setFormLoading(true);
    let createdUserId = null;
    let serverChanged = false;
    try {
      if (!editingUser) {
        const response = await authorizedRequest("/api/v1/users", {
          method: "POST",
          body: {
            email: formData.email.trim().toLowerCase(),
            displayName: formData.name.trim(),
            password: formData.password,
            roleCodes: [formData.roleCode],
          },
        });
        createdUserId = String(response.data.id);
        serverChanged = true;

        if (formData.status === "Inactive") {
          await authorizedRequest(`/api/v1/users/${createdUserId}/deactivate`, { method: "PATCH" });
        }
      } else {
        const userId = editingUser.id;
        const updates = {};
        if (formData.name.trim() !== editingUser.name) updates.displayName = formData.name.trim();
        if (formData.email.trim().toLowerCase() !== editingUser.email.toLowerCase()) {
          updates.email = formData.email.trim().toLowerCase();
        }

        if (Object.keys(updates).length) {
          await authorizedRequest(`/api/v1/users/${userId}`, { method: "PUT", body: updates });
          serverChanged = true;
        }
        if (formData.roleCode !== editingUser.roleCode) {
          await authorizedRequest(`/api/v1/users/${userId}/roles`, {
            method: "PUT",
            body: { roleCodes: [formData.roleCode] },
          });
          serverChanged = true;
        }
        if (formData.status !== editingUser.status) {
          const action = formData.status === "Active" ? "activate" : "deactivate";
          await authorizedRequest(`/api/v1/users/${userId}/${action}`, { method: "PATCH" });
          serverChanged = true;
        }
      }

      setNotice({
        type: "success",
        message: editingUser ? "User account updated successfully." : "User account created successfully.",
      });
      if (!editingUser) setCurrentPage(1);
      setRefreshKey((value) => value + 1);
      closeForm();
    } catch (error) {
      const backendErrors = mapBackendFieldErrors(error);
      setErrors((previous) => ({ ...previous, ...backendErrors }));
      setFormError(getErrorMessage(error, "Could not save the user account."));

      if (createdUserId || serverChanged) {
        setRefreshKey((value) => value + 1);
        if (createdUserId) closeForm();
      }
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUserDeletion = async () => {
    if (!pendingDeleteUser || deleteLoading) return;
    setDeleteLoading(true);
    setDeleteError("");
    setNotice(null);

    try {
      await deletePharmacyUser(pendingDeleteUser.id, authorizedRequest);
      setPendingDeleteUser(null);
      setNotice({ type: "success", message: "User permanently deleted successfully." });
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setDeleteError(getErrorMessage(error, "Could not permanently delete this user."));
    } finally {
      setDeleteLoading(false);
    }
  };

  const updateForm = (key) => (value) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: "" }));
    setFormError("");
  };

  const columns = [
    { key: "id", label: "System ID", cellClassName: "font-medium" },
    {
      key: "name",
      label: "Full Name & Email",
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-medium text-primary">
            {row.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-body-text">{row.name}</p>
            <p className="text-xs text-muted">{row.email || "—"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (row) => <StatusBadge status="info" label={row.role} showDot={false} />,
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status.toLowerCase()} />,
    },
    { key: "lastLogin", label: "Last Login" },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (row) => (
        <div className="flex justify-center gap-2">
          <ActionButton action="edit" label={`Edit ${row.name}`} onClick={() => openEdit(row)} />
          <ActionButton
            action="delete"
            label={`Permanently delete ${row.name}`}
            disabled={deleteLoading}
            loading={deleteLoading && pendingDeleteUser?.id === row.id}
            onClick={() => { setDeleteError(""); setPendingDeleteUser(row); }}
          />
        </div>
      ),
    },
  ];

  const roleOptions = roles.map((role) => ({ value: role.code, label: role.name }));
  const hasFilters = Boolean(search.trim() || roleFilter || statusFilter !== "all");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-body-text">User & Role Management</h1>
          <p className="mt-1 text-sm text-muted">Create, manage user accounts and assign roles</p>
        </div>
        <Button icon={<Plus />} onClick={openAdd}>Add User</Button>
      </div>

      {notice && <Feedback type={notice.type} message={notice.message} onClose={() => setNotice(null)} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Users" value={stats.total} description="All accounts" icon={Users} color="blue" className="h-30" />
        <StatCard title="Active Users" value={stats.active} description="Can sign in" icon={UserRoundCheck} color="green" className="h-30" />
        <StatCard title="Inactive Users" value={stats.inactive} description="Deactivated accounts" icon={UserRoundX} color="red" className="h-30" />
        <StatCard
          title="Signed In Today"
          value={signedInTodayLoading
            ? "Loading…"
            : signedInTodayError
              ? "Unavailable"
              : signedInToday}
          description="Based on last login"
          icon={UserRound}
          color="yellow"
          className="h-30"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-divider p-6 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="w-full sm:w-[340px] sm:flex-none">
            <SearchBar
              value={search}
              onChange={(value) => { setSearch(value); setCurrentPage(1); }}
              placeholder="Search by ID, name or email"
              label="Search users"
            />
          </div>
          <div className="w-full sm:w-[220px] sm:flex-none">
            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(value) => { setRoleFilter(value); setCurrentPage(1); }}
              options={[{ value: "", label: "All Roles" }, ...roleOptions]}
            />
          </div>
          <div className="w-full sm:w-[180px] sm:flex-none">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(value) => { setStatusFilter(value); setCurrentPage(1); }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "true", label: "Active" },
                { value: "false", label: "Inactive" },
              ]}
            />
          </div>
        </div>

        {pageError && (
          <div className="p-5">
            <Feedback type="error" message={pageError} />
            <Button variant="secondary" className="mt-3" onClick={() => setRefreshKey((value) => value + 1)}>Retry</Button>
          </div>
        )}
        {!pageError && (
          <Table
            columns={columns}
            data={users}
            rowKey="id"
            loading={loadingUsers}
            emptyVariant={hasFilters ? "no-results" : "no-data"}
            emptyTitle={hasFilters ? "No matching users found" : "No users available"}
            emptyDescription={hasFilters ? "Try changing your search or filters." : "There are no user accounts to display."}
            className="rounded-none border-0"
          />
        )}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalUsers}
          itemsPerPage={USERS_PER_PAGE}
          className="border-t-0 px-6 pb-6"
        />
      </section>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget && !formLoading) closeForm(); }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="user-form-title" className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            <header className="flex items-center justify-between border-b border-divider px-6 py-4">
              <div>
                <h2 id="user-form-title" className="text-page-title font-semibold text-body-text">{editingUser ? "Edit User" : "Add New User"}</h2>
                <p className="mt-1 text-sm text-muted">{editingUser ? "Edit system user account." : "Create a new system user account."}</p>
              </div>
              <button type="button" onClick={closeForm} disabled={formLoading} aria-label="Close modal" className="rounded-md p-1.5 text-muted hover:bg-app-background disabled:opacity-50">
                <X size={20} />
              </button>
            </header>

            <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {formError && <Feedback type="error" message={formError} />}
                {roleError && <Feedback type="error" message={roleError} />}
                <InputField label="Full Name" required value={formData.name} onChange={updateForm("name")} placeholder="Enter full name" error={errors.name} />
                <InputField label="Email" type="email" required value={formData.email} onChange={updateForm("email")} placeholder="medipharm@example.com" error={errors.email} />
                {!editingUser && <InputField label="Initial Password" type="password" required minLength={8} value={formData.password} onChange={updateForm("password")} placeholder="Enter initial password" error={errors.password} autoComplete="new-password" />}
                <Select
                  label="Role"
                  required
                  value={formData.roleCode}
                  onChange={updateForm("roleCode")}
                  placeholder={loadingRoles ? "Loading roles..." : "Select one role"}
                  options={roleOptions}
                  error={errors.roleCode}
                  disabled={loadingRoles || roles.length === 0 || formLoading}
                  helperText="Each account has exactly one assigned role."
                />
                <Toggle
                  label="Active user"
                  description={formData.status}
                  checked={formData.status === "Active"}
                  disabled={formLoading}
                  onChange={(checked) => updateForm("status")(checked ? "Active" : "Inactive")}
                />
              </div>

              <footer className="flex justify-end gap-3 border-t border-divider px-6 py-4">
                <Button type="button" variant="secondary" onClick={closeForm} disabled={formLoading}>Cancel</Button>
                <Button type="submit" loading={formLoading} loadingText={editingUser ? "Saving..." : "Creating..."}>
                  {editingUser ? "Save Changes" : "Create User"}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(pendingDeleteUser)}
        onClose={() => {
          if (!deleteLoading) {
            setPendingDeleteUser(null);
            setDeleteError("");
          }
        }}
        onConfirm={confirmUserDeletion}
        loading={deleteLoading}
        title="Permanently Delete User?"
        message={pendingDeleteUser
          ? `${deleteError ? `${deleteError} ` : ""}Permanently delete ${pendingDeleteUser.name} (${pendingDeleteUser.email})? This action cannot be undone. Deletion will be blocked if protected pharmacy or audit records reference this account.`
          : "This action cannot be undone."}
        confirmText="Delete User Permanently"
        variant="danger"
      />
    </div>
  );
}
