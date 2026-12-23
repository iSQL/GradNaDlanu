import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Modal preko nativnog <dialog>: top layer izlazi iz clip-path-a sticky filtera,
 * a fokus i Escape rešava pregledač. Montira se samo dok je otvoren.
 */
export function BoDialog({
  label,
  className = '',
  onClose,
  children,
}: {
  label: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const prev = document.activeElement;
    if (ref.current && !ref.current.open) ref.current.showModal();
    return () => {
      if (prev instanceof HTMLElement) prev.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`bo-dialog ${className}`}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="bo-dialog-inner">{children}</div>
    </dialog>
  );
}
