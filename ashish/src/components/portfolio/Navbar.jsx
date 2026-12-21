import React from "react";

export function Navbar({ data }) {
  const { meta } = data;
  const email = data.config?.email;
  const nav =
    data.nav && data.nav.length
      ? data.nav
      : [
          { id: "work", href: "#work", label: "Work" },
          { id: "skills", href: "#skills", label: "Skills" },
          { id: "experience", href: "#experience", label: "Experience" },
          { id: "education", href: "#education", label: "Education" },
          { id: "contact", href: "#contact", label: "Contact" }
        ];

  return (
    <>
      <header className="nav" id="nav">
        <a href="#top" className="logo" data-link="">
          <span className="logo-text">{meta?.logo || "<Ashish/K>"}</span>
        </a>
        <nav className="nav-links" aria-label="Primary">
          {nav.map(item => (
            <a key={item.href} href={item.href} data-link="">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="nav-meta">
          <a href="#contact" className="nav-btn nav-btn-solid" data-link="">
            Enquiry
          </a>
          {email && (
            <a href={`mailto:${email}`} className="nav-btn">
              Email
            </a>
          )}
        </div>
        <button className="nav-burger" id="burger" aria-label="Open menu" aria-expanded="false">
          <i />
          <i />
        </button>
      </header>
      <div className="mnav" id="mnav">
        {nav.map(item => (
          <a key={item.href} href={item.href} data-link="">
            {item.label}
          </a>
        ))}
      </div>
    </>
  );
}
