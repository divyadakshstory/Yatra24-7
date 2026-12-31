"use client";

import { useState, useEffect, useRef } from "react";
import { readDraft } from "../checkout.mjs";
import { Menu, X, Plus, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { Brand, Footer } from "./Brand";
import Call from "./Call";
import Booking from "./Booking";
import Routes from "./Routes";
import Services from "./Services";
import {
  business,
  placeName,
  switchMode,
  modes,
  places,
  cars,
} from "../rides.mjs";

const faq = [
  [
    ["How do I confirm my ride?", "मेरी बुकिंग कैसे तय होगी?"],
    [
      "Select Check fare, pick your cab and enter passenger details in the new tab. Select Confirm booking to get your booking ID. Driver details follow separately. If online confirmation is unavailable, call the booking team.",
      "किराया देखें पर क्लिक करें। नए टैब में कैब चुनें, यात्री की जानकारी भरें और बुकिंग पक्की करें। बुकिंग आईडी तुरंत मिलेगी। ड्राइवर की जानकारी बाद में भेजी जाएगी। ऑनलाइन पुष्टि उपलब्ध न हो तो हमारी टीम को कॉल करें।",
    ],
  ],
  [
    [
      "What if my pickup point isn't listed?",
      "अगर मेरी जगह सूची में नहीं है तो क्या करूँ?",
    ],
    [
      "Type your pickup address and destination, then send the trip details on WhatsApp. Our team will reply with a quote.",
      "अपना पिकअप पता और मंज़िल लिखें। WhatsApp पर यात्रा की जानकारी भेजें और हमारी टीम से किराया पूछें।",
    ],
  ],
  [
    ["Does the fare include tolls?", "क्या किराए में टोल शामिल है?"],
    [
      "One-way and round-trip estimates exclude tolls. Check parking, state taxes and any other charges with the team before confirming your booking.",
      "एक तरफ़ और आने-जाने के अनुमानित किराए में टोल शामिल नहीं है। बुकिंग से पहले पार्किंग, राज्य कर और अन्य शुल्क के बारे में पूछें।",
    ],
  ],
  [
    [
      "Can I request a station or airport pickup?",
      "क्या स्टेशन या एयरपोर्ट से पिकअप मिल सकता है?",
    ],
    [
      "Yes. Select Airport or Railway, choose pickup or drop, and add your travel details. Confirm your meeting point with the team on WhatsApp.",
      "हाँ। स्टेशन या एयरपोर्ट को पिकअप में लिखें। पहुँचने का समय और गेट की जानकारी टीम को भेजकर मिलने की जगह तय करें।",
    ],
  ],
  [
    ["Can I change or cancel my trip?", "यात्रा कैसे बदलें या रद्द करें?"],
    [
      "Open My bookings on this browser to cancel before pickup. For changes or help after pickup time, contact the team with your booking ID.",
      "पिकअप के समय से पहले इसी ब्राउज़र में मेरी बुकिंग खोलकर बुकिंग रद्द करें। बदलाव या अन्य मदद के लिए बुकिंग आईडी के साथ संपर्क करें।",
    ],
  ],
];

export default function Travel({ page = "book" }) {
  const landing = page === "book";
  const [lang, setLang] = useState(0);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState(page);
  const [trip, setTrip] = useState({
    mode: "one",
    from: "Patna",
    to: "Saharsa",
    hours: "8",
    date: "",
    time: "",
    back: "",
    car: "sedan",
  });

  const menuButton = useRef(null);
  const t = (a, b) => (lang ? b : a);
  useEffect(() => {
    document.documentElement.lang = lang ? "hi" : "en";
  }, [lang]);
  useEffect(() => {
    const h = window.location.hash;
    const draft = h.startsWith("#edit-") ? readDraft(h.slice(6)) : null;
    try {
      setLang(
        draft?.lang ?? (localStorage.getItem("yatra.lang") === "1" ? 1 : 0),
      );
    } catch {}
    if (!landing) return;
    if (!draft) {
      const params = new URLSearchParams(location.search);
      const mode = params.get("mode");
      if (!Object.hasOwn(modes, mode)) return;
      setTrip((initial) => {
        const next = { ...switchMode(initial, mode) };
        for (const name of ["from", "to"]) {
          const value = params.get(name);
          if (places.some((pair) => pair.includes(value)))
            next[name] = placeName(value);
        }
        if (cars.some((car) => car.id === params.get("car")))
          next.car = params.get("car");
        return next;
      });
    } else {
      setTrip((old) => ({ ...old, ...draft.trip }));
    }
    history.replaceState(null, "", "/#book");
    requestAnimationFrame(() =>
      document.getElementById("book")?.scrollIntoView({ block: "center" }),
    );
  }, [landing]);
  const navigation = [
    ["book", "Book a cab", "कैब बुक करें"],
    ["routes", "Routes", "रूट"],
    ["services", "Services", "सेवाएँ"],
    ["about", "About us", "परिचय"],
    ["history", "My bookings", "मेरी बुकिंग"],
    ["contact", "Contact", "संपर्क"],
  ];
  function changeLang() {
    setMenu(false);
    const next = 1 - lang;
    setTrip((s) => ({
      ...s,
      from: placeName(s.from, next),
      to: placeName(s.to, next),
    }));
    setLang(next);
    try {
      localStorage.setItem("yatra.lang", String(next));
    } catch {}
  }
  useEffect(() => {
    if (!landing) return;
    const sections = ["routes", "services", "about", "faq", "contact"].map(
      (id) => document.getElementById(id),
    );
    const update = () => {
      const last = sections
        .filter(
          (section) =>
            section?.getBoundingClientRect().top <= window.innerHeight * 0.35,
        )
        .at(-1);
      setActive(
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 4
          ? "contact"
          : last?.id || "book",
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [landing]);
  function plan(mode, fields = {}) {
    if (!landing) {
      const params = new URLSearchParams({ mode, car: trip.car, ...fields });
      location.assign("/?" + params.toString() + "#book");
      return;
    }
    setTrip((s) => ({ ...switchMode(s, mode, lang), ...fields }));
    requestAnimationFrame(() => {
      document.getElementById("book")?.scrollIntoView({ block: "center" });
      document
        .getElementById("trip-tab-" + mode)
        ?.focus({ preventScroll: true });
    });
  }
  return (
    <>
      <a className="skip" href={landing ? "#book" : "/#book"}>
        {t("Skip to booking", "बुकिंग पर जाएँ")}
      </a>
      <header
        className="mast"
        onKeyDown={(e) => {
          if (menu && e.key === "Escape") {
            setMenu(false);
            menuButton.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
      >
        <div className="wrap mast-inner">
          <Brand />
          <nav
            id="navigation"
            aria-label={t("Main menu", "मुख्य मेनू")}
            className={menu ? "open" : ""}
          >
            {navigation.map(([id, en, hi]) => (
              <a
                key={id}
                href={
                  id === "history"
                    ? "/my-bookings"
                    : id === "contact"
                      ? "/contact/"
                      : !landing
                        ? id === "book"
                          ? "/#book"
                          : "/" + id
                        : "#" + id
                }
                aria-current={
                  active === id ? (landing ? "location" : "page") : undefined
                }
                onClick={() => setMenu(false)}
              >
                {t(en, hi)}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button
              className="lang"
              onClick={changeLang}
              aria-label={t("हिंदी में देखें", "View in English")}
            >
              <span lang="en" className={!lang ? "active" : ""}>
                EN
              </span>
              <i> / </i>
              <span lang="hi" className={lang ? "active" : ""}>
                हिंदी
              </span>
            </button>
            <Call compact lang={lang} onOpen={() => setMenu(false)} />
            <button
              className="nav-button"
              ref={menuButton}
              aria-label={t("Menu", "मेनू")}
              aria-expanded={menu}
              aria-controls="navigation"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className={landing ? "travel-home" : "travel-detail"}>
        {landing && (
          <section className="hero" id="home">
            <div className="scene">
              <picture>
                <img
                  src="/expressway.webp"
                  alt=""
                  fetchPriority="high"
                  width="2059"
                  height="764"
                />
              </picture>
              <div className="wrap headline">
                <h1>
                  {t("Bihar ki", "बिहार की")} <br />
                  <span>
                    <em>
                      {t("apni", "अपनी")}
                      <svg
                        viewBox="0 0 210 19"
                        preserveAspectRatio="none"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M2 14Q83 -8 206 8Q211 9 204 11Q89 3 8 18Q-3 19 2 14Z" />
                      </svg>
                    </em>{" "}
                    {t("cab.", "कैब।")}
                  </span>
                </h1>
                <p>
                  {t(
                    "Local, airport and outstation rides across Bihar.",
                    "लोकल, एयरपोर्ट और आउटस्टेशन कैब, पूरे बिहार में।",
                  )}
                </p>
              </div>
            </div>
            <div className="wrap booking-wrap">
              <Booking trip={trip} setTrip={setTrip} lang={lang} />
            </div>
          </section>
        )}
        {(landing || page === "routes") && (
          <Routes
            trip={trip}
            lang={lang}
            plan={plan}
            standalone={!landing}
            onCar={(car) => setTrip((old) => ({ ...old, car }))}
          />
        )}
        {(landing || page === "services") && (
          <Services lang={lang} plan={plan} standalone={!landing} />
        )}
        {(landing || page === "about") && (
          <>
            <section id="about" className="about">
              <div className="wrap">
                <div>
                  <div className="marker">
                    <MapPin size={17} />
                    {t("Saharsa, Bihar", "सहरसा, बिहार")}
                  </div>
                  {landing ? (
                    <h2>{t("About Yatra 24-7", "Yatra 24-7 के बारे में")}</h2>
                  ) : (
                    <h1>{t("About Yatra 24-7", "Yatra 24-7 के बारे में")}</h1>
                  )}
                  <p>
                    {t(
                      "Yatra 24-7 is a cab service run by " +
                        business.name +
                        " in Saharsa, Bihar. We arrange local rides, airport pickups and trips between cities across Bihar.",
                      "Yatra 24-7 का संचालन सहरसा, बिहार की कंपनी " +
                        business.name +
                        " करती है। हम बिहार में लोकल सफ़र, एयरपोर्ट पिकअप और एक शहर से दूसरे शहर तक की यात्रा के लिए कैब की व्यवस्था करते हैं।",
                    )}
                  </p>
                </div>
                <div>
                  <a className="action yellow" href={"tel:+" + business.phone}>
                    <Phone size={19} />
                    {business.phoneLabel}
                  </a>
                  <a href="/contact/">
                    {t("Contact & company details", "संपर्क और कंपनी की जानकारी")}{" "}
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>
            </section>
            <section id="faq" className="section wrap faq">
              <div className="faq-intro">
                <h2>{t("Before you ride", "सफ़र से पहले")}</h2>
                <p>{t("Need help with your trip?", "सफ़र के लिए मदद चाहिए?")}</p>
                <a href="/contact">
                  {t("Talk to our team", "टीम से बात करें")}{" "}
                  <ArrowUpRight size={17} />
                </a>
              </div>
              <div>
                {faq.map(([q, a]) => (
                  <details key={q[0]}>
                    <summary>
                      {q[lang]}
                      <Plus size={23} />
                    </summary>
                    <p>{a[lang]}</p>
                  </details>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
      <Footer lang={lang} />
    </>
  );
}
