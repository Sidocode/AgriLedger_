import { useState, type FormEvent } from "react";
import logo from "../assets/logo/agriledger-logo.svg";
import openIcon from "../assets/icons/open.svg";
import hideIcon from "../assets/icons/hide.svg";
import "../styles/LoginPage.css";

export default function LoginPage({ setup = false }: { setup?: boolean }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (setup) {
      const fields = new FormData(event.currentTarget);
      setMessage(fields.get("newPassword") !== fields.get("password")
        ? "The passwords must match."
        : "Password setup will be available once the account service is connected.");
      return;
    }
    setMessage(
      "Sign-in will be available once the account service is connected.",
    );
  }

  return (
    <main className="login-page">
      <div className="login-layout">
        <div className="login-brand">
          <img
            className="login-logo"
            src={logo}
            alt=""
            width="395"
            height="358"
          />
          <div className="login-brand-copy">
            <p className="login-wordmark">AgriLedger</p>
            <p className="login-description">
              AgriLedger helps your farm business track sales, payments,
              inventory, and farmer records in one place.
            </p>
          </div>
        </div>

        <form
          className="login-form"
          aria-labelledby="login-title"
          onSubmit={handleSubmit}
          onChange={() => setMessage("")}
        >
          <h1 id="login-title">{setup ? "Set your password" : "Sign in"}</h1>
          {setup ? (
            <label className="login-field">
              New password
              <input type="password" name="newPassword" autoComplete="new-password" required />
            </label>
          ) : (
            <label className="login-field">
              Email
              <input type="email" name="email" autoComplete="username" required />
            </label>
          )}
          <div className="login-field">
            <label htmlFor="login-password">{setup ? "Confirm password" : "Password"}</label>
            <div className="login-password">
              <input
                id="login-password"
                type={passwordVisible ? "text" : "password"}
                name="password"
                autoComplete={setup ? "new-password" : "current-password"}
                required
              />
              <button
                className="login-password-toggle"
                type="button"
                aria-controls="login-password"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                <img src={passwordVisible ? hideIcon : openIcon} alt="" />
              </button>
            </div>
          </div>
          <button type="submit">{setup ? "Set password" : "Sign in"}</button>
          <p className="login-status" role="status">
            {message}
          </p>
        </form>
      </div>
    </main>
  );
}
