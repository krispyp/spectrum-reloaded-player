const paths = {
  load: "M3 5h18v14H3z M7 19l2-4h6l2 4 M7 10a1 1 0 1 0 2 0 1 1 0 0 0-2 0h10a1 1 0 1 0-2 0 1 1 0 0 0 2 0",
  remove: "M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7",
  eject: "M3 15l9-11 9 11H3z M3 20h18",
  exit: "M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5",
  restart: "M4 10a8.5 8.5 0 1 1 1 7 M4 4v6h6",
  pause: "M6 4h3v16H6z M15 4h3v16h-3z",
  resume: "M6 4l14 8-14 8z",
  tools: "M21 7a6 6 0 0 1-8 7L6 21a2.83 2.83 0 0 1-4-4l7-7a6 6 0 0 1 8-7l-4 4 4 4z",
  settings: "M10 2h4l.7 2.5 2 .9L19 4.2 21 8l-2 1.8v4.4l2 1.8-2 3.8-2.3-1.2-2 .9L14 22h-4l-.7-2.5-2-.9L5 19.8 3 16l2-1.8V9.8L3 8l2-3.8 2.3 1.2 2-.9z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  shrink: "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  cheats: "M7 6h10q3 0 4 5l1 6q0 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-6q1-5 4-5z M6 11h4m-2-2v4m7-1h.3m2-2h.3",
}

export function PlayerIcon({name}: {name:keyof typeof paths}) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
    fill={name==="pause" || name==="resume" ? "currentColor" : "none"}
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}
