import { Link } from "react-router-dom";

interface Props {
  en: boolean;
  heading: string;
  children: string;
  to: string;
  label: string;
}

export function ToolExample({ en, heading, children, to, label }: Props) {
  return (
    <section className="tg-example-note" aria-labelledby="example-note-title">
      <h2 id="example-note-title">{heading}</h2>
      <p>{children}</p>
      <Link to={to} target="_blank" rel="noopener noreferrer">
        {label} <span aria-hidden="true">↗</span>
        <span className="sr-only">{en ? " (opens in a new tab)" : " (откроется в новой вкладке)"}</span>
      </Link>
    </section>
  );
}
