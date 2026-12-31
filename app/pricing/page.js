import LegalPage from "../components/LegalPage";
import { whatsapp } from "../rides.mjs";

export const metadata = {
  title: "Fares and charges | Yatra 24-7",
  description:
    "Check what your trip estimate includes, request a rental quote and confirm the final fare with Yatra 24-7.",
};

export default function Pricing() {
  return (
    <LegalPage title="Fares and charges">
      <h2>One-way and round trips</h2>
      <p>
        Enter your pickup, destination and travel dates in the{" "}
        <a href="/#book">booking form</a>. Select “Check fare” to see the
        estimated total for each available cab type. A round-trip estimate
        covers both the outward and return journeys.
      </p>
      <p>
        For a pickup or destination outside the list, type the address and send
        your trip request on WhatsApp. Our team will share a quote before you
        book.
      </p>
      <h2>What costs extra?</h2>
      <p>
        Tolls are extra. Parking and state taxes may apply. Tell the team about
        any extra stops, waiting time or route changes so they can confirm the
        full cost.
      </p>
      <h2>Local rentals</h2>
      <p>
        <a
          href={whatsapp(
            "Hello Yatra 24-7, please share a local rental quote and available cars.",
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ask on WhatsApp
        </a>{" "}
        with your pickup location, preferred vehicle and the number of hours you
        need it for.
      </p>
      <h2>Booking and payment</h2>
      <p>
        We do not collect payments on this website. The{" "}
        <a href="/contact/">booking team</a> will confirm the vehicle and final
        fare. Check any advance, remaining balance and{" "}
        <a href="/cancellation/">cancellation terms</a> before paying.
      </p>
      <h2>Route data</h2>
      <p>
        Routes use <a href="https://project-osrm.org/">OSRM</a>,{" "}
        <a href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap contributors
        </a>{" "}
        and locations from <a href="https://www.geonames.org/">GeoNames</a> (
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).
      </p>
    </LegalPage>
  );
}
