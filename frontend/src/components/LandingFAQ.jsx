import { useId, useRef, useState } from "react";
import { Bot, Minus, Plus } from "lucide-react";
import { faqs } from "../data/landingData.js";
import "./LandingFAQ.css";

export default function LandingFAQ({ onOpenAssistant, assistantOpen }) {
  const id = useId();
  const [openIndex, setOpenIndex] = useState(null);
  const buttons = useRef([]);

  function handleKeyDown(event, index) {
    let nextIndex;
    switch (event.key) {
      case "ArrowDown":
        nextIndex = (index + 1) % faqs.length;
        break;
      case "ArrowUp":
        nextIndex = (index - 1 + faqs.length) % faqs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = faqs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    buttons.current[nextIndex]?.focus();
  }

  return (
    <section className="faq-section landing-faq" aria-labelledby={`${id}-title`}>
      <div className="landing-faq-summary">
        <span className="section-kicker">PUSAT BANTUAN WARGA</span>
        <h2 id={`${id}-title`}>Pertanyaan yang Sering Diajukan</h2>
        <p>Cari tahu cara menyampaikan pengaduan, mengusulkan aspirasi, dan memantau laporan melalui layanan PAVO.</p>

        <aside className="landing-faq-help" aria-labelledby={`${id}-help`}>
          <span className="landing-faq-help-icon"><Bot size={21} aria-hidden="true" /></span>
          <div className="landing-faq-help-copy">
            <h3 id={`${id}-help`}>Belum menemukan jawaban?</h3>
            <p>PAVO Assistant bisa memandu Anda mencari informasi atau menyiapkan laporan.</p>
            <button
              className="button button-dark"
              type="button"
              onClick={onOpenAssistant}
              aria-expanded={assistantOpen}
              aria-controls={assistantOpen ? "pavo-chat-panel" : undefined}
            >
              Tanya PAVO Assistant
            </button>
          </div>
        </aside>
      </div>

      <div className="landing-faq-list">
        {faqs.map(({ question, answer }, index) => {
          const expanded = openIndex === index;
          const buttonId = `${id}-question-${index}`;
          const panelId = `${id}-answer-${index}`;
          return (
            <div className={`landing-faq-item${expanded ? " is-open" : ""}`} key={question}>
              <h3>
                <button
                  ref={(node) => { buttons.current[index] = node; }}
                  type="button"
                  id={buttonId}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex((current) => current === index ? null : index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  {question}
                  <span className="landing-faq-indicator" aria-hidden="true">
                    {expanded ? <Minus size={16} /> : <Plus size={16} />}
                  </span>
                </button>
              </h3>
              <div
                id={panelId}
                className="landing-faq-panel"
                role="region"
                aria-labelledby={buttonId}
                aria-hidden={!expanded}
                inert={!expanded}
              >
                <div><p>{answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
