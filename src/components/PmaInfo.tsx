import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Info, X } from 'lucide-react'

const PMA_DESCRIPTION =
  'Product Manager Accelerator (PM Accelerator) helps aspiring and current product managers build real-world product, technical, and leadership skills through hands-on projects and mentorship.'

const PMA_LINKEDIN_URL = 'https://www.linkedin.com/school/pmaccelerator/'
const CANDIDATE_NAME = 'Adithya S Nayak'

interface PmaInfoProps {
  className?: string
}

export function PmaInfo({ className }: PmaInfoProps) {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className ? `pma-info-btn ${className}` : 'pma-info-btn'}
        onClick={() => setOpen(true)}
        aria-label="About PM Accelerator"
        title="About PM Accelerator"
      >
        <Info size={16} aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className="pma-dialog"
        aria-labelledby="pma-dialog-title"
        onClose={handleClose}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            handleClose()
          }
        }}
      >
        <div className="pma-dialog-card">
          <div className="pma-dialog-header">
            <h2 id="pma-dialog-title">PM Accelerator</h2>
            <button
              type="button"
              className="pma-dialog-close"
              onClick={handleClose}
              aria-label="Close PM Accelerator information"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <p className="pma-dialog-body">{PMA_DESCRIPTION}</p>

          <div className="pma-dialog-meta">
            <div>
              <span className="pma-dialog-label">Candidate</span>
              <strong>{CANDIDATE_NAME}</strong>
            </div>
          </div>

          <div className="pma-dialog-actions">
            <a
              href={PMA_LINKEDIN_URL}
              target="_blank"
              rel="noreferrer"
              className="pma-dialog-link"
            >
              <span>PM Accelerator on LinkedIn</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="pma-dialog-done"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
