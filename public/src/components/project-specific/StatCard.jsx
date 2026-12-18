const colorStyles = {
  blue: "bg-primary-light text-primary",
  green: "bg-green-50 text-success",
  red: "bg-danger-light text-danger",
  yellow: "bg-amber-50 text-amber-600",
  neutral: "bg-table-header text-body-text",
};

/**
 * Standard KPI card aligned with the MediPharm design specification:
 * White background, #E2E8F0 border, 10px radius, 20px padding.
 */
export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "blue",
  className = "",
}) {
  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-[10px] border border-divider bg-white p-[20px] ${className}`}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-muted">{title}</p>
        <p className="mt-2 text-[24px] leading-8 font-semibold text-body-text">
          {value}
        </p>
        {description && (
          <p className="mt-1 text-[12px] text-muted">{description}</p>
        )}
      </div>

      {Icon && (
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
            colorStyles[color] || colorStyles.blue
          }`}
        >
          <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
