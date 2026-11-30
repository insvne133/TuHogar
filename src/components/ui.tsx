import { useEffect, useRef, type ReactNode } from 'react';

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ icon, img, children }: { icon: string; img?: string; children: ReactNode }) {
  return (
    <div className="empty">
      {img ? <img src={img} alt="" width={160} height={160} loading="lazy" decoding="async" /> : <span aria-hidden="true">{icon}</span>}
      <p>{children}</p>
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="error" role="alert">
      {children}
    </p>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`chip${active ? ' active' : ''}`} aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}

/** Finestra modale accessibile basata su <dialog>. */
export function Modal({ open, title, onClose, closeLabel, children }: { open: boolean; title: string; onClose: () => void; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal mette il cursore sulla ✕: lo sposto sul primo campo del modulo.
      d.querySelector<HTMLElement>('.modal-body input, .modal-body textarea, .modal-body select')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onCancel={onClose} aria-label={title}>
      <div className="modal-head">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
          ✕
        </button>
      </div>
      <div className="modal-body">{open && children}</div>
    </dialog>
  );
}

export function Avatar({ name, hue }: { name: string; hue: number }) {
  return (
    <span className="avatar" style={{ background: `hsl(${hue} 60% 45%)` }} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
