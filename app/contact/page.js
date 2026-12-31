import { Phone, MessageCircle } from "lucide-react";
import LegalPage from "../components/LegalPage";
import { business as b, dateText, lines } from "../rides.mjs";

export const metadata = {
  title: "Contact & company details | Yatra 24-7",
  description:
    "Book a cab or contact Yatra 24-7 in Bihar for help with an existing trip.",
};

export default function ContactPage() {
  const company = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: b.brand,
    legalName: b.name,
    foundingDate: b.incorporated,
    identifier: { "@type": "PropertyValue", propertyID: "CIN", value: b.cin },
    address: b.address,
    taxID: b.gstin,
    areaServed: "Bihar, India",
    telephone: lines.map((line) => "+" + line.phone),
    logo: b.site + "/yatra-logo.webp",
    email: b.email,
    url: b.site,
  };
  return (
    <LegalPage title="Contact us">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(company).replace(/</g, "\\u003c"),
        }}
      />
      <p>
        For a new booking, a pickup change or a cancellation, contact our team
        directly. For an existing ride, include the pickup date and route.
      </p>
      <h2>Booking desk</h2>
      <div className="contact-lines">
        {lines.map((line) => (
          <a key={line.phone} href={"tel:+" + line.phone}>
            <Phone size={18} /> +91 {line.label}
          </a>
        ))}
        <a
          href={"https://wa.me/" + b.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} /> WhatsApp
        </a>
      </div>
      <h2>Customer support</h2>
      <p>
        Email <a href={"mailto:" + b.email}>{b.email}</a> for lost property,
        feedback, complaints, technical help, account issues or privacy
        requests. We aim to reply within 24–48 business hours.
      </p>
      <h2>Company details</h2>
      <p>
        {b.name} operates {b.brand} in Bihar. We connect passengers with drivers
        for local rides, airport transfers and outstation trips.
      </p>
      <dl className="registration">
        <div>
          <dt>Registered office</dt>
          <dd>{b.address}</dd>
        </div>
        <div>
          <dt>Incorporated</dt>
          <dd>
            <time dateTime={b.incorporated}>{dateText(b.incorporated)}</time>
          </dd>
        </div>
        <div>
          <dt>Corporate Identity Number (CIN)</dt>
          <dd>{b.cin}</dd>
        </div>
        <div>
          <dt>GSTIN</dt>
          <dd>{b.gstin}</dd>
        </div>
      </dl>
      <p>
        <a href="/pricing/">Fares and charges</a> ·{" "}
        <a href="/cancellation/">Cancellations and refunds</a>
      </p>
    </LegalPage>
  );
}
