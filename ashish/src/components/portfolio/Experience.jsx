import React from "react";
import { CompanyLogo } from "./Shared";

export function Experience({ data }) {
  const sec = data.sections.experience;
  return (
    <section className="exp" id="experience" data-theme="dark">
      <div className="wrap exp-grid">
        <div className="exp-side">
          <div className="sec-label" data-reveal="">
            <span>[03]</span> {sec.label}
          </div>
          <h2 className="sec-title" data-reveal="">
            <span data-scramble="">{sec.title}</span>
          </h2>
          <p className="sec-sub" data-reveal="">
            {sec.sub}
          </p>
        </div>

        <div className="exp-list">
          <div className="exp-line" aria-hidden="true">
            <i id="expFill" />
          </div>
          {data.experience.map((job, idx) => {
            const badge = [job.employmentType, job.workMode].filter(Boolean).join(" · ");
            return (
              <article className="job" data-reveal="" key={idx}>
                <span className="job-node" aria-hidden="true" />
                <div className="job-meta">
                  <span className="save">
                    {job.save || `SAVE_${String(data.experience.length - idx).padStart(2, "0")}`}
                  </span>
                  <span>{job.period}</span>
                  {badge && <span className="job-badge">{badge}</span>}
                  {job.current && (
                    <span className="live">
                      <i className="blink" />
                      Now
                    </span>
                  )}
                </div>
                <h3 className="job-role">{job.role}</h3>
                <div className="job-co">
                  <CompanyLogo
                    src={job.logo}
                    alt={job.companyName ? `${job.companyName} logo` : ""}
                    className="co-logo-job"
                    size={160}
                  />
                  {job.companyUrl ? (
                    <a href={job.companyUrl} target="_blank" rel="noopener">
                      {job.company} ↗
                    </a>
                  ) : (
                    job.company
                  )}
                  {job.place && <span> · {job.place}</span>}
                </div>
                {job.summary && <p className="job-sum">{job.summary}</p>}
                {job.points && job.points.length > 0 && (
                  <ul className="job-points">
                    {job.points.map((pt, pi) => (
                      <li key={pi}>{pt}</li>
                    ))}
                  </ul>
                )}
                {job.skills && job.skills.length > 0 && (
                  <div className="job-skills">
                    {job.skills.map((sk, si) => (
                      <span key={si}>{sk}</span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
