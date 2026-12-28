export function serializeEmployee(employee) {
  return {
    id: employee.id,
    firstName: employee.firstName,
    lastName: employee.lastName,
    fullName: `${employee.firstName} ${employee.lastName}`,
    email: employee.email,
    phone: employee.phone,
    status: employee.status,
    role: employee.role.name,
    roleId: employee.roleId,
    createdAt: employee.createdAt,
    updatedAt: employee.updatedAt,
  };
}
