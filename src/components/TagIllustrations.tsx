// Small inline illustrations keep the editor usable without external images or fonts.
export function TagIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 176" className="tg-hero-art" fill="none">
      <defs>
        <linearGradient id="tg-surface" x1="0" x2=".8" y1="0" y2="1">
          <stop stopColor="#79afff"/><stop offset=".46" stopColor="#326bff"/><stop offset="1" stopColor="#1243f7"/>
        </linearGradient>
        <linearGradient id="tg-edge" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#2750ed"/><stop offset=".34" stopColor="#002dcb"/><stop offset=".74" stopColor="#215dff"/><stop offset="1" stopColor="#7ea7ff"/>
        </linearGradient>
        <linearGradient id="tg-ice" x1=".2" y1="0" x2=".95" y2=".88">
          <stop stopColor="#f4fbff"/><stop offset="1" stopColor="#b0d2ff"/>
        </linearGradient>
        <linearGradient id="tg-lilac" x1="0" y1="0" x2=".7" y2="1">
          <stop stopColor="#f3f0ff"/><stop offset="1" stopColor="#b89aff"/>
        </linearGradient>
        <filter id="tg-blur" x="-60%" y="-200%" width="220%" height="500%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <path id="tg-spark" d="M0 -12Q1 -2 12 0Q1 1 0 12Q-1 1 -12 0Q-1 -1 0 -12"/>
        <path id="tg-mark" d="M-13 -23V23M13 -23V23M-24 -10H24M-24 10H24" strokeWidth="9" strokeLinecap="round"/>
      </defs>
      <ellipse cx="198" cy="148" rx="74" ry="7" filter="url(#tg-blur)" fill="#4367ec" opacity=".26"/>
      <path d="M3 118C45 132 102 121 97 91C92 61 48 76 72 102S195 116 252 78S326 23 350 45" stroke="#709afa" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round"/>
      <g transform="translate(207 87) rotate(23) skewX(-5)">
        <rect x="-16" y="-55" width="91" height="101" rx="22" fill="#9d80ec"/>
        <rect x="-18" y="-59" width="91" height="101" rx="22" fill="url(#tg-lilac)" stroke="#d3bcff" strokeWidth="2"/>
        <path d="M45 -35h11M45 -24h11M45 -13h11" stroke="white" opacity=".75" strokeWidth="4" strokeLinecap="round"/>
      </g>
      <g transform="translate(165 94) rotate(-23)">
        <rect x="-51" y="-43" width="100" height="91" rx="21" fill="#8bbafc"/>
        <rect x="-51" y="-48" width="100" height="91" rx="21" fill="url(#tg-ice)" stroke="#e1efff" strokeWidth="2"/>
      </g>
      <g transform="translate(192 78) rotate(-10) skewX(-7)">
        <rect x="-54" y="-47" width="112" height="108" rx="25" fill="url(#tg-edge)"/>
        <rect x="-57" y="-55" width="112" height="108" rx="25" fill="url(#tg-surface)" stroke="#709aff" strokeWidth="1.5"/>
        <path d="M-54 9V-27Q-54 -52 -29 -52H25" stroke="white" opacity=".46" strokeWidth="2.5" strokeLinecap="round"/>
        <g transform="skewX(-11) scale(1.17)">
          <use href="#tg-mark" y="3" x="1" stroke="#0034c0" opacity=".74"/>
          <use href="#tg-mark" y="-1" stroke="#f9fcff"/>
        </g>
      </g>
      <use href="#tg-spark" transform="translate(109 36) scale(1.07)" fill="#5f85ff"/>
      <use href="#tg-spark" transform="translate(89 49) scale(.5)" fill="#91adff"/>
      <use href="#tg-spark" transform="translate(303 121) scale(1.28)" fill="#9875fa"/>
      <circle cx="318" cy="102" r="3" fill="#73a6ff"/>
    </svg>
  );
}

export function EmptyTagsIllustration() {
  return (
    <svg className="tg-empty-art" aria-hidden="true" viewBox="0 0 126 86" fill="none">
      <g stroke="currentColor" strokeLinejoin="round" strokeWidth="1.9" strokeLinecap="round">
        <path d="M32 13h12l23 24-23 23L23 38q-3-3-3-7V19q0-6 6-6z" fill="currentColor" opacity=".12" transform="rotate(-16 50 42)"/>
        <path d="M45 32V16a5 5 0 0 1 5-5h19a9 9 0 0 1 6 3l28 28a6 6 0 0 1 0 9L81 73a6 6 0 0 1-9 0L48 46q-3-3-3-8z" fill="var(--tg-panel)" transform="rotate(-16 72 43)"/>
        <path d="M59 19H42a6 6 0 0 0-6 6v18q0 4 3 7l26 26q4 4 9 0l21-21q4-4 0-8L69 22q-3-3-10-3z" fill="var(--tg-soft)"/>
        <circle cx="49" cy="32" r="4" fill="var(--tg-panel)" />
        <path d="M61 49l16 7m-12-15 16 7m-10-7-8 15m16-11-8 15M14 54v10m-5-5h10M107 13v12m-6-6h12"/>
      </g>
    </svg>
  );
}
