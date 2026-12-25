import { Fragment } from "react";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function queryTerms(query?: string): string[] {
  const trimmed = query?.trim();
  if (!trimmed) return [];
  const parts = trimmed
    .split(/[\s,，、;；]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const unique = Array.from(new Set([trimmed, ...parts]));
  return unique.sort((a, b) => b.length - a.length).slice(0, 12);
}

export function HighlightText({
  text,
  query,
}: {
  text: string;
  query?: string;
}) {
  const terms = queryTerms(query);
  if (!terms.length || !text) return <>{text}</>;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const segments = text.split(pattern);
  if (segments.length <= 1) return <>{text}</>;
  return (
    <>
      {segments.map((segment, index) =>
        index % 2 === 1 ? (
          <mark className="match-highlight" key={index}>
            {segment}
          </mark>
        ) : (
          <Fragment key={index}>{segment}</Fragment>
        ),
      )}
    </>
  );
}
