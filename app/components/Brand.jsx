import { Phone, Mail, MessageCircle } from "lucide-react";
import { business as b, lines } from "../rides.mjs";

export function Brand({ full = false }) {
  return (
    <a
      href="/"
      className={"brand" + (full ? " full-logo" : "")}
      aria-label={b.brand}
    >
      {full ? (
        <img width="1254" height="1254" src="/yatra-logo.webp" alt={b.brand} />
      ) : (
        <>
          <span className="brand-emblem">
            <img width="1254" height="1254" src="/yatra-logo.webp" alt="" />
          </span>
          <span className="brand-type">
            <img
              width="1254"
              height="1254"
              src="/yatra-logo.webp"
              alt={b.brand}
            />
          </span>
        </>
      )}
    </a>
  );
}
export function Footer({ lang = 0 }) {
  const t = (en, hi) => (lang ? hi : en);
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="footgrid">
          <div className="company">
            <Brand full />
            <strong>{b.name}</strong>
            <address>{b.address}</address>
            <div>CIN {b.cin}</div>
            <div>GSTIN {b.gstin}</div>
          </div>
          <div>
            <h3>{t("Bookings & support", "बुकिंग और सहायता")}</h3>
            {lines.map((line) => (
              <a key={line.phone} href={"tel:+" + line.phone}>
                <Phone size={16} /> +91 {line.label}
              </a>
            ))}
            <a
              href={"https://wa.me/" + b.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} />
              WhatsApp
            </a>
            <a href={"mailto:" + b.email}>
              <Mail size={16} />
              {b.email}
            </a>
            <a href="/contact/">{t("Contact us", "संपर्क करें")}</a>
          </div>
          <div>
            <h3>{t("Travel with us", "हमारी सेवाएँ")}</h3>
            <a href="/my-bookings">{t("My bookings", "मेरी बुकिंग")}</a>
            <a href="/routes">{t("All routes & fares", "सभी रूट और किराए")}</a>
            <a href="/services">{t("Services", "सेवाएँ")}</a>
            <a href="/about">{t("About us", "हमारे बारे में")}</a>
            <a href="/#faq">{t("FAQs", "सवाल-जवाब")}</a>
          </div>
          <div>
            <h3>{t("Policies", "नीतियाँ")}</h3>
            <a href="/pricing/">{t("Fares & charges", "किराया और शुल्क")}</a>
            <a href="/cancellation/">
              {t("Cancellations & refunds", "रद्द करना और रिफंड")}
            </a>
            <a href="/privacy-policy/">
              {t("Privacy policy", "गोपनीयता नीति")}
            </a>
            <a href="/terms-and-conditions/">
              {t("Terms & conditions", "नियम और शर्तें")}
            </a>
            <a href="/delete-account/">{t("Delete account", "खाता हटाएँ")}</a>
          </div>
        </div>
        <p className="map-credit">
          {t("Route data", "रूट की जानकारी")} ·{" "}
          <a href="https://project-osrm.org/" rel="noreferrer" target="_blank">
            OSRM
          </a>{" "}
          ·{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            rel="noreferrer"
            target="_blank"
          >
            © OpenStreetMap contributors
          </a>{" "}
          ·{" "}
          <a href="https://www.geonames.org/" rel="noreferrer" target="_blank">
            GeoNames
          </a>
        </p>
        <div className="copyright">
          <span>
            © {new Date().getFullYear()} {b.brand}
          </span>
          <a
            href="https://www.instagram.com/yatra24.7/"
            rel="noreferrer"
            target="_blank"
          >
            Instagram
          </a>
          <a
            href="https://www.facebook.com/profile.php?id=61589987597600"
            target="_blank"
            rel="noreferrer"
          >
            Facebook
          </a>
        </div>
      </div>
    </footer>
  );
}
