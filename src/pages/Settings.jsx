import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

import { db } from "../firebase.js";
import Reminders from "../components/Reminders.jsx";
import {
  applyAccessibilitySettings,
  DEFAULT_ACCESSIBILITY,
} from "../utils/accessibility.js";

export default function Settings({ user }) {
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [textSize, setTextSize] = useState("medium");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const accessibilityReference = doc(
          db,
          "users",
          user.uid,
          "settings",
          "accessibility"
        );

        const accessibilitySnapshot = await getDoc(accessibilityReference);

        const accessibilityData =
          accessibilitySnapshot.exists()
            ? accessibilitySnapshot.data()
            : DEFAULT_ACCESSIBILITY;

        setHighContrast(
          accessibilityData.highContrast ?? false
        );

        setReducedMotion(
          accessibilityData.reducedMotion ?? false
        );

        setTextSize(
          accessibilityData.textSize ?? "medium"
        );

        applyAccessibilitySettings(accessibilityData);
      } catch (err) {
        console.error(err);
        setMessage("We could not load your settings. Please refresh.");
      } finally {
        setIsLoading(false);
      }
    }

    loadSettings();
  }, [user.uid]);

  async function handleSave(event) {
    event.preventDefault();
    setMessage("");
    setIsSaving(true);

    try {
      const accessibilityReference = doc(
        db,
        "users",
        user.uid,
        "settings",
        "accessibility"
      );

      await setDoc(
        accessibilityReference,
        {
          highContrast,
          reducedMotion,
          textSize,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      applyAccessibilitySettings({
        highContrast,
        reducedMotion,
        textSize,
      });

      setMessage("Settings saved successfully.");
    } catch (err) {
      console.error(err);
      setMessage("We could not save your settings. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <main className="page-content">
        <p role="status">Loading settings...</p>
      </main>
    );
  }

  return (
    <main className="page-content">
      <header className="page-header">
        <p className="eyebrow">Settings</p>
        <h1 className="settings-title">Make Kindly work for you</h1>
        <p>Choose when you get reminders and how the app looks.</p>
      </header>

      <div className="settings-layout">
      <Reminders user={user} />

      <form onSubmit={handleSave} className="settings-form dashboard-card">
        <section className="accessibility-settings">
          <h2>Accessibility</h2>

          <label className="settings-checkbox">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(event) => setHighContrast(event.target.checked)}
            />
            <span>Use high contrast</span>
          </label>

          <label className="settings-checkbox">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(event) => setReducedMotion(event.target.checked)}
            />
            <span>Reduce motion</span>
          </label>

          <div className="settings-field">
            <label htmlFor="text-size">Text size</label>

            <select
              id="text-size"
              value={textSize}
              onChange={(event) => setTextSize(event.target.value)}
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
        </section>

        <button
          type="submit"
          className="btn btn-primary settings-save"
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save Settings"}
        </button>

        {message && (
          <p role="status" className="settings-message">
            {message}
          </p>
        )}
      </form>
      </div>
    </main>
  );
}
