import { useEffect, useRef } from "react";
import PropTypes from "prop-types";

export default function DialogOverlay({ className, children, label, onClick }) {
  const dialog = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    const close = dialog.current.querySelector("button");
    if (close?.textContent.trim() === "✕") close.setAttribute("aria-label", "بستن");
    (close || dialog.current).focus();
    return () => { if (opener?.isConnected) opener.focus(); };
  }, []);
  function handleKeys(event) {
    if (event.defaultPrevented) return;
    const root = dialog.current;
    if (event.key === "Escape") {
      event.preventDefault();
      root.querySelector("button")?.click();
    }
    if (event.key !== "Tab") return;
    const items = [...root.querySelectorAll("button,textarea,input,select,a[href],[tabindex]")]
      .filter(node => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length);
    const first = items[0], last = items.at(-1);
    if (!first || (event.shiftKey ? event.target === first : event.target === last) || !items.includes(event.target)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }
  return <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
    className={className} onKeyDown={handleKeys} onClick={onClick}>{children}</div>;
}
DialogOverlay.propTypes = { label: PropTypes.string.isRequired, className: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired, onClick: PropTypes.func };

