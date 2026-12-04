import { useState } from "react";
import { Card, PageHeader } from "./components/ui";
import { GLOSSARY, REFERENCE_CARDS } from "./referenceContent";

export function ReferenceView() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const has = (t: string) => t.toLowerCase().includes(q);
  const cards = q ? REFERENCE_CARDS.filter((c) => has(c.title) || has(c.body) || c.rows.some(([a, b]) => has(a) || has(b))) : REFERENCE_CARDS;
  const glossary = q ? GLOSSARY.filter((g) => has(g.term) || has(g.definition)) : GLOSSARY;

  return (
    <div className="page">
      <PageHeader title="Reference" subtitle="Theory cards and a glossary." />
      <label className="field search">
        <span className="sr-only">Filter cards and glossary</span>
        <input type="search" className="text-input" placeholder="Filter cards & glossary…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      <div className="ref-grid">
        {cards.map((c) => (
          <Card key={c.title} title={c.title}>
            <p className="muted">{c.body}</p>
            {c.rows.length > 0 && (
              <dl className="ref-rows">
                {c.rows.map(([a, b]) => (
                  <div key={a}>
                    <dt>{a}</dt>
                    <dd>{b}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
        ))}
      </div>

      {glossary.length > 0 && (
        <Card title="Glossary">
          <dl className="glossary">
            {glossary.map((g) => (
              <div key={g.term}>
                <dt>{g.term}</dt>
                <dd className="muted">{g.definition}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {cards.length === 0 && glossary.length === 0 && <p className="muted">Nothing matches “{query}”.</p>}
    </div>
  );
}
