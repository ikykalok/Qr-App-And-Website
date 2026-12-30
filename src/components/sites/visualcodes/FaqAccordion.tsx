"use client";

import { useState } from "react";
import { SHARED_FAQ_ITEMS } from "@/data/visualcodes/shared";

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq" aria-label="Frequently asked questions">
      <div className="faq-heading-row">
        <h2 className="faq-section-title">Frequently asked questions</h2>
        <span className="faq-count mono">{SHARED_FAQ_ITEMS.length} answers</span>
      </div>
      <div className="faq-list glass-panel">
        {SHARED_FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className={`faq-item ${isOpen ? "open" : ""}`}>
              <h3 className="faq-question">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  <span className="faq-icon" aria-hidden="true" />
                </button>
              </h3>
              <div className="faq-panel">
                <div className="faq-panel-inner">
                  <p className="faq-answer">{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
