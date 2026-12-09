import React, { useState } from "react";

const resources = [{name: "988 Lifeline",
    type: "24/7",
    info: "Call or text anytime, free and private.",
    link: "tel:988",
    cta: "Call or text 988"},
  {name: "Crisis Text Line",
    type: "24/7",
    info: "Don't feel like talking? Text with someone who is ready to listen.",
    link: "sms:741741?body=HOME",
    cta: "Text HOME to 741741"},
  {name: "UW Husky HelpLine",
    type: "campus",
    info: "School stress or just a rough week? Here is a free and private support for UW students.",
    link: "tel:2065431240",
    cta: "Call 206-543-1240"}];

const FILTERS = [
  { id: "all", label: "Everything" },
  { id: "24/7", label: "Text Now" },
  { id: "campus", label: "On Campus" },
];

export default function Support() {const [searchText, setSearchText] = useState("");
  const [currentFilter, setCurrentFilter] = useState("all");

  const filtered = [];
  for (const item of resources) {const matchesType = currentFilter === "all" || item.type === currentFilter;
    const matchesSearch =
      item.name.toLowerCase().includes(searchText.toLowerCase()) ||
      item.info.toLowerCase().includes(searchText.toLowerCase());

    if (matchesType && matchesSearch) {filtered.push(item);}}

  return (<main className="support-container">
      <header className="page-header">
        <p className="eyebrow">Support</p>
        <h1>Someone is with you</h1>
        <p>You don't have to carry everything alone. Free and private support is right here.</p>
      </header>

      <div className="support-search">
        <label htmlFor="searchBox" className="visually-hidden">Search support resources</label>
        <input
          id="searchBox"
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="What do you need right now? (e.g., text, 988, UW)"/>
      </div>

      <div className="chip-row" role="group" aria-label="Filter resources">
        {FILTERS.map((filter) => (
          <button
            type="button"
            key={filter.id}
            className="chip"
            aria-pressed={currentFilter === filter.id}
            onClick={() => setCurrentFilter(filter.id)}>
            {filter.label}
          </button>))}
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
            <a className="btn btn-primary" href={item.link}>{item.cta}</a>
          </article>))}

        {filtered.length === 0 && (
          <p className="support-empty">Nothing came up for that, try another word or tap Everything.</p>)}
      </div>
    </main>);}
