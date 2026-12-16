const paths = {
  "ui-ux-design": "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4M11 19h2",
  "branding-identity": "M3 3l14 4 3 8-5 5-8-3L3 3Zm0 0 7.5 7.5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-1 10 9-9",
  "web-design-landing": "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm-2 5h20M6 6.5h.2M9 6.5h.2M8 9v11",
  "3d-motion-graphics": "m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10",
  "packaging-label": "M4 8h16v13H4zM3 4h18v4H3zM10 12h4",
  spark: "M10 3c1.2 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8Zm9-2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  up: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  sliders: "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  undo: "M4 5v6h6M4 11a8 8 0 1 1 2 8",
  chart: "M3 3v18h18M7 15l4-5 4 2 6-7m-5 0h5v5",
  menu: "M3 6h18M3 12h18M3 18h18",
  hash: "M10 3 6 21M18 3l-4 18M4 9h17M3 15h17",
  cup: "M4 9h14v6a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6zM18 9a4 4 0 1 1 0 8M8 3v2m4-2v2",
  plus: "M5 12h14M12 5v14",
  cross: "M6 6l12 12M6 18 18 6",
  check: "m4 12 5 5L20 6",
  copy: "M10 9h9q2 0 2 2v8q0 2-2 2h-9q-2 0-2-2v-8q0-2 2-2ZM4 15H3V4q0-1 1-1h11v2",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
};

export type ToolIconName = keyof typeof paths;

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
