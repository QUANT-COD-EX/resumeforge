import React, { useEffect, useRef } from 'react'

export default function Modal({ children, onClose, title }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={onClose} className="modal-backdrop">
      {children}
    </dialog>
  )
}
