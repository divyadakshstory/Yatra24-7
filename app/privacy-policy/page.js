import LegalPage from "../components/LegalPage";

export const metadata = {
  title: "Privacy Policy | Yatra 24-7",
  description: "Privacy Policy for Yatra 24-7 Taxi Booking App",
};

export default function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy" lastUpdated="31 December 2026">
      <p>
        Welcome to <strong>Yatra 24-7</strong>. Your privacy is important to us.
        This Privacy Policy explains how we collect, use, store and protect your
        information when you use our website and mobile application.
      </p>

      <h2>Website trip requests</h2>
      <p>
        When you confirm a ride we store your name, mobile number, party size,
        route, pickup and drop addresses, travel dates and times, optional
        flight or train number, vehicle, estimated fare and booking status. We
        use these details to coordinate your trip, handle cancellations and
        provide support. The team may receive operational alerts on WhatsApp
        containing your booking ID, name, phone number and trip summary.
      </p>
      <p>
        We use a random browser identifier or signed-in identity to show your
        bookings. Anyone using the same browser profile may be able to see and
        cancel your bookings. Keep your booking ID for support. Clearing site
        data can remove access to your history on this device. Unfinished trip
        details expire after two hours.
      </p>
      <p>
        Our staff can enable browser notifications. These contain the event type
        and the last six characters of your booking ID. Passenger names,
        contacts and addresses are excluded. For enquiries on WhatsApp, your
        selected pickup, destination or hire duration, travel dates, time,
        optional flight or train number, vehicle preference and any estimate are
        passed to WhatsApp in a link. You can review the message before sending
        it to us. WhatsApp processes this information under its own privacy
        policy. You may call us instead. If you choose to open Google Maps, your
        pickup and destination are sent to Google to display directions.
      </p>
      <h2>Information We Collect</h2>

      <ul>
        <li>Name</li>
        <li>Mobile Number</li>
        <li>Email Address (if provided)</li>
        <li>Pickup and Destination Locations</li>
        <li>Device Information</li>
        <li>GPS Location (with your permission)</li>
        <li>Booking History</li>
      </ul>

      <h2>How We Use Your Information</h2>

      <ul>
        <li>Provide taxi booking services.</li>
        <li>Connect customers with drivers.</li>
        <li>Calculate fares and routes.</li>
        <li>Improve our services.</li>
        <li>Provide customer support.</li>
        <li>Prevent fraud and misuse.</li>
      </ul>

      <h2>Location Permission</h2>

      <p>
        Yatra 24-7 uses your device location only to provide ride booking,
        navigation and driver tracking. Your location is never accessed without
        your permission.
      </p>

      <h2>Information Sharing</h2>

      <p>
        We do not sell your personal information. Booking staff, assigned
        drivers and providers that host the website, store reservations or
        deliver notifications process the information needed for those tasks. We
        may also share information when required by law.
      </p>

      <h2>Data Security</h2>

      <p>
        We use reasonable technical and organizational measures to protect your
        information from unauthorized access or disclosure.
      </p>

      <h2>Your Rights</h2>

      <ul>
        <li>Request correction of your information.</li>
        <li>Request deletion of your account.</li>
        <li>Contact us regarding privacy concerns.</li>
      </ul>

      <h2>Contact Us</h2>

      <p>
        <strong>Email:</strong> Kumarshushant844@gmail.com
      </p>

      <p>
        <strong>Website:</strong> https://yatra24-7.com
      </p>

      <p>
        If you have any questions regarding this Privacy Policy, please contact
        us at <strong>Kumarshushant844@gmail.com</strong>.
      </p>
    </LegalPage>
  );
}
