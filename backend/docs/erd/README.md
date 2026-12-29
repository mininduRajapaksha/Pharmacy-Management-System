# MediPharm ERD Diagrams

These BE-25 diagrams are derived from the latest [Pharmacy Database Design Proposal](../BE-25-BE-28-Pharmacy-Database-Design.md) and reflect its current entity catalogue. Database implementation remains a separate approval step.

## Diagrams

1. [User Management](01-user-management.md) — users, roles, assignments, employee/customer account links, session/recovery support, and audit actor link.
2. [Medicine and Inventory Management](02-medicine-inventory-management.md) — medicine catalogue, batches, operational stock, alerts, adjustments, and stock movement source links.
3. [Supplier and Purchase Management](03-supplier-purchase-management.md) — suppliers, purchase orders and lines, status history, receipts, received batches, and actual costs.
4. [Prescription Management](04-prescription-management.md) — customers, prescriptions, documents, prescribed items, and dispensing links into sales.
5. [Sales and Payment Management](05-sales-payment-management.md) — sales, items, batch allocation, payment records, and stock deduction.
6. [Sales Returns and Refunds](06-sales-returns-refunds.md) — original sale allocation, returns, disposition-linked stock movement, and refunds.
7. [Combined Overview](07-combined-overview.md) — main module relationships in the single-pharmacy baseline.

## Notation and scope

- `PK` marks the primary key; `FK` marks a foreign key; `UK` marks a unique natural key. The latest proposal uses `BIGINT UNSIGNED` surrogate IDs unless a composite key is shown.
- Crow's-foot ends show cardinality: `||` is exactly one; `o|` is zero or one; `o{` is zero or many. For editable draft headers, child rows are shown as optional-many; services require the appropriate lines before posting/completion.
- Optional user/customer and user/employee account links are one-to-one. `user_roles` resolves the many-to-many user/role relationship.
- The baseline has one pharmacy and does not include `pharmacy_branches` or branch foreign keys. Multi-branch support is a future extension under SRS NFR-029 and needs PM approval.
- Boundary entities are repeated in module diagrams when needed to show a real FK crossing module boundaries. A boundary entity may show only its keys/fields relevant to that module; its full attributes are in the owning module diagram. These are not additional entities.
- Stock movements must reference exactly one receipt item, sale batch allocation, sales return item, or stock adjustment item. Each source FK is independently unique to prevent duplicate posting.
- Batch actual acquisition cost is stored by receipt line in `goods_receipt_items.actual_unit_cost`; batch-level valuation depends on the costing policy still awaiting approval.
- Prescription remaining quantities are derived from completed, non-void sale items and checked under a transaction lock; no mutable remaining-quantity column is proposed.

## Exclusions

These files document the proposed ERD only. They do not modify `schema.prisma`, generate migrations, create database records, or represent backend implementation status. No entities or relationships are added beyond the latest proposal; repeated boundary entities only make cross-module FKs readable.

## Validation

The seven diagram files each contain one fenced `erDiagram` block, all relationship endpoints are declared in that block, and catalogue FKs represented in a module diagram have corresponding relationship lines. Cardinalities were checked against required versus nullable FKs and unique account links; `user_roles` models the many-to-many role assignment. The four stock-movement source relationships are optional individually and are constrained by the proposal to exactly one populated source FK per movement. The PO-to-receipt label is `has_receipts` in both the module and combined diagrams.

A Mermaid CLI/package is not installed in this workspace, so a browser/CLI render could not be run here. The source was checked for ER block structure and declared relationship endpoints, but visual rendering still needs a Mermaid-enabled Markdown preview.
