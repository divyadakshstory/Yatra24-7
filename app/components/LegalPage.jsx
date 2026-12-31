import { Brand, Footer } from "./Brand";
import { ArrowLeft, Tickets } from "lucide-react";
import Call from "./Call";
export default function LegalPage({ title, lastUpdated, children }) {
  return (
    <>
      <header className="wrap legal-bar">
        <Brand />
        <a className="legal-trips" href="/my-bookings">
          <Tickets size={18} /> My bookings
        </a>
        <Call compact />
      </header>
      <main className="legal">
        <div className="page-cover">
          <div className="wrap">
            <a href="/#book">
              <ArrowLeft size={16} /> Book a cab
            </a>
            <h1>{title}</h1>
            {lastUpdated && <p className="date">Last updated {lastUpdated}</p>}
          </div>
        </div>
        <article>{children}</article>
      </main>
      <Footer />
    </>
  );
}
