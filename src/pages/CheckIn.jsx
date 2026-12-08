import { useEffect, useState } from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase.js";

const FACTORS = [
  "Sleep",
  "Work or school",
  "Relationships",
  "Food",
  "Exercise",
  "Health",
  "Money",
];

//Ensure entered data is same format, easier for data insights
function formatFactor(text) {
  const cleaned = text.trim().replace(/\s+/g, " ").toLowerCase();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function convertToDate(value) {
  if (!value) {
    return null;
  }

  if (typeof value.toDate === "function") {
    return value.toDate();
  }

  if (value.seconds) {
    return new Date(value.seconds * 1000);
  }

  const convertedDate = new Date(value);

  return Number.isNaN(convertedDate.getTime())
    ? null
    : convertedDate;
}

function isToday(date) {
  if (!date) {
    return false;
  }

  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

export default function CheckIn({ user }) {
  const [mood, setMood] = useState("");
  const [factors, setFactors] = useState([]);
  const [otherChecked, setOtherChecked] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let cancelled = false;

    async function loadExistingCheckIn() {
      if (!user?.uid) {
        setIsLoading(false);
        return;
      }

      try {
        const requestedId =
          searchParams.get("checkInId");

        let selectedCheckIn = null;

        if (requestedId) {
          const checkInSnapshot = await getDoc(
            doc(
              db,
              "users",
              user.uid,
              "checkIns",
              requestedId
            )
          );

          if (checkInSnapshot.exists()) {
            selectedCheckIn = {
              id: checkInSnapshot.id,
              ...checkInSnapshot.data(),
            };
          }
        } else {
          const checkInsSnapshot = await getDocs(
            collection(
              db,
              "users",
              user.uid,
              "checkIns"
            )
          );

          selectedCheckIn = checkInsSnapshot.docs
            .map((checkInDocument) => {
              const data = checkInDocument.data();

              return {
                id: checkInDocument.id,
                ...data,
                date: convertToDate(
                  data.createdAt || data.timestamp
                ),
              };
            })
            .filter((checkIn) =>
              isToday(checkIn.date)
            )
            .sort((first, second) => {
              const firstTime =
                first.date?.getTime() || 0;
              const secondTime =
                second.date?.getTime() || 0;

              return secondTime - firstTime;
            })[0];
        }

        if (!cancelled && selectedCheckIn) {
          const existingInfluences =
            selectedCheckIn.influences ||
            selectedCheckIn.factors ||
            [];

          const knownFactors =
            existingInfluences.filter((factor) =>
              FACTORS.includes(factor)
            );

          const customFactor =
            existingInfluences.find(
              (factor) => !FACTORS.includes(factor)
            );

          setEditingId(selectedCheckIn.id);

          setMood(
            selectedCheckIn.mood ||
            selectedCheckIn.feeling ||
            ""
          );

          setFactors(knownFactors);
          setOtherChecked(Boolean(customFactor));
          setOtherText(customFactor || "");

          setNotes(
            selectedCheckIn.notes ||
            selectedCheckIn.note ||
            ""
          );
        }
      } catch (loadError) {
        console.error(loadError);

        if (!cancelled) {
          setError(
            "We could not load your existing check-in."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadExistingCheckIn();

    return () => {
      cancelled = true;
    };
  }, [searchParams, user?.uid]);

  function toggleFactor(factor, checked) {
    setFactors((current) =>
      checked ? [...current, factor] : current.filter((item) => item !== factor)
    );
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!mood) {
      setError("Please select how you are feeling.");
      return;
    }

    const customFactor = otherChecked ? formatFactor(otherText) : "";

    if (otherChecked && !customFactor) {
      setError("Please write your own factor, or uncheck Other.");
      return;
    }

    const influences = [...factors];

    if (
      customFactor &&
      !influences.some((item) => item.toLowerCase() === customFactor.toLowerCase())
    ) {
      influences.push(customFactor);
    }

    if (influences.length === 0) {
      setError("Please select at least one factor that influenced your mood.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      if (editingId) {
        await updateDoc(
          doc(
            db,
            "users",
            user.uid,
            "checkIns",
            editingId
          ),
          {
            mood,
            influences,
            notes: notes.trim(),
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(
          collection(
            db,
            "users",
            user.uid,
            "checkIns"
          ),
          {
            mood,
            influences,
            notes: notes.trim(),
            createdAt: serverTimestamp(),
          }
        );
      }

      navigate("/home");
    } catch (err) {
      console.error(err);
      setError("We could not save your check-in. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <main className="form-page">
        <p role="status">
          Loading your check-in...
        </p>
      </main>
    );
  }

  return (
    <main className="form-page">
      <section className="form-card checkin-card">
      <h1>
        {editingId
          ? "Update Check-in"
          : "Daily Check-in"}
      </h1>

      <form className="checkin-form" onSubmit={handleSubmit}>
        <div className="checkin-field">
          <label htmlFor="mood">How are you feeling today?</label>

          <select
            id="mood"
            value={mood}
            disabled={isSaving}
            onChange={(event) => {
              setMood(event.target.value);
              setError("");
            }}
          >
            <option value="">Select a feeling</option>
            <option value="great">Great</option>
            <option value="good">Good</option>
            <option value="okay">Okay</option>
            <option value="low">Low</option>
            <option value="struggling">Struggling</option>
          </select>
        </div>

        <fieldset className="checkin-field" disabled={isSaving}>
          <legend>What factors influenced your mood today? (required)</legend>

          <div className="checkin-options">
            {FACTORS.map((factor) => (
              <label key={factor} className="checkin-option">
                <input
                  type="checkbox"
                  checked={factors.includes(factor)}
                  onChange={(event) => toggleFactor(factor, event.target.checked)}
                />
                {factor}
              </label>
            ))}

            <label className="checkin-option">
              <input
                type="checkbox"
                checked={otherChecked}
                onChange={(event) => {
                  setOtherChecked(event.target.checked);
                  setError("");
                }}
              />
              Other
            </label>
          </div>

          {otherChecked && (
            <div className="checkin-other">
              <label htmlFor="other-factor">Write your own</label>
              <input
                id="other-factor"
                type="text"
                value={otherText}
                maxLength={40}
                onChange={(event) => {
                  setOtherText(event.target.value);
                  setError("");
                }}
              />
            </div>
          )}
        </fieldset>

        <div className="checkin-field">
          <label htmlFor="notes">Notes (optional)</label>

          <textarea
            id="notes"
            rows={4}
            value={notes}
            disabled={isSaving}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Write anything you would like to remember."
          />
        </div>

        <div className="checkin-actions">
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving
              ? "Saving..."
              : editingId
                ? "Update Check-in"
                : "Save Check-in"}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={isSaving}
            onClick={() => navigate("/home")}
          >
            Cancel
          </button>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      </section>
    </main>
  );
}
