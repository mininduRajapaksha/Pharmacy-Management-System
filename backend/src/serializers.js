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

export function serializeMedicine(medicine) {
  const stockQuantity = medicine.batches?.reduce((total, batch) => total + batch.quantity, 0) ?? 0;
  return {
    id: medicine.id,
    name: medicine.name,
    genericName: medicine.genericName,
    code: medicine.code,
    sku: medicine.sku,
    manufacturer: medicine.manufacturer,
    description: medicine.description,
    sellingPrice: Number(medicine.sellingPrice),
    reorderLevel: medicine.reorderLevel,
    isActive: medicine.isActive,
    requiresPrescription: medicine.requiresPrescription,
    category: medicine.category,
    stockQuantity,
    stockAvailable: stockQuantity > 0,
    createdAt: medicine.createdAt,
    updatedAt: medicine.updatedAt,
  };
}
