"use client";

import { startBooking } from "../checkout.mjs";
import { useState, useId, useRef, useEffect } from "react";
import {
  ArrowLeftRight,
  Search,
  Route,
  Repeat2,
  PlaneTakeoff,
  TrainFront,
  CalendarDays,
  Clock3,
  CircleDot,
  MapPin,
  MessageCircle,
  Timer,
  Undo2,
  Phone,
} from "lucide-react";
import {
  business,
  cars,
  modes,
  isTransfer,
  switchMode,
  places,
  clean,
  indiaDay,
  validateTrip,
  placeName,
  dateText,
  timeText,
  enquiry,
} from "../rides.mjs";

const tripIcons = {
  one: Route,
  round: Repeat2,
  local: Timer,
  airport: PlaneTakeoff,
  railway: TrainFront,
};
function Place({
  id,
  label,
  value,
  onChange,
  lang,
  icon: Icon,
  invalid,
  terminal,
}) {
  const list = useId();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const [query, setQuery] = useState("");
  const items = places
    .filter(
      ([en]) =>
        !terminal ||
        (terminal === "airport"
          ? en.endsWith(" Airport")
          : en.endsWith(" Junction")),
    )
    .filter((p) => p.some((n) => clean(n).includes(clean(query))))
    .slice(0, 6);
  const visible = open && items.length > 0;
  function select(p) {
    onChange(p[lang]);
    setIndex(-1);
    setOpen(false);
  }
  function onKey(e) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "Enter" && visible && items[index]) {
      e.preventDefault();
      select(items[index]);
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || !items.length) return;
    e.preventDefault();
    setOpen(true);
    setIndex((i) =>
      e.key === "ArrowDown"
        ? (i + 1) % items.length
        : i < 1
          ? items.length - 1
          : i - 1,
    );
  }
  return (
    <div className="location">
      <label className="field" htmlFor={id}>
        <Icon size={23} />
        <span>
          {label}
          <input
            id={id}
            required
            maxLength={120}
            autoComplete="off"
            value={
              places.some(([en]) => en === value)
                ? placeName(value, lang)
                : value
            }
            aria-invalid={invalid}
            aria-describedby={invalid ? "trip-error" : undefined}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={visible}
            aria-controls={visible ? list : undefined}
            aria-activedescendant={
              visible && index >= 0 ? list + index : undefined
            }
            placeholder={
              lang
                ? "जगह लिखें"
                : id === "to"
                  ? "Enter destination"
                  : "Enter pickup"
            }
            onFocus={(e) => {
              e.target.select();
              setQuery("");
              setIndex(-1);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKey}
            onChange={(e) => {
              setIndex(-1);
              onChange(e.target.value);
              setQuery(e.target.value);
              setOpen(true);
            }}
          />
        </span>
      </label>
      {visible && (
        <div className="choices" role="listbox" id={list} aria-label={label}>
          {items.map((p, i) => (
            <div
              id={list + i}
              role="option"
              aria-selected={i === index}
              key={p[0]}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(p)}
            >
              <MapPin size={17} />
              {p[lang]}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Picker({
  id,
  type = "date",
  label,
  min,
  optional = false,
  value,
  onChange,
  lang,
  invalid,
}) {
  const Icon = type === "time" ? Clock3 : id === "back" ? Undo2 : CalendarDays;
  const prompt =
    type === "time"
      ? lang
        ? "समय चुनें"
        : "Select time"
      : lang
        ? "तारीख चुनें"
        : "Select date";
  return (
    <label className="field picker">
      <Icon size={22} />
      <span>
        {label}
        <b aria-hidden="true">
          {value
            ? type === "time"
              ? timeText(value)
              : dateText(value, lang)
            : prompt}
        </b>
      </span>
      <input
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={invalid ? "trip-error" : undefined}
        id={id}
        type={type}
        required={!optional}
        min={min}
        value={value}
        onClick={(e) => {
          try {
            e.target.showPicker?.();
          } catch {
            /* Native controls remain available. */
          }
        }}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export default function Booking({ trip, setTrip, lang }) {
  const t = (en, hi) => (lang ? hi : en);
  const [err, setErr] = useState(null);
  const [today, setToday] = useState("");
  const patch = (fields) => {
    setErr(null);
    setTrip((old) => ({ ...old, ...fields }));
  };
  useEffect(() => {
    const checkDay = () => setToday(indiaDay());
    checkDay();
    window.addEventListener("focus", checkDay);
    const refresh = setInterval(checkDay, 60000);
    return () => {
      window.removeEventListener("focus", checkDay);
      clearInterval(refresh);
    };
  }, []);
  useEffect(() => {
    setErr(null);
  }, [trip.mode, trip.car, trip.from, trip.to]);
  const field = (id) => ({
    id,
    lang,
    value: trip[id],
    invalid: err?.[0] === id,
    onChange: (s) => patch({ [id]: s }),
  });
  const local = trip.mode === "local";
  const round = trip.mode === "round";
  const transfer = isTransfer(trip.mode);
  const terminalName =
    trip.mode === "airport" ? t("Airport", "एयरपोर्ट") : t("Station", "स्टेशन");
  const swap = () =>
    patch({
      from: trip.to,
      to: trip.from,
      ...(transfer && { drop: !trip.drop }),
    });
  const tabKeys = (event, mode) => {
    const keys = Object.keys(modes);
    const index = keys.indexOf(mode);
    const next = {
      ArrowRight: (index + 1) % keys.length,
      ArrowLeft: (index + keys.length - 1) % keys.length,
      Home: 0,
      End: keys.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    document.getElementById("trip-tab-" + keys[next])?.focus();
    setTrip((s) => switchMode(s, keys[next], lang));
  };
  const rentalLink = useRef(null);
  function check() {
    setToday(indiaDay());
    const error = validateTrip(trip);
    setErr(error);
    if (!error) return true;
    requestAnimationFrame(() => document.getElementById(error[0])?.focus());
    return false;
  }
  function submit(e) {
    e.preventDefault();
    if (!check()) return;
    if (local) {
      rentalLink.current?.click();
      return;
    }
    try {
      startBooking(trip, lang);
    } catch {
      setErr([
        "storage",
        "Allow site storage to open your booking or call our team.",
        "बुकिंग खोलने के लिए साइट स्टोरेज चालू करें या हमें कॉल करें।",
      ]);
    }
  }
  return (
    <div id="book" className="bookbox">
      <form
        noValidate
        onSubmit={submit}
        aria-label={t("Plan a ride", "सफ़र की जानकारी")}
      >
        <div className="trip-toolbar">
          <div
            className="tabs"
            role="tablist"
            aria-label={t("Trip type", "यात्रा का प्रकार")}
          >
            {Object.entries(modes).map(([mode, labels]) => {
              const Icon = tripIcons[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  id={"trip-tab-" + mode}
                  role="tab"
                  aria-selected={trip.mode === mode}
                  tabIndex={trip.mode === mode ? 0 : -1}
                  aria-controls="trip-panel"
                  onKeyDown={(event) => tabKeys(event, mode)}
                  onClick={() => setTrip((s) => switchMode(s, mode, lang))}
                >
                  <Icon size={23} strokeWidth={2.1} aria-hidden="true" />
                  <span>{labels[lang]}</span>
                </button>
              );
            })}
          </div>
          {!local && (
            <div
              className="pickup-shortcuts"
              role="group"
              aria-label={t("Quick pickup date", "पिकअप की तारीख चुनें")}
            >
              <span>{t("Pickup", "पिकअप")}</span>
              {[0, 1].map((n) => {
                const date = today
                  ? indiaDay(
                      Date.parse(today + "T00:00:00+05:30") + n * 86400000,
                    )
                  : "";
                return (
                  <button
                    type="button"
                    key={n}
                    aria-pressed={!!date && trip.date === date}
                    onClick={() => {
                      const next = indiaDay(Date.now() + n * 86400000);
                      patch({
                        date: next,
                        ...(trip.back && trip.back < next ? { back: "" } : {}),
                      });
                    }}
                  >
                    {n ? t("Tomorrow", "कल") : t("Today", "आज")}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div
          role="tabpanel"
          id="trip-panel"
          aria-labelledby={"trip-tab-" + trip.mode}
        >
          {transfer && (
            <div className="transfer-options">
              <div
                role="group"
                aria-label={t("Transfer direction", "यात्रा की दिशा")}
              >
                {[false, true].map((drop) => (
                  <button
                    key={String(drop)}
                    type="button"
                    aria-pressed={!!trip.drop === drop}
                    onClick={() => {
                      if (drop !== !!trip.drop) swap();
                    }}
                  >
                    {terminalName}{" "}
                    {drop ? t("drop", "ड्रॉप") : t("pickup", "पिकअप")}
                  </button>
                ))}
              </div>
              <label>
                {trip.mode === "airport"
                  ? t("Flight no.", "फ़्लाइट नंबर")
                  : t("Train no.", "ट्रेन नंबर")}
                <input
                  value={trip.reference || ""}
                  autoComplete="off"
                  maxLength={20}
                  placeholder={t("Optional", "वैकल्पिक")}
                  onChange={(e) => patch({ reference: e.target.value })}
                />
              </label>
            </div>
          )}
          {local && (
            <div className="rental-vehicle">
              <label>
                {t("Vehicle", "गाड़ी")}
                <select
                  value={trip.car}
                  onChange={(e) => patch({ car: e.target.value })}
                >
                  {cars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name[lang]} · {c.models}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {t(
                  "Get your rental quote on WhatsApp. Date and time are optional.",
                  "किराया WhatsApp पर पूछें। तारीख और समय भरना ज़रूरी नहीं है।",
                )}
              </p>
            </div>
          )}
          <div className={"inputs " + trip.mode}>
            <div className="points">
              <Place
                {...field("from")}
                label={local ? t("Pickup", "पिकअप") : t("From", "कहाँ से")}
                terminal={transfer && !trip.drop && trip.mode}
                icon={transfer && !trip.drop ? tripIcons[trip.mode] : CircleDot}
              />
              {!local ? (
                <>
                  <button
                    className="swap"
                    type="button"
                    aria-label={t("Swap locations", "जगह बदलें")}
                    onClick={swap}
                  >
                    <ArrowLeftRight size={17} />
                  </button>
                  <Place
                    {...field("to")}
                    label={t("To", "कहाँ तक")}
                    terminal={transfer && trip.drop && trip.mode}
                    icon={transfer && trip.drop ? tripIcons[trip.mode] : MapPin}
                  />
                </>
              ) : (
                <label className="field">
                  <Timer size={23} />
                  <span>
                    {t("Duration", "अवधि")}
                    <select
                      id="hours"
                      value={trip.hours}
                      onChange={(e) => patch({ hours: e.target.value })}
                    >
                      {[2, 4, 6, 8, 10, 12].map((n) => (
                        <option key={n} value={n}>
                          {n} {t("hours", "घंटे")}
                        </option>
                      ))}
                    </select>
                  </span>
                </label>
              )}
            </div>
            <div className="times">
              <Picker
                {...field("date")}
                optional={local}
                label={t("Pickup date", "पिकअप तारीख")}
                min={today}
              />
              <Picker
                {...field("time")}
                optional={local}
                label={t("Time", "समय")}
                type="time"
              />
              {round && (
                <Picker
                  {...field("back")}
                  label={t("Return date", "वापसी की तारीख")}
                  min={trip.date || today}
                />
              )}
            </div>
            {local ? (
              <a
                className="action blue rental-link"
                ref={rentalLink}
                href={enquiry(trip, lang)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!check()) e.preventDefault();
                }}
              >
                <MessageCircle size={20} />
                {t("Ask on WhatsApp", "WhatsApp पर पूछें")}
              </a>
            ) : (
              <button className="action yellow" type="submit">
                <Search size={20} strokeWidth={2.4} aria-hidden="true" />
                {t("Check fare", "किराया देखें")}
              </button>
            )}
          </div>
        </div>
        {!local && !err && trip.car !== "sedan" && (
          <p role="status" className="cab-status">
            {t("Selected vehicle", "चुनी गई गाड़ी")} ·{" "}
            {cars.find((car) => car.id === trip.car).name[lang]}
          </p>
        )}
        {err && (
          <p id="trip-error" role="alert">
            {err[lang + 1]}
          </p>
        )}
        <a href={"tel:+" + business.phone} className="mobile-help">
          <Phone size={15} />
          {t("Need help? Call", "सहायता के लिए कॉल करें")} {business.phoneLabel}
        </a>
      </form>
    </div>
  );
}
