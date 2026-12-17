"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { CHAMPIONSHIP_FAQS, type FAQItem } from "@/config/site-content";

export type { FAQItem };

export default function FAQAccordion({ items = CHAMPIONSHIP_FAQS }: { items?: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={idx}
            className={`rounded-2xl transition-all duration-200 border ${
              isOpen
                ? "bg-[#20255A]/90 border-gold/50 shadow-gold-glow"
                : "bg-[#161A40]/80 border-[rgba(217,178,111,0.18)] hover:border-gold/30"
            }`}
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 focus:outline-none"
              aria-expanded={isOpen}
            >
              <span className="text-base sm:text-lg font-serif font-bold text-gold-light flex items-center gap-3">
                <HelpCircle className="w-5 h-5 text-gold flex-shrink-0" />
                {item.question}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-gold transition-transform duration-300 flex-shrink-0 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-6 pb-6 pt-1 text-sm sm:text-base text-[#F4EFE3]/90 leading-relaxed border-t border-[rgba(217,178,111,0.15)] mt-1 animate-fadeIn">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
