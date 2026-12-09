import { useState } from "react";

const resources = [
  {
    name: "988 Lifeline",
    type: "24/7",
    info: "Call or text anytime, free and private.",
    link: "tel:988",
    cta: "Call or text 988",
    keywords: [
      "crisis",
      "suicide",
      "suicidal",
      "anxiety",
      "anxious",
      "depressed",
      "depression",
      "sad",
      "help",
      "emergency",
    ],
  },
  {
    name: "Crisis Text Line",
    type: "24/7",
    info: "Don't feel like talking? Text with someone who is ready to listen.",
    link: "sms:741741?body=HOME",
    cta: "Text HOME to 741741",
    keywords: [
      "crisis",
      "text",
      "suicide",
      "suicidal",
      "anxiety",
      "anxious",
      "depressed",
      "depression",
      "sad",
      "help",
      "emergency",
    ],
  },
  {
    name: "UW Husky HelpLine",
    type: "campus",
    info: "School stress or just a rough week? Here is free and private support for UW students.",
    link: "tel:2065431240",
    cta: "Call 206-543-1240",
    keywords: [
      "campus",
      "student",
      "school",
      "stress",
      "anxiety",
      "anxious",
      "depressed",
      "depression",
      "sad",
      "help",
      "counseling",
    ],
  },
];

const FILTERS = [
  { id: "all", label: "Everything" },
  { id: "24/7", label: "Text Now" },
  { id: "campus", label: "On Campus" },
];

export default function Support() {
  const [searchText, setSearchText] = useState("");
  const [currentFilter, setCurrentFilter] = useState("all");

  const query = searchText.trim().toLowerCase();

  const filtered = resources.filter((item) => {
    const matchesType =
      currentFilter === "all" ||
      item.type === currentFilter;

    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.info.toLowerCase().includes(query) ||
      item.keywords.some((keyword) =>
        keyword.toLowerCase().includes(query)
      );

    return matchesType && matchesSearch;
  });

  function selectFilter(filterId) {
    setCurrentFilter(filterId);

    // "Everything" also clears the search so every resource shows again.
    if (filterId === "all") {
      setSearchText("");
    }
  }

  return (
    <main className="support-container">
      <header className="page-header">
        <p className="eyebrow">Support</p>
        <h1>Someone is with you</h1>
        <p>
          You don&apos;t have to carry everything alone. Free and private
          support is right here.
        </p>
      </header>

      <div className="support-search">
        <label htmlFor="searchBox" className="visually-hidden">
          Search support resources
        </label>
        <input
          id="searchBox"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="What do you need right now? (e.g., anxiety, crisis, UW)"
        />
      </div>

      <div className="chip-row" role="group" aria-label="Support resource filters">
        {FILTERS.map((filter) => (
          <button
            type="button"
            key={filter.id}
            className="chip"
            aria-pressed={currentFilter === filter.id}
            onClick={() => selectFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div id="results" className="resource-list" aria-live="polite">
        {filtered.map((item) => (
          <article className="resource-card" key={item.name}>
            <div>
              <h2>
                {item.name}
                <span className={item.type === "campus" ? "badge badge-warm" : "badge"}>
                  {item.type === "campus" ? "UW students" : "Available 24/7"}
                </span>
              </h2>
              <p>{item.info}</p>
            </div>
            <a className="btn btn-primary" href={item.link}>
              {item.cta}
            </a>
          </article>
        ))}

        {filtered.length === 0 && (
          <p className="support-empty">
            Nothing came up for that. Try another word or select Everything.
          </p>
        )}
      </div>
    </main>
  );
}
