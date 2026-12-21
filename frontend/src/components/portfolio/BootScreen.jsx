import React from "react";

export function BootScreen({ meta, error }) {
  return (
    <div className="boot" id="boot" aria-hidden="true">
      <div className="boot-grid" id="bootGrid" />
      <div className="boot-ui">
        <div className="boot-line">
          <span className="px">{meta?.initials}</span>
          <span>/ portfolio {meta?.version}</span>
        </div>
        <div className="boot-count">
          <span id="bootNum">00</span>
          <small>%</small>
        </div>
        <div className="boot-bar">
          <i id="bootBar" />
        </div>
        <div className="boot-line dim">
          <span>{error ? "error: couldn't load the profile, please refresh" : meta?.bootLine}</span>
        </div>
      </div>
    </div>
  );
}
