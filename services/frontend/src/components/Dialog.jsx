import { useLayoutEffect, useRef } from "react";

// The browser handles tab order, Escape, background inertness and focus restoration.
export default function Dialog({ className, label, onClose, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      className={className}
      ref={ref}
      aria-label={label}
      onCancel={onClose}
      onClick={event => {
        if (event.target !== ref.current) return;
        const { left, right, top, bottom } = ref.current.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
