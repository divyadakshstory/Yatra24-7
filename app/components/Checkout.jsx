"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  Clock3,
  Copy,
  MapPin,
  CircleDot,
  Users,
  Info,
  MessageCircle,
  Navigation,
  Pencil,
  Phone,
  RefreshCw,
  Tickets,
  UserRound,
  XCircle,
  CarFront,
} from "lucide-react";
import DeskAlerts from "./DeskAlerts";
import { Brand } from "./Brand";
import {
  routes,
  placeName,
  modes,
  cars,
  priceFor,
  dateText,
  timeText,
  money,
  whatsapp,
  enquiry,
  validateTrip,
  business,
  isTransfer,
} from "../rides.mjs";
import { api, readDraft, clearDraft, saveChoice } from "../checkout.mjs";

const tr = (l) => (a, b) => (l ? b : a);
const browserPreview =
  process.env.NEXT_PUBLIC_PREVIEW === "1" ||
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";
function problem(code, lang) {
  const errors = {
    offline: [
      "Online booking is currently unavailable. Call the booking team for help.",
      "ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। सहायता के लिए टीम को कॉल करें।",
    ],
    invalid: [
      "Check the pickup time, route, mobile and addresses. Pickup must be in the future.",
      "पिकअप का समय, रूट, मोबाइल और पता जाँचें। पिकअप का समय आगे का होना चाहिए।",
    ],
    started: [
      "Pickup time has passed. Please call the team.",
      "पिकअप का समय निकल गया है। कृपया कॉल करें।",
    ],
    limit: [
      "Too many bookings. Please call us for help.",
      "बहुत सारी बुकिंग हुई हैं। कृपया कॉल करें।",
    ],
    missing: [
      "Booking unavailable on this device. Contact support with your ID.",
      "इस डिवाइस पर बुकिंग नहीं मिली। अपनी आईडी के साथ संपर्क करें।",
    ],
    price: [
      "The fare changed. Refresh this page and review the new total.",
      "किराया बदला है। पेज रीफ़्रेश करके नया किराया देखें।",
    ],
    restricted: ["Staff access required.", "सिर्फ़ टीम के लिए।"],
  };
  return (
    errors[code]?.[lang] ??
    tr(lang)(
      "Couldn’t verify the booking status. Check My bookings or try again here before starting a new booking.",
      "बुकिंग की स्थिति नहीं मिल सकी। नई बुकिंग करने से पहले मेरी बुकिंग देखें या फिर से कोशिश करें।",
    )
  );
}
function RouteInfo({ trip: r, lang, edit }) {
  const t = tr(lang);
  const art =
    r.to === "Patna"
      ? "patna"
      : routes.find((x) => x.to[0] === placeName(r.to))?.art;
  return (
    <div
      className="journey"
      style={{ "--destination": "url(/" + (art || "expressway") + ".webp)" }}
    >
      <div className="jrow">
        <span>
          {modes[r.mode][lang]}
          {isTransfer(r.mode) &&
            (r.drop ? t(" drop", " ड्रॉप") : t(" pickup", " पिकअप"))}
        </span>
        {edit && (
          <a href={"/#edit-" + edit}>
            <Pencil size={14} />
            {t("Edit trip", "बदलें")}
          </a>
        )}
      </div>
      <h2>
        {placeName(r.from, lang)} <ArrowRight size={22} />{" "}
        {placeName(r.to, lang)}
      </h2>
      <div className="when">
        <span>
          <CalendarDays size={17} />
          {dateText(r.date, lang)}
        </span>
        <span>
          <Clock3 size={17} />
          {timeText(r.time)} IST
        </span>
      </div>
      {r.back && (
        <p>
          {t("Return", "वापसी")} · {dateText(r.back, lang)}
        </p>
      )}
      {r.reference && (
        <p>
          {t(
            r.mode === "airport" ? "Flight" : "Train",
            r.mode === "airport" ? "फ़्लाइट" : "ट्रेन",
          )}{" "}
          · {r.reference}
        </p>
      )}
      <a
        className="maplink"
        href={
          "https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=" +
          encodeURIComponent(placeName(r.from)) +
          "&destination=" +
          encodeURIComponent(placeName(r.to))
        }
        target="_blank"
        rel="noopener noreferrer"
      >
        <Navigation size={14} />
        {t("View route on Google Maps", "Google Maps पर रूट देखें")}
      </a>
    </div>
  );
}
function Fare({ total, lang }) {
  const t = tr(lang);
  return (
    <div className="cost" aria-live="polite">
      <div>
        <b>{t("Estimated total", "अनुमानित किराया")}</b>
        <strong>{total ? money(total) : t("On request", "पूछें")}</strong>
      </div>
      <p>
        {t(
          "Toll extra. Parking and state taxes may apply.",
          "टोल अलग है। पार्किंग और राज्य कर लागू हो सकते हैं।",
        )}{" "}
        <a href="/pricing" target="_blank" rel="noopener">
          {t("Fare details", "किराए की जानकारी")}
        </a>
      </p>
    </div>
  );
}
function PassengerForm({ initial, draftKey, lang, onSave, offline = false }) {
  const t = tr(lang);
  const [trip, setTrip] = useState(initial);
  const [count, setCount] = useState(1);
  useEffect(
    () => saveChoice(draftKey, trip.car, lang),
    [draftKey, trip.car, lang],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = priceFor(trip);
  const max = trip.car === "suv" ? 6 : 4;
  async function confirm(e) {
    e.preventDefault();
    if (busy) return;
    const issue = validateTrip(trip);
    if (issue) {
      setError(issue[lang + 1]);
      return;
    }
    const passenger = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      count,
    };
    setError("");
    setBusy(true);
    try {
      const { booking } = await api("confirm", {
        key: draftKey,
        trip,
        passenger,
        estimate: total,
      });
      clearDraft(draftKey);
      onSave(booking);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (e) {
      setError(problem(e.message, lang));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h1>{t("Book your cab", "अपनी कैब बुक करें")}</h1>
        <span>{t("No online payment required", "ऑनलाइन भुगतान ज़रूरी नहीं")}</span>
      </div>
      <div className="checkout-cols">
        <section className="paper quote">
          <RouteInfo trip={trip} lang={lang} edit={draftKey} />
          <div className="padded">
            <h3>
              <CarFront size={21} />
              {t("Cab & fare", "कैब और किराया")}
            </h3>
            <div className="cablist">
              {cars.map((c) => {
                const cost = priceFor({ ...trip, car: c.id });
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={busy}
                    aria-pressed={trip.car === c.id}
                    onClick={() => {
                      setTrip({ ...trip, car: c.id });
                      setError("");
                    }}
                  >
                    <img
                      src={"/" + c.id + ".webp"}
                      alt=""
                      width="90"
                      height="45"
                    />
                    <span>
                      {c.name[lang]}
                      <small>{c.models}</small>
                    </span>
                    <span className="cabprice">{cost ? money(cost) : ""}</span>
                    <i>{trip.car === c.id && <Check size={14} />}</i>
                  </button>
                );
              })}
            </div>
            <Fare total={total} lang={lang} />
          </div>
        </section>
        {total && offline ? (
          <section className="paper padded custom">
            <h2>{t("Book by phone", "फ़ोन पर बुक करें")}</h2>
            <p>
              {t(
                "Online confirmation is temporarily unavailable. Call our team to check your booking or reserve this cab.",
                "अभी ऑनलाइन पुष्टि उपलब्ध नहीं है। बुकिंग की स्थिति जानने या कैब बुक करने के लिए कॉल करें।",
              )}
            </p>
            <a className="action blue" href={"tel:+" + business.phone}>
              <Phone size={19} />
              {t("Call", "कॉल करें")} +91 {business.phoneLabel}
            </a>
            <p>
              <a href="/contact">{t("All contact numbers", "सभी संपर्क नंबर")}</a>
            </p>
          </section>
        ) : total ? (
          <form className="paper padded pax" onSubmit={confirm}>
            <h2>
              <UserRound size={23} />
              {t("Passenger details", "यात्री की जानकारी")}
            </h2>
            <fieldset disabled={busy}>
              <label>
                {t("Full name", "पूरा नाम")}
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder={t("Passenger’s name", "यात्री का नाम")}
                  autoComplete="name"
                />
              </label>
              <div className="inline-fields">
                <label>
                  {t("Mobile number", "मोबाइल नंबर")}
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={18}
                    pattern="(\+91[ ]?)?[6-9][0-9]{9}"
                    title={t(
                      "10-digit Indian mobile number",
                      "10 अंकों का भारतीय मोबाइल नंबर",
                    )}
                    required
                    placeholder={t("10-digit number", "10 अंकों का नंबर")}
                  />
                </label>
                <label>
                  {t("Passengers", "यात्री")}
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} disabled={n > max} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {count > max && (
                <p className="bad" role="alert">
                  {t(
                    "Select SUV or reduce your passenger count.",
                    "एसयूवी चुनें या यात्रियों की संख्या कम करें।",
                  )}
                </p>
              )}
              <label>
                {t("Pickup address", "पिकअप का पता")} ·{" "}
                {placeName(trip.from, lang)}
                <input
                  name="pickup"
                  required
                  minLength={3}
                  maxLength={180}
                  placeholder={t(
                    "Street, building or meeting point",
                    "सड़क, बिल्डिंग या मिलने की जगह",
                  )}
                />
              </label>
              <label>
                {t("Drop address", "ड्रॉप का पता")} · {placeName(trip.to, lang)}
                <input
                  name="destination"
                  required
                  minLength={3}
                  maxLength={180}
                  placeholder={t(
                    "Destination address or landmark",
                    "मंज़िल का पता या लैंडमार्क",
                  )}
                />
              </label>
              <p className="fine">
                {t("By confirming you agree to our", "बुकिंग करने पर आप हमारी")}{" "}
                <a href="/terms-and-conditions" target="_blank" rel="noopener">
                  {t("terms", "शर्तें")}
                </a>
                ,{" "}
                <a href="/privacy-policy" target="_blank" rel="noopener">
                  {t("privacy policy", "गोपनीयता नीति")}
                </a>{" "}
                {t("and", "और")}{" "}
                <a href="/cancellation" target="_blank" rel="noopener">
                  {t("cancellation policy", "रद्द करने की नीति")}
                </a>
                {t(".", " से सहमत हैं।")}
              </p>
              {error && (
                <p role="alert" className="bad">
                  {error}
                </p>
              )}
              <div className="confirm-recap">
                <span>
                  {cars.find((c) => c.id === trip.car)?.name[lang]} ·{" "}
                  {t("Estimated total", "अनुमानित किराया")}
                </span>
                <strong>{money(total)}</strong>
              </div>
              <button className="action blue" disabled={busy || count > max}>
                {busy
                  ? t("Confirming…", "बुकिंग हो रही है…")
                  : t("Confirm booking", "बुकिंग पक्की करें")}{" "}
                <ArrowRight size={20} />
              </button>
            </fieldset>
          </form>
        ) : (
          <section className="paper padded custom">
            <h2>{t("Request a quote", "किराया पूछें")}</h2>
            <p>
              {t(
                "This route needs a custom fare. Send your trip to our team to check pricing and availability.",
                "इस रूट का किराया और उपलब्धता जानने के लिए टीम को जानकारी भेजें।",
              )}
            </p>
            <a
              className="action blue"
              target="_blank"
              rel="noopener noreferrer"
              href={enquiry(trip, lang)}
            >
              <MessageCircle size={19} />
              {t("Ask on WhatsApp", "WhatsApp पर पूछें")}
            </a>
          </section>
        )}
      </div>
    </>
  );
}
function Ticket({ booking: b, lang, onSave, desk = false }) {
  const t = tr(lang),
    { trip: r, passenger: p } = b;
  const car = cars.find((c) => c.id === r.car);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const gone = !!b.cancelled;
  const future = Date.now() < b.pickup;
  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const { booking } = await api("cancel", { id: b.id });
      setAsk(false);
      onSave(booking);
    } catch (e) {
      setError(problem(e.message, lang));
    } finally {
      setBusy(false);
    }
  }
  const help = whatsapp(
    t(
      "Hello Yatra 24-7, I need more details about my booking ",
      "नमस्ते, मुझे इस बुकिंग की अधिक जानकारी चाहिए — ",
    ) + b.id,
  );
  return (
    <article className={"paper ticket" + (gone ? " void-trip" : "")}>
      <div className={"ticket-head" + (gone ? " gone" : "")} role="status">
        <div className="seal">
          {gone ? <XCircle size={34} /> : <CircleCheck size={34} />}
        </div>
        <div className="ticket-heading">
          <h2>
            {gone
              ? t("Booking cancelled", "बुकिंग रद्द हुई")
              : t("Booking confirmed", "बुकिंग पक्की हो गई")}
          </h2>
          <button
            className="ref"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(b.id);
                setCopied(true);
                setTimeout(() => setCopied(false), 2300);
              } catch {
                setError(
                  t("Select the booking ID to copy it.", "आईडी चुनकर कॉपी करें।"),
                );
              }
            }}
          >
            {t("Booking ID", "बुकिंग आईडी")} <strong>{b.id}</strong>{" "}
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </div>
      <div className="ticket-body">
        <section className="itinerary">
          <RouteInfo trip={r} lang={lang} />
          <dl className="stops">
            <div>
              <dt>
                <CircleDot size={17} />
                {t("Pickup", "पिकअप")}
              </dt>
              <dd>
                {p.pickup}, {placeName(r.from, lang)}
              </dd>
            </div>
            <div>
              <dt>
                <MapPin size={17} />
                {t("Drop", "ड्रॉप")}
              </dt>
              <dd>
                {p.destination}, {placeName(r.to, lang)}
              </dd>
            </div>
          </dl>
          <div className="rider">
            <UserRound size={18} />
            <b>{p.name}</b>
            <a href={"tel:+91" + p.phone}>+91 {p.phone}</a>
          </div>
        </section>
        <section className="receipt">
          <div className="ticket-car">
            <img src={"/" + r.car + ".webp"} alt="" width="98" height="50" />
            <b>
              {car.name[lang]}
              <small>{car.models}</small>
            </b>
            <span>
              <Users size={16} />
              {p.count}{" "}
              {p.count === 1
                ? t("passenger", "यात्री")
                : t("passengers", "यात्री")}
            </span>
          </div>
          <Fare lang={lang} total={b.total} />
          {desk ? (
            <div className="ops">
              <p>
                WhatsApp ·{" "}
                {b.alert === "not_configured" ? "Not connected" : b.alert}
              </p>
              <a href={"tel:+91" + p.phone}>
                <Phone size={16} />
                Call passenger
              </a>
            </div>
          ) : (
            <>
              {gone ? (
                <p className="info">
                  {t(
                    "This ride has been cancelled. For refund questions, contact our team with your booking ID.",
                    "यह यात्रा रद्द हो गई है। रिफ़ंड के लिए आईडी के साथ संपर्क करें।",
                  )}
                </p>
              ) : future ? (
                <p className="info">
                  <Clock3 size={20} />
                  {t(
                    "Driver details will be shared soon.",
                    "ड्राइवर की जानकारी जल्द साझा की जाएगी।",
                  )}
                </p>
              ) : (
                <p className="info">
                  {t(
                    "The scheduled pickup time has passed.",
                    "पिकअप का समय निकल गया है।",
                  )}
                </p>
              )}
              <div className="assist">
                <span>{t("Need more details?", "और जानकारी चाहिए?")}</span>
                <a href={help} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} />
                  {t("WhatsApp support", "WhatsApp पर संपर्क करें")}
                </a>
              </div>
              {!gone &&
                future &&
                (!ask ? (
                  <button className="cancel-link" onClick={() => setAsk(true)}>
                    {t("Cancel booking", "बुकिंग रद्द करें")}
                  </button>
                ) : (
                  <div className="confirm-cancel">
                    <strong>
                      {t("Cancel this booking?", "यह बुकिंग रद्द करें?")}
                    </strong>
                    <p>
                      {t(
                        "You can’t undo this. Refunds are handled separately.",
                        "यह वापस नहीं हो सकता। रिफ़ंड के लिए अलग से संपर्क करें।",
                      )}
                    </p>
                    <button disabled={busy} onClick={() => setAsk(false)}>
                      {t("Keep booking", "बुकिंग रखें")}
                    </button>
                    <button disabled={busy} onClick={cancel}>
                      {busy
                        ? t("Cancelling…", "रद्द हो रही है…")
                        : t("Yes, cancel booking", "हाँ, रद्द करें")}
                    </button>
                  </div>
                ))}
            </>
          )}
          {error && (
            <p className="bad" role="alert">
              {error}
            </p>
          )}
        </section>
      </div>
    </article>
  );
}

export default function Checkout({ view }) {
  const desk = view === "desk",
    single = view === "book";
  const [lang, setLang] = useState(0);
  const [draft, setDraft] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const ticketKey = useRef("");
  const [config, setConfig] = useState(null);
  const [notice, setNotice] = useState("");
  const known = useRef(null);
  const secret = useRef("");
  const serial = useRef(0);
  const t = tr(lang);
  async function load(start = 0, soft = false) {
    const stamp = ++serial.current;
    if (!soft) setLoading(true);
    try {
      const res = single
        ? await api("get", { key: ticketKey.current })
        : desk
          ? await api("desk", { secret: secret.current, offset: start })
          : await api("list");
      if (serial.current !== stamp) return;
      setError("");
      setOffset(start);
      if (desk) {
        setConfig({ pushKey: res.pushKey, whatsappReady: res.whatsappReady });
        if (start === 0) {
          if (known.current) {
            const changes = res.bookings.filter(
              (b) =>
                !known.current.has(b.id) ||
                known.current.get(b.id) !== b.status,
            );
            if (changes.length) {
              const latest = changes[0];
              setNotice(
                changes.length > 1
                  ? changes.length + " booking updates"
                  : (latest.cancelled ? "Booking cancelled" : "New booking") +
                      " · " +
                      latest.trip.from +
                      " → " +
                      latest.trip.to +
                      " · " +
                      latest.id,
              );
            }
          }
          known.current = new Map(res.bookings.map((b) => [b.id, b.status]));
        }
      }
      setMore(!!res.more);
      setRecords(single ? (res.booking ? [res.booking] : []) : res.bookings);
      if (res.booking) clearDraft(ticketKey.current);
    } catch (e) {
      if (serial.current === stamp) setError(e.message || "unavailable");
    } finally {
      if (serial.current === stamp) setLoading(false);
    }
  }
  function save(b) {
    ++serial.current;
    setLoading(false);
    setError("");
    setRecords((list) =>
      single ? [b] : list.map((old) => (old.id === b.id ? b : old)),
    );
  }
  useEffect(() => {
    const key = location.hash.slice(1);
    ticketKey.current = key;
    const active = single && readDraft(key);
    setDraft(active);
    try {
      if (!desk)
        setLang(
          active?.lang ?? Number(localStorage.getItem("yatra.lang") === "1"),
        );
    } catch {}
    if (single && !/^[0-9a-f-]{36}$/.test(key)) {
      setLoading(false);
      return;
    }
    load();
    return () => {
      serial.current++;
    };
  }, []);
  useEffect(() => {
    if (loading || error === "restricted" || (single && !records.length))
      return;
    function refresh() {
      if (!document.hidden) load(offset, true);
    }
    window.addEventListener("focus", refresh);
    const interval = desk ? setInterval(refresh, 12000) : null;
    function handlePush(e) {
      if (e.data?.type === "refresh-desk") load(0, true);
    }
    if (desk) navigator.serviceWorker?.addEventListener("message", handlePush);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      clearInterval(interval);
      if (desk)
        navigator.serviceWorker?.removeEventListener("message", handlePush);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loading, offset, error, records.length]);
  useEffect(() => {
    document.documentElement.lang = lang ? "hi" : "en";
  }, [lang]);
  return (
    <div className={"checkout" + (desk ? " staff-area" : "")}>
      <header className="checkout-bar">
        <div className="wrap">
          <Brand />
          <div>
            {!desk && (
              <button
                onClick={() => {
                  setLang(1 - lang);
                  try {
                    localStorage.setItem("yatra.lang", String(1 - lang));
                  } catch {}
                }}
              >
                {t("हिंदी", "EN")}
              </button>
            )}
            {single && (
              <a href="/my-bookings">
                <Tickets size={19} />
                {t("My bookings", "मेरी बुकिंग")}
              </a>
            )}
            <a
              className="call-check"
              href={"tel:+" + business.phone}
              aria-label={t("Call us", "कॉल करें")}
            >
              <Phone size={17} />
              <span>{t("Call us", "कॉल करें")}</span>
            </a>
          </div>
        </div>
      </header>
      <main
        className={
          "checkout-main" +
          (!single || records.length || !draft ? " narrow" : "")
        }
      >
        {browserPreview && (
          <div className="testflag">
            <Info size={15} />
            {t(
              "Test booking only · No cab will be dispatched.",
              "निजी प्रीव्यू · केवल टेस्ट बुकिंग। कैब नहीं भेजी जाएगी।",
            )}
          </div>
        )}
        <div className="crumb">
          <a href="/#book">
            <ArrowLeft size={16} />
            {t("Book a cab", "कैब बुक करें")}
          </a>
          {!single && error !== "restricted" && (
            <button disabled={loading} onClick={() => load(offset)}>
              <RefreshCw size={15} />
              {t("Refresh", "रीफ़्रेश करें")}
            </button>
          )}
        </div>
        {!single && (
          <div className="history-title">
            <h1>{desk ? "Booking desk" : t("My bookings", "मेरी बुकिंग")}</h1>
            {desk ? (
              error !== "restricted" && (
                <p>
                  Latest activity first · Updates every 12 seconds while visible
                </p>
              )
            ) : (
              <p>
                {t(
                  "Your bookings on this browser. Keep your booking ID for support.",
                  "इस ब्राउज़र की बुकिंग। सहायता के लिए बुकिंग आईडी संभालकर रखें।",
                )}
              </p>
            )}
          </div>
        )}
        {desk && config && error !== "restricted" && (
          <DeskAlerts
            config={config}
            secret={secret.current}
            notice={notice}
            clear={() => setNotice("")}
          />
        )}
        {loading ? (
          <p className="paper padded" role="status">
            {t("Checking bookings…", "बुकिंग देख रहे हैं…")}
          </p>
        ) : ["offline", "unavailable"].includes(error) &&
          single &&
          draft &&
          !records.length ? (
          <PassengerForm
            initial={draft.trip}
            draftKey={ticketKey.current}
            lang={lang}
            onSave={save}
            offline
          />
        ) : error === "restricted" && desk ? (
          <form
            className="paper padded pax"
            onSubmit={(e) => {
              e.preventDefault();
              secret.current = e.currentTarget.elements.secret.value;
              load();
            }}
          >
            <label>
              Staff access key
              <input
                type="password"
                name="secret"
                autoComplete="current-password"
                required
              />
            </label>
            <button className="action blue">Open desk</button>
            {secret.current && (
              <p className="bad" role="alert">
                Access denied
              </p>
            )}
          </form>
        ) : (
          <>
            {error && (
              <div className="paper padded bad" role="alert">
                {problem(error, lang)}{" "}
                {error === "offline" && (
                  <a href={"tel:+" + business.phone}>
                    +91 {business.phoneLabel}
                  </a>
                )}{" "}
                <button onClick={() => load(offset)}>
                  {t("Retry", "फिर कोशिश करें")}
                </button>
              </div>
            )}
            {records.length > 0 ? (
              <>
                <div className="ticket-list">
                  {records.map((b) => (
                    <Ticket
                      key={b.id}
                      booking={b}
                      lang={lang}
                      desk={desk}
                      onSave={save}
                    />
                  ))}
                </div>
                {single && (
                  <div className="after">
                    <a href="/my-bookings">
                      {t("View all bookings", "सभी बुकिंग देखें")}{" "}
                      <ArrowRight size={18} />
                    </a>
                  </div>
                )}
                {desk && (
                  <div className="crumb">
                    {offset > 0 && (
                      <button onClick={() => load(offset - 30)}>Newer</button>
                    )}
                    {more && (
                      <button onClick={() => load(offset + 30)}>Older</button>
                    )}
                  </div>
                )}
              </>
            ) : (
              !error &&
              (single && draft ? (
                <PassengerForm
                  initial={draft.trip}
                  draftKey={ticketKey.current}
                  lang={lang}
                  onSave={save}
                />
              ) : (
                <div className="paper padded empty">
                  <Tickets size={38} />
                  <h2>
                    {single
                      ? t("No active trip", "कोई सफ़र नहीं चुना गया")
                      : t("No bookings yet", "अभी कोई बुकिंग नहीं है")}
                  </h2>
                  {!desk && (
                    <a
                      className="action blue"
                      href={single ? "/my-bookings" : "/#book"}
                    >
                      {single
                        ? t("My bookings", "मेरी बुकिंग")
                        : t("Plan a trip", "सफ़र चुनें")}
                    </a>
                  )}
                </div>
              ))
            )}
          </>
        )}
        <div className="checkout-bottom">
          <span>© Yatra 24-7</span>
          <a href="/contact">{t("Contact", "संपर्क")}</a>
          <a href="/cancellation">{t("Cancellations", "कैंसलेशन")}</a>
        </div>
      </main>
    </div>
  );
}
