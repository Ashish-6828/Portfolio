import React, { Fragment } from "react";

function MarqueeTrack({ items, sep, dir }) {
  const renderItems = prefix =>
    items.map((item, i) => (
      <Fragment key={`${prefix}${i}`}>
        <span>{item}</span>
        <b>{sep}</b>
      </Fragment>
    ));

  return (
    <div className="band-track" data-marquee={dir}>
      {renderItems("a")}
      {renderItems("d")}
    </div>
  );
}

export function Marquee({ data }) {
  const { tech, mottos } = data.marquee;
  return (
    <div className="bands" aria-hidden="true">
      <div className="band band-ink">
        <MarqueeTrack items={tech} sep="✦" dir="1" />
      </div>
      <div className="band band-neon">
        <MarqueeTrack items={[...mottos, ...mottos]} sep="■" dir="-1" />
      </div>
    </div>
  );
}
