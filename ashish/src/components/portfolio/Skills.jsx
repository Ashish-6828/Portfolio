import React from "react";
import { PixelSprite, ToolIcon, pad2 } from "./Shared";

export function Skills({ data }) {
  const { skills, keyboard, sections } = data;
  const sec = sections.skills;

  return (
    <section className="skills" id="skills" data-theme="dark">
      <div className="wrap skills-grid">
        <div className="skills-left">
          <div className="sec-head">
            <div className="sec-label" data-reveal="">
              <span>[02]</span> {sec.label}
            </div>
            <h2 className="sec-title" data-reveal="">
              <span data-scramble="">{sec.title}</span>
            </h2>
            <p className="sec-sub" data-reveal="">
              {sec.sub}
            </p>
          </div>
          <div className="skill-list" id="inventory">
            {skills.map((sk, idx) => (
              <div className="skill-row" data-reveal="" data-area={idx} key={idx}>
                <span className="skill-idx">{pad2(idx + 1)}</span>
                <div className="skill-main">
                  <h3 className="skill-name">
                    {sk.area}
                    <span className="slot-count">×{sk.tools.length}</span>
                  </h3>
                  <div className="tools">
                    {sk.tools.map(tool => (
                      <span className="tool" data-tool={tool} key={tool}>
                        <ToolIcon tool={tool} keyboard={keyboard} />
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="skill-sprite">
                  <PixelSprite name={sk.sprite} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="skills-right">
          <div className="kb-dock" id="kbDock" aria-hidden="true">
            <span className="kb-dock-tag tl">
              {keyboard.length} keys · {skills.length} areas
            </span>
            <span className="kb-dock-tag br">{sec.dockHint}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
