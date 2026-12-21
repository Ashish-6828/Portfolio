import React, { useEffect, useLayoutEffect, useState } from "react";
import { DEFAULT_PORTFOLIO, applyPortfolioTheme, loadPortfolio } from "../../utils/portfolioLoader";
import { initPortfolioEffects } from "../../utils/portfolioEffects";
import { BootScreen } from "./BootScreen";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { Marquee } from "./Marquee";
import { Approach } from "./Approach";
import { Skills } from "./Skills";
import { Work } from "./Work";
import { Experience } from "./Experience";
import { Education } from "./Education";
import { Contact } from "./Contact";
import { Footer } from "./Footer";
import { Chatbot } from "./Chatbot";

function PortfolioShell({ data }) {
  useLayoutEffect(() => initPortfolioEffects(data), [data]);

  return (
    <>
      <div className="bg-grid" aria-hidden="true" />
      <canvas id="scene" aria-hidden="true" />
      <canvas id="trail" aria-hidden="true" />
      <div className="kb-tip" id="kbTip" aria-hidden="true" />
      <Navbar data={data} />
      <main id="top">
        <Hero data={data} />
        <Marquee data={data} />
        <Approach data={data} />
        <Skills data={data} />
        <Work data={data} />
        <Experience data={data} />
        <Education data={data} />
        <Contact data={data} />
        <Footer data={data} />
      </main>
      <Chatbot data={data} />
    </>
  );
}

export function PortfolioApp() {
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let mounted = true;
    loadPortfolio()
      .then(({ data, source }) => {
        if (!mounted) return;
        applyPortfolioTheme(data);
        if (source !== "static") {
          document.documentElement.dataset.source = source;
        }
        if (data.meta) {
          document.title = data.meta.title;
          const desc = document.querySelector('meta[name="description"]');
          if (desc && data.meta.description) desc.setAttribute("content", data.meta.description);
        }
        if (data.profile?.avatarUrl) {
          const icon = document.querySelector('link[rel="icon"]');
          if (icon) icon.setAttribute("href", data.profile.avatarUrl);
          const appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
          if (appleIcon) appleIcon.setAttribute("href", data.profile.avatarUrl);
        }
        setState({ data, error: null });
      })
      .catch(err => {
        console.error("[portfolio] could not load content:", err);
        if (mounted) setState({ data: null, error: err });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const bootMeta = state.data?.meta || window.__PORTFOLIO_META__ || DEFAULT_PORTFOLIO.meta;

  return (
    <>
      <BootScreen meta={bootMeta} error={state.error} />
      {state.data && <PortfolioShell data={state.data} />}
    </>
  );
}
