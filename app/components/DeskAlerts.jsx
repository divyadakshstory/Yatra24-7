"use client";
import { useState, useEffect } from "react";
import { Bell, BellRing, X } from "lucide-react";
import { api } from "../checkout.mjs";

function applicationKey(s) {
  return Uint8Array.from(
    atob(
      s
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(Math.ceil(s.length / 4) * 4, "="),
    ),
    (c) => c.charCodeAt(0),
  );
}
async function registration() {
  const reg = await navigator.serviceWorker.register("/yatra-alerts.js", {
    scope: "/desk",
  });
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  if (!worker) throw Error("registration");
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("registration")), 12000);
    function ready() {
      if (worker.state === "activated" || worker.state === "redundant") {
        clearTimeout(timer);
        worker.removeEventListener("statechange", ready);
        worker.state === "activated"
          ? resolve()
          : reject(Error("registration"));
      }
    }
    worker.addEventListener("statechange", ready);
    ready();
  });
  return reg;
}
export default function DeskAlerts({ config, secret, notice, clear }) {
  const [check, updateCheck] = useState("");
  const label = {
    verified:
      "Sender and Utility template verified. Delivery has not been tested.",
    sender_mismatch:
      "The connected Meta number does not match 8603998990. Sending is blocked.",
    failed:
      "Could not verify this number. Check the phone ID and token permissions.",
    not_configured:
      "Connect the sender and set the approved template on the server.",
    checking: "Checking the sender and template with Meta…",
    pending: "Template is in review. Booking and cancellation alerts stay off.",
    missing: "The sender’s account does not contain yatra_booking_alert.",
    rejected:
      "Meta rejected the template. Review the reason in WhatsApp Manager.",
    format: "The template needs six numbered body variables.",
    category: "The approved template must be a Utility template.",
    language: "Check the English template language in WhatsApp Manager.",
  };
  async function verify() {
    updateCheck("checking");
    try {
      const res = await api("check-sender", { secret });
      updateCheck(res.sender);
    } catch {
      updateCheck("failed");
    }
  }

  const [status, setStatus] = useState("checking");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const enabled = status === "on";
  const key = config.pushKey;
  useEffect(() => {
    let active = true;
    async function check() {
      if (!key) return "setup";
      if (window.self !== window.top) return "embedded";
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      )
        return "unsupported";
      if (Notification.permission === "denied") return "blocked";
      const reg = await navigator.serviceWorker.getRegistration("/desk");
      const sub = await reg?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        const r = await api("subscription", { secret, endpoint: sub.endpoint });
        if (r.subscribed) return "on";
      }
      return "off";
    }
    check()
      .then((s) => {
        if (active) setStatus(s);
      })
      .catch(() => {
        if (active) setStatus("off");
      });
    return () => {
      active = false;
    };
  }, [key, secret]);
  async function change(test = false) {
    setBusy(true);
    setFeedback("");
    try {
      if (!enabled) {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setStatus(permission === "denied" ? "blocked" : "off");
          return;
        }
      }
      const reg = await registration();
      let sub = await reg.pushManager.getSubscription();
      if (!enabled) {
        if (!sub)
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: applicationKey(key),
          });
        await api("subscribe", { secret, ...sub.toJSON() });
        setStatus("on");
      } else if (!sub) {
        setStatus("off");
      } else if (test) {
        const res = await api("test-push", { secret, endpoint: sub.endpoint });
        if (
          !res.subscribed &&
          res.result !== "accepted" &&
          res.result !== "failed"
        )
          setStatus("off");
        setFeedback(
          res.result === "accepted"
            ? "Test sent. Check this device for the notification."
            : "Test could not be sent. Check this device’s notification settings.",
        );
      } else {
        await api("unsubscribe", { secret, endpoint: sub.endpoint });
        setStatus("off");
        await sub.unsubscribe();
      }
    } catch {
      setFeedback(
        "Could not update alerts. Open the desk in a separate browser tab, allow notifications and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const info = {
    checking: "Checking this device…",
    embedded:
      "Open the desk in a separate tab to enable alerts on this device.",
    on: "Booking and cancellation alerts are enabled on this device.",
    off: "Get a notification on this device for each new booking and cancellation.",
    setup:
      "Browser push keys are missing. The desk still updates automatically.",
    blocked: "Allow notifications in site settings, then reload the desk.",
    unsupported:
      "Use a browser that supports push. On iPhone, add this site to the Home Screen and open it there.",
  };
  return (
    <>
      <section className="desk-alerts paper">
        <div className="bell">
          {enabled ? <BellRing size={22} /> : <Bell size={22} />}
        </div>
        <div>
          <h2>Booking alerts</h2>
          <p>{info[status]}</p>
          <small>
            WhatsApp · +91 8603998990 → +91 6299055745 ·{" "}
            {config.whatsappReady
              ? "Alerts enabled, subject to Meta approval"
              : "Alerts off"}
          </small>
          <div className="sender-check">
            <a
              className="ink"
              href="https://developers.facebook.com/apps/"
              rel="noopener noreferrer"
              target="_blank"
            >
              Meta setup
            </a>
            <button
              type="button"
              className="ink"
              onClick={verify}
              disabled={check === "checking"}
            >
              Check sender &amp; template
            </button>
            {check && (
              <p role="status">
                {label[check] ||
                  "Template unavailable. Check WhatsApp Manager."}
              </p>
            )}
          </div>
          {feedback && (
            <p role="status" className="feedback">
              {feedback}
            </p>
          )}
        </div>
        <div className="desk-buttons">
          {status === "embedded" && (
            <a href="/desk" target="_blank" rel="noopener noreferrer">
              Open desk ↗
            </a>
          )}
          {enabled && (
            <button disabled={busy} onClick={() => change(true)}>
              Test alert
            </button>
          )}
          {(enabled || status === "off") && (
            <button
              className={enabled ? "quiet" : ""}
              disabled={busy}
              onClick={() => change()}
            >
              {busy ? "Please wait…" : enabled ? "Turn off" : "Enable alerts"}
            </button>
          )}
        </div>
      </section>
      {notice && (
        <div role="status" className="notice-desk">
          <BellRing size={20} />
          <span>{notice}</span>
          <button aria-label="Dismiss update" onClick={clear}>
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}
