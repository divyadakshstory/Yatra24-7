"use client";
import { useState } from "react";
import {
  PlaneTakeoff,
  TrainFront,
  HeartHandshake,
  BriefcaseBusiness,
  MessageCircle,
} from "lucide-react";
import { whatsapp } from "../rides.mjs";
const services = [
  {
    mode: "airport",
    Icon: PlaneTakeoff,
    name: ["Airport", "एयरपोर्ट"],
    title: ["Airport transfers", "एयरपोर्ट पिकअप और ड्रॉप"],
    body: [
      "Flying into Patna or Darbhanga? Add your flight number and pickup time so the driver can meet you at the right terminal.",
      "पटना या दरभंगा की फ़्लाइट है? फ़्लाइट नंबर और पिकअप का समय भरें ताकि ड्राइवर सही टर्मिनल पर आपसे मिल सके।",
    ],
    action: ["Plan an airport ride", "एयरपोर्ट कैब बुक करें"],
  },
  {
    mode: "railway",
    Icon: TrainFront,
    name: ["Railway", "रेलवे"],
    title: ["Station pickups and drops", "स्टेशन से पिकअप और ड्रॉप"],
    body: [
      "Enter the station and train number. Add the exit gate or meeting point as your pickup address.",
      "स्टेशन और ट्रेन नंबर भरें। गेट या मिलने की जगह का पता पिकअप में भरें।",
    ],
    action: ["Plan a station ride", "स्टेशन कैब बुक करें"],
  },
  {
    Icon: HeartHandshake,
    name: ["Weddings", "शादी"],
    title: ["Cabs for wedding guests", "मेहमानों के लिए कैब"],
    body: [
      "Arrange pickups from the station, hotel or home. Tell us the event dates, venues and how many guests are travelling.",
      "स्टेशन, होटल या घर से मेहमानों के लिए कैब बुक करें। हमें कार्यक्रम की तारीख, जगह और मेहमानों की संख्या बताएं।",
    ],
    action: ["Plan on WhatsApp", "WhatsApp पर बात करें"],
    request: [
      "Hello Yatra 24-7, I need cabs for wedding guests. Please share availability and a quote.",
      "नमस्ते, शादी के मेहमानों के लिए कैब चाहिए। कृपया उपलब्धता और किराया बताएं।",
    ],
  },
  {
    Icon: BriefcaseBusiness,
    name: ["Business", "बिज़नेस"],
    title: ["Business travel", "बिज़नेस ट्रैवल"],
    body: [
      "Travelling for a meeting or arranging a team visit? Send your schedule, stops and passenger count for a quote.",
      "मीटिंग या टीम की यात्रा के लिए समय, रास्ते में पड़ने वाले स्टॉप और यात्रियों की संख्या भेजकर किराया पूछें।",
    ],
    action: ["Ask on WhatsApp", "WhatsApp पर पूछें"],
    request: [
      "Hello Yatra 24-7, please help me arrange a business trip. I would like to check availability and the fare.",
      "नमस्ते, बिज़नेस ट्रिप के लिए कैब चाहिए। कृपया उपलब्धता और किराया बताएं।",
    ],
  },
];
export default function Services({ lang, plan, standalone = false }) {
  const [index, setIndex] = useState(0);
  const current = services[index];
  return (
    <section id="services" className="services">
      <div className="wrap section">
        <div className="heading">
          {standalone ? (
            <h1>{lang ? "हमारी सेवाएँ" : "Our services"}</h1>
          ) : (
            <h2>{lang ? "हमारी सेवाएँ" : "Our services"}</h2>
          )}
          <div
            className="service-tabs"
            role="group"
            aria-label={lang ? "सेवा चुनें" : "Select a service"}
          >
            {services.map(({ Icon, name }, i) => (
              <button
                key={name[0]}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                <Icon size={20} />
                {name[lang]}
              </button>
            ))}
          </div>
        </div>
        {standalone && (
          <div className="more-services">
            {[
              ["one", "One way", "एक तरफ़"],
              ["round", "Round trip", "आना-जाना"],
              ["local", "Hourly rental", "घंटे के हिसाब से रेंटल"],
            ].map(([mode, en, hi]) => (
              <button key={mode} onClick={() => plan(mode)}>
                {lang ? hi : en}
              </button>
            ))}
          </div>
        )}
        <div className="service-story" key={index}>
          <div className={"service-view scene-" + index} aria-hidden="true">
            <img
              src="/services.webp"
              width="1536"
              height="1024"
              alt=""
              loading="lazy"
            />
          </div>
          <div className="service-copy" aria-live="polite">
            <h3>{current.title[lang]}</h3>
            <p>{current.body[lang]}</p>
            {current.mode ? (
              <button
                className="action blue"
                onClick={() => plan(current.mode)}
              >
                {current.action[lang]}
              </button>
            ) : (
              <a
                href={whatsapp(current.request[lang])}
                className="action blue"
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={19} />
                {current.action[lang]}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
