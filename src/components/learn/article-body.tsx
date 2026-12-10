import { Fragment } from "react";
import { parseArticle } from "@/lib/learn/select";

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

/** Texto do artigo: subtítulos, parágrafos e listas, sem HTML. */
export function ArticleBody({ body }: { body: string }) {
  return (
    <div className="flex flex-col gap-4 text-lg leading-relaxed">
      {parseArticle(body).map((b, i) =>
        b.kind === "heading" ? (
          <h2 key={i} className="mt-2 text-2xl font-semibold">
            {b.text}
          </h2>
        ) : b.kind === "list" ? (
          <ul key={i} className="list-disc space-y-2 pl-6">
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.text)}</p>
        ),
      )}
    </div>
  );
}
