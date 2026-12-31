"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatedLoginDemo } from "./AnimatedLoginDemo";
import "./dialog.css";

export function AnimatedLoginDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => { if (element.open) element.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  const close = () => {
    // Close before unmounting so the browser restores focus to the triggering card.
    if (dialog.current?.open) dialog.current.close();
    onClose();
  };
  return createPortal(<dialog ref={dialog} className="animated-login-dialog" aria-label="Animated login visual demo" onCancel={e => {e.preventDefault(); close();}} onClick={e => {if (e.target === e.currentTarget) close();}}>
    <button type="button" className="animated-login-close" aria-label="Close animated login demo" onClick={close}>×</button>
    <AnimatedLoginDemo />
  </dialog>, document.body);
}
