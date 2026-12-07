import { useEffect, useId, useRef } from 'react';

/** Accessible modal built on the native <dialog> element (focus trap, Esc to close). */
export default function Modal({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => { if (busy) e.preventDefault(); }}
      onClose={onClose}
      onMouseDown={(e) => { if (e.target === ref.current && !busy) ref.current.close(); }}
    >
      <div className="modal-body">
        <h2 id={titleId} className="modal-title">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
