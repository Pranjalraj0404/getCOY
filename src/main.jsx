import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Heart,
  X,
  Sparkles,
  Home,
  Compass,
  MapPin,
  ShieldCheck,
  Coffee,
  Check,
  RotateCw,
  MousePointer2,
  MoveHorizontal,
} from "lucide-react";
import "./styles.css";

async function api(path, options) {
  const response = await fetch("/api" + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(body.error || "Could not connect. Please try again.");
  return body;
}
function App() {
  const [tab, setTab] = useState("discover");
  const [profiles, setProfiles] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [exit, setExit] = useState("");
  const [drag, setDrag] = useState(0);
  const [match, setMatch] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const pointer = useRef(null);
  const lock = useRef(false);
  const keepRef = useRef(null);
  const previousFocus = useRef(null);
  const profile = profiles[0];

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [feed, result] = await Promise.all([api("/feed"), api("/matches")]);
      setProfiles(feed.profiles);
      setMatches(result.matches);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    if (!match && !selected) return;
    previousFocus.current = document.activeElement;
    keepRef.current?.focus();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function trap(event) {
      if (event.key === "Escape") {
        setMatch(null);
        setSelected(null);
      }
      if (event.key !== "Tab") return;
      const elements = [...document.querySelectorAll('[role="dialog"] button')];
      const first = elements[0],
        last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", trap);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", trap);
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, [match, selected]);

  async function swipe(action) {
    if (!profile || lock.current || loading || match || selected) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setExit(action);
    setDrag(0);
    try {
      const [result] = await Promise.all([
        api("/swipe", {
          method: "POST",
          body: JSON.stringify({ profileId: profile.id, action }),
        }),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);
      setProfiles((items) => items.filter((p) => p.id !== profile.id));
      if (result.isMatch) {
        setMatches((items) =>
          items.some((m) => m.profile.id === profile.id)
            ? items
            : [result.match, ...items],
        );
        if (result.matchCreated) setMatch(result.match);
      } else
        setNotice(
          action === "like"
            ? "Like sent. Your secret is safe."
            : "Passed. On to a new possibility.",
        );
    } catch (e) {
      setError(e.message);
    } finally {
      setExit("");
      setBusy(false);
      lock.current = false;
    }
  }
  useEffect(() => {
    function keyboard(e) {
      if (
        tab !== "discover" ||
        match ||
        selected ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.closest("button, input, textarea, select")
      )
        return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        swipe("like");
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        swipe("pass");
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  function pointerDown(e) {
    if (busy || e.button !== 0) return;
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerMove(e) {
    if (!pointer.current || pointer.current.id !== e.pointerId) return;
    const dx = e.clientX - pointer.current.x;
    const dy = e.clientY - pointer.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dx) < 15) return;
    setDrag(dx);
  }
  function pointerEnd(e, cancelled = false) {
    if (!pointer.current || pointer.current.id !== e.pointerId) return;
    const delta = e.clientX - pointer.current.x;
    pointer.current = null;
    setDrag(0);
    if (!cancelled && Math.abs(delta) > 85) swipe(delta > 0 ? "like" : "pass");
  }
  const changeTab = (id) => {
    setTab(id);
    setNotice("");
    setError("");
  };
  const fallback = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = "/portrait-fallback.svg";
  };

  return (
    <div className="app-shell">
      <header className="topbar" inert={Boolean(match || selected)}>
        <a className="brand" href="/" aria-label="Coy Discover">
          coy<span className="brand-spark">✳</span>
        </a>
        <span className="topline">
          good things start with a little curiosity.
        </span>
        <div className="your-profile" aria-label="Logged in as You">
          <span className="you-avatar">Y</span>
          <span>
            You
            <span className="profile-subtitle">
              a little open to possibility
            </span>
          </span>
        </div>
      </header>

      {tab === "home" ? (
        <main
          inert={Boolean(match || selected)}
          className="blank-home"
          aria-label="Home"
        ></main>
      ) : (
        <main
          inert={Boolean(match || selected)}
          className={
            "main-content " + (tab === "matches" ? "matches-page" : "")
          }
        >
          {tab === "discover" ? (
            <>
              <section className="intro">
                <div className="eyebrow">
                  <span></span> A NEW WAY TO CROSS PATHS
                </div>
                <h1>
                  A little curiosity.
                  <br />
                  <em>A real connection.</em>
                </h1>
                <p className="intro-copy">
                  Someone interesting could be one swipe away.
                  <br className="desktop-break" /> Go on, see who catches your
                  eye.
                </p>
                <div className="privacy-note">
                  <span className="icon-tile">
                    <ShieldCheck size={23} />
                  </span>
                  <div>
                    <strong>Your likes are your little secret.</strong>
                    <p>
                      We only reveal a connection when
                      <br className="desktop-break" /> the feeling is mutual.
                    </p>
                  </div>
                </div>
                <div className="how-it-works">
                  <span className="mini-heading">LET YOUR CURIOSITY LEAD</span>
                  <div className="guide-row">
                    <span className="guide-icon pass-guide">
                      <X size={17} />
                    </span>
                    <p>
                      Not your person? <strong>Pass.</strong>
                    </p>
                  </div>
                  <div className="guide-row">
                    <span className="guide-icon like-guide">
                      <Heart size={16} />
                    </span>
                    <p>
                      Feel a spark? <strong>Send a like.</strong>
                    </p>
                  </div>
                  <div className="guide-row">
                    <span className="guide-icon match-guide">
                      <Sparkles size={17} />
                    </span>
                    <p>
                      Both feel it? <strong>It's a match.</strong>
                    </p>
                  </div>
                </div>
                <div className="little-note">
                  <span className="note-scribble">♡</span> no pressure. just
                  possibility.
                </div>
              </section>
              <section className="discovery" aria-label="Discover profiles">
                <div className="section-heading">
                  <h2>
                    Discover <Sparkles size={16} />
                  </h2>
                  <span>
                    <MapPin size={13} /> Bengaluru & around
                  </span>
                </div>
                {loading ? (
                  <div className="state-card loading-card" role="status">
                    <div className="loader"></div>
                    <h3>Finding your next possibility…</h3>
                    <p>A little patience, a little anticipation.</p>
                  </div>
                ) : !profile ? (
                  <div className="state-card">
                    <span className="state-illustration">
                      <Compass size={45} />
                    </span>
                    <span className="mini-heading">
                      YOU FOLLOWED YOUR CURIOSITY
                    </span>
                    <h3>
                      {error
                        ? "A small pause in the story."
                        : "You're all caught up."}
                    </h3>
                    <p>
                      {error
                        ? "We could not load your next connection."
                        : "You've met everyone in this demo. Your mutual connections are waiting in Matches."}
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => (error ? load() : changeTab("matches"))}
                    >
                      {error ? (
                        <>
                          <RotateCw size={17} /> Try again
                        </>
                      ) : (
                        <>
                          <Heart size={17} /> See your matches
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="card-area">
                    <div className="card-back"></div>
                    <article
                      className={
                        "profile-card " +
                        (exit ? "exit-" + exit : "") +
                        (drag ? " dragging" : "")
                      }
                      data-testid="profile-card"
                      aria-label={profile.name + ", " + profile.age}
                      style={
                        exit
                          ? undefined
                          : {
                              transform:
                                "translateX(" +
                                drag +
                                "px) rotate(" +
                                drag / 22 +
                                "deg)",
                            }
                      }
                      onPointerDown={pointerDown}
                      onPointerMove={pointerMove}
                      onPointerUp={(e) => pointerEnd(e)}
                      onPointerCancel={(e) => pointerEnd(e, true)}
                      onLostPointerCapture={() => {
                        pointer.current = null;
                        setDrag(0);
                      }}
                    >
                      <div className="photo-wrap">
                        <img
                          className="profile-photo"
                          src={profile.photo}
                          alt={profile.name + " — demo profile portrait"}
                          draggable="false"
                          fetchPriority="high"
                          onError={fallback}
                        />
                        <span className="new-badge">
                          <Sparkles size={12} /> A NEW POSSIBILITY
                        </span>
                        <div className="photo-gradient"></div>
                        <div className="photo-caption">
                          <h3>
                            {profile.name}
                            <span>, {profile.age}</span>
                          </h3>
                          <p>
                            <MapPin size={15} />
                            {profile.location}
                          </p>
                        </div>
                        <div
                          className={
                            "swipe-stamp " +
                            (drag > 0 ? "stamp-like" : "stamp-pass")
                          }
                          style={{ opacity: Math.min(Math.abs(drag) / 85, 1) }}
                          aria-hidden="true"
                        >
                          {drag > 0 ? "LIKE" : "PASS"}
                        </div>
                      </div>
                      <div className="profile-details">
                        <p>{profile.bio}</p>
                        <div className="interests">
                          {profile.interests.map((interest, i) => (
                            <span key={interest}>
                              {i === 0 && <Coffee size={12} />} {interest}
                            </span>
                          ))}
                        </div>
                      </div>
                    </article>
                  </div>
                )}
                {profile && !loading && (
                  <>
                    <div className="swipe-actions">
                      <div>
                        <button
                          className="action-button pass-button"
                          onClick={() => swipe("pass")}
                          disabled={busy}
                          aria-label={"Pass on " + profile.name}
                        >
                          <X size={28} strokeWidth={1.8} />
                        </button>
                        <span>PASS</span>
                      </div>
                      <p>
                        <MoveHorizontal size={17} />
                        <span>Trust your first feeling</span>
                      </p>
                      <div>
                        <button
                          className="action-button like-button"
                          onClick={() => swipe("like")}
                          disabled={busy}
                          aria-label={"Like " + profile.name}
                        >
                          <Heart
                            size={27}
                            fill="currentColor"
                            strokeWidth={1.8}
                          />
                        </button>
                        <span>LIKE</span>
                      </div>
                    </div>
                    <p className="gesture-hint">
                      <MousePointer2 size={12} /> Drag the card or use your ← →
                      keys
                    </p>
                  </>
                )}
                {error && (
                  <div className="error-message" role="alert">
                    {error}
                    {profile && (
                      <button onClick={() => setError("")}>Dismiss</button>
                    )}
                  </div>
                )}
                <p className="demo-note">
                  A little demo, full of possibilities. All profiles are
                  fictional.
                </p>
              </section>
            </>
          ) : (
            <section className="matches-content">
              <div className="eyebrow">
                <span></span> THE FEELING IS MUTUAL
              </div>
              <h1>
                Your kind of <em>connection.</em>
              </h1>
              <p className="matches-subtitle">
                No guessing games. You both felt a little spark.
              </p>
              {loading ? (
                <div className="state-card" role="status">
                  Loading your connections…
                </div>
              ) : matches.length === 0 ? (
                <div className="matches-empty">
                  <span className="state-illustration">
                    <Heart size={42} />
                  </span>
                  <h2>Good things take a little curiosity.</h2>
                  <p>
                    When you both like each other, your connection will appear
                    here.
                    <br />
                    Until then, every like stays private.
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => changeTab("discover")}
                  >
                    <Compass size={18} /> Explore Discover
                  </button>
                </div>
              ) : (
                <>
                  <p className="match-count">
                    {matches.length} mutual{" "}
                    {matches.length === 1 ? "connection" : "connections"}
                  </p>
                  <div className="matches-grid">
                    {matches.map((m) => (
                      <button
                        className="match-tile"
                        key={m.profile.id}
                        onClick={() => setSelected(m)}
                      >
                        <img
                          src={m.profile.photo}
                          alt={m.profile.name}
                          onError={fallback}
                        />
                        <span className="tile-heart">
                          <Heart size={15} fill="currentColor" />
                        </span>
                        <span className="tile-info">
                          <strong>
                            {m.profile.name}, {m.profile.age}
                          </strong>
                          <span>
                            <MapPin size={13} />
                            {m.profile.location}
                          </span>
                          <small>
                            You both felt it <Sparkles size={12} />
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
        </main>
      )}

      <nav
        inert={Boolean(match || selected)}
        className="bottom-nav"
        aria-label="Main navigation"
      >
        {[
          ["home", Home, "Home"],
          ["discover", Compass, "Discover"],
          ["matches", Heart, "Matches"],
        ].map(([id, Icon, label]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => changeTab(id)}
            aria-current={tab === id ? "page" : undefined}
          >
            <Icon size={19} />
            <span>{label}</span>
            {id === "matches" && matches.length > 0 && (
              <span className="nav-count">{matches.length}</span>
            )}
          </button>
        ))}
      </nav>
      <footer className="page-footer">
        <span>made for the maybe.</span>
        <span>
          <ShieldCheck size={13} /> Private, until it's mutual.
        </span>
      </footer>
      <div className="toast" role="status">
        {notice && (
          <>
            <Check size={16} />
            {notice}
          </>
        )}
      </div>

      {(match || selected) && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMatch(null);
              setSelected(null);
            }
          }}
        >
          <section
            className={"match-modal " + (selected ? "profile-modal" : "")}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-heading"
          >
            <button
              className="modal-close"
              aria-label="Close dialog"
              onClick={() => {
                setMatch(null);
                setSelected(null);
              }}
            >
              <X size={20} />
            </button>
            {match ? (
              <>
                <div className="match-sparks" aria-hidden="true">
                  ✧ <span>♡</span> ✧
                </div>
                <span className="mini-heading">WELL, HELLO THERE.</span>
                <h2 id="dialog-heading">It's a match!</h2>
                <p>
                  You and <strong>{match.profile.name}</strong> both felt a
                  spark.
                </p>
                <div className="matched-portraits">
                  <span className="match-you">
                    Y<span>You</span>
                  </span>
                  <span className="match-heart">
                    <Heart size={24} fill="currentColor" />
                  </span>
                  <img
                    src={match.profile.photo}
                    alt={match.profile.name}
                    onError={fallback}
                  />
                </div>
                <div className="mutual-note">
                  <ShieldCheck size={16} /> Your secret was safe until this
                  moment.
                </div>
                <button
                  ref={keepRef}
                  className="primary-button"
                  onClick={() => {
                    setMatch(null);
                    changeTab("matches");
                  }}
                >
                  <Heart size={17} /> See your matches
                </button>
                <button className="text-button" onClick={() => setMatch(null)}>
                  Keep discovering
                </button>
              </>
            ) : (
              <>
                <img
                  className="detail-photo"
                  src={selected.profile.photo}
                  alt={selected.profile.name}
                  onError={fallback}
                />
                <h2 id="dialog-heading">
                  {selected.profile.name}, {selected.profile.age}
                </h2>
                <p>
                  <MapPin size={15} /> {selected.profile.location}
                </p>
                <p className="detail-bio">{selected.profile.bio}</p>
                <div className="interests">
                  {selected.profile.interests.map((i) => (
                    <span key={i}>{i}</span>
                  ))}
                </div>
                <div className="mutual-note">
                  <Heart size={16} /> You both liked each other.
                </div>
                <button
                  ref={keepRef}
                  className="primary-button"
                  onClick={() => setSelected(null)}
                >
                  Back to matches
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
