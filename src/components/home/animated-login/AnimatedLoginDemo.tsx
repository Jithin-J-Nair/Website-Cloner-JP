"use client";

import { useState } from "react";
import Characters, { type Field } from "./Characters";
import { BrandMark, EyeMark, GoogleMark } from "./Marks";
import "./demo.css";

/** Visual-only adaptation of the supplied Animated-login; no authentication or network requests. */
export function AnimatedLoginDemo() {
  const [focus, setFocus] = useState<Field | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [turnedBack, setTurnedBack] = useState(false);
  const [notice, setNotice] = useState(false);
  const [rejected, setRejected] = useState(false);
  return <div className="animated-login-demo">
    <main className="studio"><div className="stage"><div className="signin-card relative w-full h-full">
      <Characters focus={turnedBack ? null : focus} reveal={visible} rejected={rejected} typed={Math.min(email.length / 22, 1)} hasEmail={email.length > 0} hasPassword={password.length > 0} busy={false} returned={turnedBack} />
      <section className="login-panel" aria-labelledby="demo-login-heading">
        <BrandMark className="main-mark" />
        <h1 id="demo-login-heading">Welcome back!</h1>
        <p className="instruction" role="status">{notice ? "Demo only — there is no correct password or account." : ""}</p>
        <form className="credentials" autoComplete="off" onSubmit={e => { e.preventDefault(); setVisible(false); setFocus(null); setTurnedBack(false); setRejected(true); setNotice(true); }}>
          <div className={`entry mail-field ${focus === "email" || email ? "lifted" : ""}`}>
            <label htmlFor="demo-email">Email</label>
            <input id="demo-email" type="text" autoComplete="off" value={email} onChange={e => {setEmail(e.target.value);setNotice(false);setRejected(false);}} onFocus={() => {setFocus("email");setTurnedBack(false);setRejected(false);}} onBlur={() => setFocus(null)} />
          </div>
          <div className={`entry password-field ${focus === "password" || password ? "lifted" : ""}`}>
            <label htmlFor="demo-password">Password</label>
            <input id="demo-password" type={visible ? "text" : "password"} autoComplete="off" value={password} onChange={e => {setPassword(e.target.value);setTurnedBack(false);setNotice(false);setRejected(false);}} onFocus={() => {setFocus("password");setTurnedBack(false);setRejected(false);}} onBlur={() => setFocus(null)} />
            <button type="button" className="eye-toggle flex items-center justify-center" aria-controls="demo-password" aria-pressed={visible} aria-label={visible ? "Hide password" : "Show password"} onMouseDown={e => e.preventDefault()} onClick={() => {setTurnedBack(visible);setVisible(!visible);setRejected(false);setNotice(false);}}><EyeMark visible={visible} /></button>
          </div>
          <div className="actions"><button className="pill primary flex w-full items-center justify-center" type="submit">Log In</button><button className="pill google flex w-full items-center justify-center" type="button" onClick={() => setNotice(true)}><GoogleMark />Google sign-in unavailable</button></div>
        </form>
        <p className="switch-flow flex items-center justify-center">Access to this requires core authentication</p>
      </section>
    </div></div></main>
  </div>;
}
