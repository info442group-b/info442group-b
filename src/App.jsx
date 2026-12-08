import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { auth, db } from "./firebase.js";
import {
  applyAccessibilitySettings,
  DEFAULT_ACCESSIBILITY,
} from "./utils/accessibility.js";
import Login from "./pages/Login.jsx";
import Welcome from "./pages/Welcome.jsx";
import CheckIn from "./pages/CheckIn.jsx";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Insights from "./pages/Insights.jsx";
import Settings from "./pages/Settings.jsx";
import Support from "./pages/Support.jsx";
import CheckReminders from "./components/CheckReminders.jsx";

function AppContent() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAccessibilitySettings() {
      if (!user?.uid) {
        applyAccessibilitySettings(
          DEFAULT_ACCESSIBILITY
        );
        return;
      }

      try {
        const settingsReference = doc(
          db,
          "users",
          user.uid,
          "settings",
          "accessibility"
        );

        const settingsSnapshot = await getDoc(
          settingsReference
        );

        const settings = settingsSnapshot.exists()
          ? settingsSnapshot.data()
          : DEFAULT_ACCESSIBILITY;

        if (!cancelled) {
          applyAccessibilitySettings(settings);
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          applyAccessibilitySettings(
            DEFAULT_ACCESSIBILITY
          );
        }
      }
    }

    loadAccessibilitySettings();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  if (isLoading) {
    return <p>Loading...</p>;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <>
      <header>
        <p>
          Signed in as <strong>{user.displayName || user.email}</strong>
        </p>

        <button type="button" onClick={() => signOut(auth)}>
          Sign out
        </button>
      </header>

      <CheckReminders user={user} />

      <Routes>
        <Route path="/" element={<Welcome user={user} />} />
        <Route path="/check-in" element={<CheckIn user={user} />} />

        <Route element={<Layout />}>
          <Route path="/home" element={<Home user={user} />} />
          <Route path="/insights" element={<Insights user={user} />} />
          <Route
            path="/settings"
            element={<Settings user={user} />}
          />
          <Route path="/support" element={<Support />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
