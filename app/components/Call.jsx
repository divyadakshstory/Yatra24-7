"use client";
import { useState, useRef, useId, useEffect } from "react";
import { Phone, ChevronDown, MessageCircle, X } from "lucide-react";
import { lines, business } from "../rides.mjs";

export default function Call({ lang = 0, compact = false, onOpen }) {
  const [open, setOpen] = useState(false);
  const region = useRef(null);
  const trigger = useRef(null);
  const id = useId();
  const t = (en, hi) => (lang ? hi : en);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!region.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={region} className="callbox">
      <button
        type="button"
        className={"call" + (compact ? " compact" : "")}
        ref={trigger}
        aria-label={t("Call us", "कॉल करें")}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}
      >
        <Phone size={18} strokeWidth={2.4} />
        <span>{t("Call us", "कॉल करें")}</span>
        <ChevronDown size={16} className={open ? "rotated" : ""} />
      </button>
      <div
        id={id}
        hidden={!open}
        className="call-panel"
        role="region"
        aria-label={t("Booking desk", "बुकिंग के लिए कॉल करें")}
      >
        <div>
          <strong>{t("Call Yatra 24-7", "Yatra 24-7 को कॉल करें")}</strong>
          <button
            type="button"
            aria-label={t("Close contacts", "नंबर सूची बंद करें")}
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        {lines.map((line) => (
          <a key={line.phone} href={"tel:+" + line.phone}>
            <Phone size={17} />
            +91 {line.label}
          </a>
        ))}
        <a
          href={"https://wa.me/" + business.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={19} />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
