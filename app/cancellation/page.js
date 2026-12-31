import LegalPage from "../components/LegalPage";
import { business as b } from "../rides.mjs";
export const metadata = {
  title: "Cancellations and refunds | Yatra 24-7",
  description: "How to change or cancel a cab booking and ask about a refund.",
};
export default function Cancellation() {
  return (
    <LegalPage title="Cancellations and refunds">
      <h2>Before confirming a trip</h2>
      <p>
        A fare check or WhatsApp enquiry does not reserve a cab. Before you
        confirm or pay an advance, ask the team for the cancellation terms,
        applicable fees and refund conditions for your ride in writing.
      </p>
      <h2>Cancel a website booking</h2>
      <p>
        Before the scheduled pickup time in India, open{" "}
        <a href="/my-bookings">My bookings</a> in the same browser, choose
        Cancel booking and confirm the cancellation. The status changes to
        Cancelled. Cancelling online does not issue a refund automatically.
      </p>
      <h2>Changes, other bookings and help after pickup time</h2>
      <p>
        <a href={"tel:+" + b.phone}>Call +91 {b.phoneLabel}</a> or{" "}
        <a href={"https://wa.me/" + b.whatsapp}>message us on WhatsApp</a> as
        soon as possible. Share the booking reference, if available, pickup date
        and route. Request confirmation of the change or cancellation.
      </p>
      <h2>Request a refund</h2>
      <p>
        If you paid in advance, email{" "}
        <a href={"mailto:" + b.email}>{b.email}</a> with the booking and payment
        references. Ask the team to confirm your eligibility, any deductions,
        the refund method and the expected date under your booking terms. Keep
        your payment receipt until the request is resolved.
      </p>
      <p>Never share a PIN, password or one-time code for a refund.</p>
    </LegalPage>
  );
}
