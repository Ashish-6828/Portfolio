import React, { useState } from "react";
import { CompanyLogo, PixelSprite, pad2 } from "./Shared";

function ProjectCard({ project }) {
  const [imgErr, setImgErr] = useState(false);
  const hasImg = Boolean(project.image && !imgErr);

  return (
    <article className="pcard" data-tone={project.tone}>
      <div className={`pcard-art${hasImg ? " has-img" : ""}`}>
        {hasImg ? (
          <img
            className="pcard-cover"
            src={project.image}
            alt={project.title}
            loading="lazy"
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="pcard-sprite">
            <PixelSprite name={project.sprite} />
          </div>
        )}
        {project.companyLogo && (
          <span className="pcard-co" title={project.company || ""}>
            <CompanyLogo
              src={project.companyLogo}
              alt={project.company ? `${project.company} logo` : ""}
              className=""
            />
          </span>
        )}
        <span className="pcard-kind">{project.kind}</span>
      </div>

      <div className="pcard-body">
        <h3 className="pcard-title">{project.title}</h3>
        {project.tagline && <div className="pcard-tag">{project.tagline}</div>}
        <p className="pcard-desc">{project.desc}</p>
        {project.highlights && project.highlights.length > 0 && (
          <ul className="pcard-highlights">
            {project.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        )}
        {project.stack && project.stack.length > 0 && (
          <div className="stack-chips">
            {project.stack.map((st, i) => (
              <span key={i}>{st}</span>
            ))}
          </div>
        )}
        <div className="pcard-links">
          {project.links && project.links.length ? (
            project.links.map((lk, i) => (
              <a
                key={i}
                className={`plink${lk.primary ? " primary" : ""}`}
                href={lk.href}
                target="_blank"
                rel="noopener"
              >
                {lk.label} ↗
              </a>
            ))
          ) : (
            <span className="plink-none">Client project · links not public</span>
          )}
        </div>
      </div>
    </article>
  );
}

function WorkbenchCard({ category, index, total }) {
  const count = category.items.length;
  return (
    <article className="scard" style={{ "--i": index }}>
      <div className="scard-inner">
        <div className="scard-side">
          <div className="scard-label">
            Category {pad2(index + 1)} / {pad2(total)}
          </div>
          <div className="scard-sprite">
            <PixelSprite name={category.sprite} />
          </div>
          <h3 className="scard-title">{category.title}</h3>
          {category.note && <p className="scard-note">{category.note}</p>}
          <span className="scard-count">
            {pad2(count)}
            {count === 1 ? " project" : " projects"}
          </span>
        </div>
        <div className={`scard-items${count < 3 ? " few" : ""}`}>
          {category.items.map((item, i) => (
            <div className="sitem" key={i}>
              <div className="sitem-top">
                <span className="sitem-name">
                  <CompanyLogo
                    src={item.companyLogo}
                    alt={item.company ? `${item.company} logo` : ""}
                    className="co-logo-inline"
                    size={64}
                  />
                  {item.name}
                </span>
                <span className="sitem-links">
                  {(item.links || []).map((lk, li) => (
                    <a key={li} href={lk.href} target="_blank" rel="noopener">
                      {lk.label} ↗
                    </a>
                  ))}
                </span>
              </div>
              {item.what && <p className="sitem-what">{item.what}</p>}
              {item.stack && <span className="sitem-stack">{item.stack}</span>}
            </div>
          ))}
        </div>
        <span className="scard-num" aria-hidden="true">
          {pad2(index + 1)}
        </span>
      </div>
    </article>
  );
}

export function Work({ data }) {
  const { featured, sections } = data;
  const workbench = (data.workbench || []).filter(c => c.items && c.items.length);
  const workSec = sections.work;
  const benchSec = sections.bench;

  return (
    <section className="work" id="work" data-theme="light">
      <div className="hwork" id="hwork">
        <div className="hwork-track" id="hworkTrack">
          <div className="hwork-intro">
            <div className="sec-label">
              <span>[01]</span> {workSec.label}
            </div>
            <h2 className="sec-title big">
              <span data-scramble="">{workSec.title}</span>
            </h2>
            <p className="sec-sub">{workSec.sub}</p>
            <div className="hwork-hint">
              <span className="arrow-px" /> {workSec.hint}
            </div>
            <div className="hwork-counter">
              <span id="workIdx">01</span> / <span id="workTotal">{pad2(featured.length)}</span>
            </div>
          </div>
          {featured.map((proj, i) => (
            <ProjectCard key={proj.slug || proj.title || i} project={proj} />
          ))}
        </div>
        <div className="hwork-bar">
          <i id="workBar" />
        </div>
      </div>

      {workbench.length > 0 && (
        <div className="wrap bench">
          <div className="bench-head">
            <div className="sec-label" data-reveal="">
              <span>[01.b]</span> {benchSec.label}
            </div>
            <h3 className="bench-heading" data-reveal="">
              {benchSec.heading}
            </h3>
            {benchSec.sub && (
              <p className="sec-sub" data-reveal="">
                {benchSec.sub}
              </p>
            )}
          </div>
          <div className="stack" id="stack">
            {workbench.map((cat, idx) => (
              <WorkbenchCard key={cat.title || idx} category={cat} index={idx} total={workbench.length} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
