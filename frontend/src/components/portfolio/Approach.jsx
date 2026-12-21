import React, { Fragment } from "react";
import { RichText } from "./Shared";

function StatValue({ parts }) {
  return parts.map((part, i) => {
    if (typeof part === "string") return part;
    if (part.count === undefined) return <small key={i}>{part.small}</small>;
    return (
      <span key={i} data-count={part.count}>
        0
      </span>
    );
  });
}

export function Approach({ data }) {
  const ap = data.approach;
  const words = ap.lead.trim().split(/\s+/);

  return (
    <section className="approach" id="about" data-theme="light">
      <div className="wrap">
        <div className="sec-label" data-reveal="">
          <span>[00]</span> {ap.label}
        </div>
        <p className="approach-lead" data-words="">
          {words.map((w, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span className="w">{w}</span>
            </Fragment>
          ))}
        </p>
        <div className="approach-cols">
          {ap.columns.map((col, i) => (
            <p key={i} data-reveal="">
              <RichText text={col} />
            </p>
          ))}
        </div>
        <div className="stats">
          {ap.stats.map((st, i) => (
            <div key={i} className={`stat${st.neon ? " stat-neon" : ""}`} data-reveal="">
              <div className="stat-num">
                <StatValue parts={st.value} />
              </div>
              <p>{st.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
