"use client";
import { useState } from "react";
import {
  CarFront,
  ChevronDown,
  Search,
  X,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";
import {
  places,
  routes,
  routeEstimate,
  cars,
  clean,
  placeName,
  money,
} from "../rides.mjs";

const hubs = ["Patna", "Saharsa", "Gaya", "Darbhanga"];
const cities = places.map((to) => ({
  to,
  art: to[0] === "Patna" ? "patna" : routes.find((r) => r.to[0] === to[0])?.art,
}));
export default function Routes({
  lang,
  trip,
  plan,
  standalone = false,
  onCar,
}) {
  const t = (en, hi) => (lang ? hi : en);
  const [origin, setOrigin] = useState("Patna");
  const [expanded, setExpanded] = useState(standalone);
  const [query, setQuery] = useState("");
  const city = placeName(origin, lang);
  const car = cars.find((c) => c.id === trip.car).name[lang];
  const fromHere = cities.filter((r) => r.to[0] !== origin);
  const featured = fromHere.filter((r) => r.art).slice(0, 4);
  const destination = placeName(query);
  const list = expanded
    ? fromHere.filter(
        (r) =>
          r.to.some((value) => clean(value).includes(clean(query))) ||
          r.to[0] === destination,
      )
    : [];
  const choose = (route) => plan("one", { from: city, to: route.to[lang] });
  const fare = (r) => money(routeEstimate(r, trip.car, origin));
  return (
    <section id="routes" className="wrap section routes">
      <div className="heading">
        {standalone ? (
          <h1>{t("Routes & fares", "रूट और किराए")}</h1>
        ) : (
          <h2>{t("Popular routes", "लोकप्रिय रूट")}</h2>
        )}
        <div
          role="group"
          className="hubs"
          aria-label={t("Starting city", "पिकअप शहर")}
        >
          <span>{t("From", "कहाँ से")}</span>
          {hubs.map((h) => (
            <button
              key={h}
              aria-pressed={origin === h}
              onClick={() => {
                setOrigin(h);
                setQuery("");
              }}
            >
              {placeName(h, lang)}
            </button>
          ))}
        </div>
        <label className="fare-selector">
          <CarFront size={18} aria-hidden="true" />
          <select
            aria-label={t("Compare fares by cab", "कैब के अनुसार किराया देखें")}
            value={trip.car}
            onChange={(e) => onCar(e.target.value)}
          >
            {cars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name[lang]}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
        {!standalone && (
          <button
            className="subaction"
            aria-expanded={expanded}
            aria-controls="more-routes"
            onClick={() => {
              setExpanded(!expanded);
              setQuery("");
            }}
          >
            {expanded
              ? t("Close list", "सूची बंद करें")
              : t("All routes", "सभी रूट")}
            <ChevronDown size={17} className={expanded ? "rotated" : ""} />
          </button>
        )}
      </div>
      <div id="more-routes" hidden={!expanded}>
        {expanded && (
          <>
            <div className="route-search">
              <label>
                {t("From", "कहाँ से")}
                <select
                  value={origin}
                  onChange={(e) => {
                    setOrigin(e.target.value);
                    setQuery("");
                  }}
                >
                  {places.map((place) => (
                    <option value={place[0]} key={place[0]}>
                      {place[lang]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <Search aria-hidden size={18} />
                <input
                  aria-label={t("Search destinations", "मंज़िल खोजें")}
                  value={query}
                  placeholder={t("Search destinations", "मंज़िल खोजें")}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    aria-label={t("Clear search", "खोज हटाएँ")}
                    onClick={() => setQuery("")}
                  >
                    <X size={17} />
                  </button>
                )}
              </label>
            </div>
            <div className="route-results">
              {list.map((r) => (
                <button key={r.to[0]} onClick={() => choose(r)}>
                  <span>
                    {city} {t("to", "से")} {r.to[lang]}
                  </span>
                  <b>{fare(r)}</b>
                </button>
              ))}
              {!list.length && (
                <p>
                  {t(
                    "Try another destination or enter the address in the booking form.",
                    "दूसरी मंज़िल खोजें या बुकिंग फ़ॉर्म में पूरा पता लिखें।",
                  )}
                </p>
              )}
            </div>
          </>
        )}
      </div>
      {(!expanded || (standalone && !query)) && (
        <div className="route-grid" key={origin}>
          {featured.map((r) => (
            <button key={r.art} className="route" onClick={() => choose(r)}>
              <div className="route-art">
                <img
                  src={"/" + r.art + ".webp"}
                  width={620}
                  height={620}
                  alt=""
                  loading="lazy"
                />
              </div>
              <div className="route-info">
                <span>
                  {city} <ArrowRight size={18} /> {r.to[lang]}
                </span>
                <small>
                  {car}
                  <em /> <b>{fare(r)}</b>
                </small>
                <i>
                  <ArrowUpRight size={19} />
                </i>
              </div>
            </button>
          ))}
        </div>
      )}
      <p className="route-caption">
        {t(
          "One-way estimates for " + car + ". Tolls are extra.",
          "ये " + car + " के एक तरफ़ के अनुमानित किराए हैं। टोल अलग है।",
        )}{" "}
        <a href="/pricing/">{t("Fare details", "किराए की जानकारी")}</a>
      </p>
    </section>
  );
}
