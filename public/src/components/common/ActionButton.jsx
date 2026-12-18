import '@fontsource-variable/inter'
import { CircleCheck, Download, Eye, LoaderCircle, PackageCheck, Pencil, Power, Send, ShoppingBag, Trash2, X } from 'lucide-react'

const neutralActionStyle = 'bg-app-background text-primary enabled:hover:bg-primary-light'
const dangerActionStyle = 'bg-danger-light text-danger enabled:hover:bg-danger-hover-light'

const actions = {
  view: { icon: Eye, label: 'View', style: neutralActionStyle },
  edit: { icon: Pencil, label: 'Edit', style: neutralActionStyle },
  delete: { icon: Trash2, label: 'Delete', style: dangerActionStyle },
  download: { icon: Download, label: 'Download', style: neutralActionStyle },
  history: { icon: ShoppingBag, label: 'View history', style: neutralActionStyle },
  toggle: { icon: Power, label: 'Change status', style: neutralActionStyle },
  submit: { icon: Send, label: 'Submit', style: neutralActionStyle },
  approve: { icon: CircleCheck, label: 'Approve', style: neutralActionStyle },
  receive: { icon: PackageCheck, label: 'Receive', style: neutralActionStyle },
  cancel: { icon: X, label: 'Cancel', style: dangerActionStyle },
  remove: { icon: Trash2, label: 'Remove', style: dangerActionStyle },
  dismiss: { icon: X, label: 'Dismiss', style: neutralActionStyle },
}

/** Compact record-level action; label should identify the record when possible. */
export default function ActionButton({
  action = 'view',
  label,
  onClick,
  disabled = false,
  loading = false,
  className = '',
  ...buttonProps
}) {
  const { icon: Icon, label: defaultLabel, style } = actions[action] ?? actions.view
  const accessibleLabel = label || defaultLabel

  return (
    <button
      {...buttonProps}
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[6px] [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 ${style} ${className}`}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      ) : (
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
      )}
    </button>
  )
}
