import React from "react";
import { CompanyLogo, PixelSprite, pad2 } from "./Shared";

export function Education({ data }) {
  const sec = data.sections.education;
  const achievements = data.achievements || [];
  const edu = (data.education || [])[0];
  const recLabel = sec.recognitionLabel || "Achievements";

  return (
    <section className="edu" id="education" data-theme="light">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-label" data-reveal="">
            <span>[04]</span> {sec.label}
          </div>
          <h2 className="sec-title" data-reveal="">
            <span data-scramble="">{sec.title}</span>
          </h2>
          {sec.sub && (
            <p className="sec-sub" data-reveal="">
              {sec.sub}
            </p>
          )}
        </div>

        <div className="edu-row">
          {edu && (
            <div className="edu-col edu-col-ug">
              <div className="ach-head" data-reveal="">
                <span className="ach-label">{sec.label || "Education"}</span>
              </div>
              <article className="ach" data-reveal="">
                <div className="ach-sprite" data-sprite={edu.sprite}>
                  <PixelSprite name={edu.sprite || "cap"} />
                </div>
                <div className="ach-body">
                  <div className="ach-meta">
                    <span className="ach-year">{edu.years}</span>
                  </div>
                  <h4>{edu.degree}</h4>
                  <div className="ach-school">
                    <CompanyLogo
                      src={edu.logo}
                      alt={edu.school ? `${edu.school} logo` : ""}
                      className="co-logo-inline"
                      size={64}
                    />
                    {edu.school}
                  </div>
                  {edu.score && (
                    <div className="ach-score">
                      <span>{edu.scoreLabel}</span>
                      <b>{edu.score}</b>
                    </div>
                  )}
                </div>
              </article>
            </div>
          )}

          {achievements.length > 0 && (
            <div className="edu-col edu-col-ach">
              <div className="ach-head" data-reveal="">
                <span className="ach-label">{recLabel}</span>
                <span className="ach-count">{pad2(achievements.length)} unlocked</span>
              </div>
              <article className="ach ach-list" data-reveal="">
                {achievements.map((ach, i) => (
                  <div className="ach-item" key={i}>
                    <div className="ach-sprite" data-sprite={ach.sprite}>
                      <PixelSprite name={ach.sprite} />
                    </div>
                    <div className="ach-body">
                      <div className="ach-meta">
                        <span className="ach-year">{ach.year}</span>
                        <span>{ach.org}</span>
                      </div>
                      <h4>{ach.title}</h4>
                      <p>{ach.desc}</p>
                    </div>
                  </div>
                ))}
              </article>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
