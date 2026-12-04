import type { HandbookSection, HandbookTopic } from "../schema";

function normalize(text: string): string {
  return text
    .toLocaleLowerCase("id-ID")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function topicText(topic: HandbookTopic): string {
  return [
    topic.title,
    topic.description,
    ...(topic.steps ?? []),
    ...(topic.points ?? []),
    topic.note,
  ]
    .filter(Boolean)
    .join(" ");
}

function hasAll(text: string, terms: string[]): boolean {
  const haystack = normalize(text);
  return terms.every((term) => haystack.includes(term));
}

/**
 * The sections matching `query`. Every word must appear (any order, case and
 * accents ignored). A section whose title or intro matches is kept whole;
 * otherwise only its matching topics are kept, and it goes when none match.
 */
export function filterHandbook(sections: HandbookSection[], query: string): HandbookSection[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return sections;

  return sections.flatMap((section) => {
    const heading = `${section.title} ${section.intro} ${section.access ?? ""}`;
    if (hasAll(heading, terms)) return [section];
    const topics = section.topics.filter((topic) =>
      hasAll(`${section.title} ${topicText(topic)}`, terms)
    );
    return topics.length > 0 ? [{ ...section, topics }] : [];
  });
}
