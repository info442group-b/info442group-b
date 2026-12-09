import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase.js";
import { Brand } from "../components/AppHeader.jsx";

export default function Login() {
  const [error, setError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

  async function handleGoogleSignIn() {
    setError("");
    setIsSigningIn(true);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user") {
        setError("Sign-in was cancelled. Please try again.");
      } else if (err.code === "auth/popup-blocked") {
        setError("The sign-in popup was blocked. Please allow popups.");
      } else {
      setError(`Google sign-in failed: ${err.code} — ${err.message}`);
      console.error(err);
      }
    } finally {
      setIsSigningIn(false);
    }
  } 

  return (
    <main className="form-page login-page">
      <section className="form-card">
        <Brand to={null} />
        <h1>Welcome to Kindly</h1>
        <p>A calm, private space to check in with yourself each day.</p>

        <button type="button" className="btn btn-primary form-button" onClick={handleGoogleSignIn} disabled={isSigningIn}>
          {isSigningIn ? "Signing in..." : "Continue with Google"}
        </button>

        {error &&
          <p className="form-error" role="alert">
            {error}
          </p>
        }

        <p className="login-footnote">Your check-ins stay private to your account.</p>
      </section>
    </main>
  );
}
