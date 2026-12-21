import { useEffect, useState } from 'react';
import { Mascot } from './Mascot';
import { AGENTS, FEATURES, FLOW, POSES, REPO_URL, SCREENS, STACK } from './content';

/** A phone frame around a screenshot. */
function Phone({ src, alt, tilt = 0 }: { src: string; alt: string; tilt?: number }) {
  return (
    <div className="phone" style={{ transform: `rotate(${tilt}deg)` }}>
      <img src={src} alt={alt} />
    </div>
  );
}

function Nav() {
  return (
    <nav className="nav">
      <a href="#top" className="brand">
        <Mascot pose="face" size={36} animated={false} /> MiniU
      </a>
      <div className="nav-links">
        <a href="#tour">Screens</a>
        <a href="#how">How it works</a>
        <a href="#stack">Stack</a>
        <a href={REPO_URL} className="btn btn-small">GitHub ↗</a>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <div className="hero-copy">
        <span className="tag">24/7 AI personal assistant · iOS & Android</span>
        <h1>
          Your mini you.<br />
          <span className="red">Working 24/7.</span>
        </h1>
        <p className="lead">
          MiniU reads your inbox, runs your calendar and briefs your day across Google Workspace.
          When an email lands, Mini summarises it and pings you. Everything else is one prompt away.
        </p>
        <div className="row">
          <a className="btn" href="#tour">Take the tour →</a>
          <a className="btn btn-white" href={REPO_URL}>View the code</a>
        </div>
        <div className="chips">
          {['Gmail', 'Calendar', 'Meet', 'Drive', 'Docs', 'Sheets', 'Keep'].map((c) => (
            <span key={c} className="chip">{c}</span>
          ))}
        </div>
      </div>
      <div className="hero-art">
        <div className="sun" />
        <div className="bubble">Hi! I'm Mini 👋</div>
        <Phone src="/screens/02-home.png" alt="MiniU home screen" tilt={3} />
        <div className="hero-mascot"><Mascot pose="wave" size={190} /></div>
      </div>
    </header>
  );
}

function Features() {
  return (
    <section className="section">
      <h2>What MiniU does</h2>
      <p className="sub">The four jobs it was built for.</p>
      <div className="grid-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card feature">
            <div className="feature-art" style={{ background: f.color }}>
              <Mascot pose={f.pose} size={110} animated={false} />
            </div>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The screen tour: a list of screens on one side, the phone + explanation on the other. */
function Tour() {
  const [index, setIndex] = useState(0);
  const screen = SCREENS[index];

  // Arrow keys move through the screens.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % SCREENS.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + SCREENS.length) % SCREENS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section className="section" id="tour">
      <h2>Every screen, explained</h2>
      <p className="sub">Click a screen, or use ← → keys. All shots are from the live demo, with real AI calls.</p>
      <div className="tour">
        <ol className="tour-list">
          {SCREENS.map((s, i) => (
            <li key={s.id}>
              <button className={i === index ? 'active' : ''} onClick={() => setIndex(i)}>
                <span className="num">{i + 1}</span> {s.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="tour-phone">
          <Phone key={screen.id} src={screen.image} alt={`${screen.name} screen`} />
        </div>
        <div className="tour-text card">
          <div className="tour-mascot"><Mascot pose={screen.pose} size={120} /></div>
          <span className="overline">{String(index + 1).padStart(2, '0')} · {screen.name}</span>
          <h3>{screen.headline}</h3>
          <p>{screen.body}</p>
          <ul>
            {screen.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <div className="row">
            <button className="btn btn-white btn-small" onClick={() => setIndex((index - 1 + SCREENS.length) % SCREENS.length)}>← Prev</button>
            <button className="btn btn-small" onClick={() => setIndex((index + 1) % SCREENS.length)}>Next →</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="section" id="how">
      <h2>How an email becomes a ping</h2>
      <p className="sub">No polling: Gmail pushes changes to us the moment they happen.</p>
      <div className="flow">
        {FLOW.map((f, i) => (
          <div key={f.step} className="flow-step">
            <div className="card flow-card">
              <span className="num big">{i + 1}</span>
              <h4>{f.step}</h4>
              <p>{f.detail}</p>
            </div>
            {i < FLOW.length - 1 && <span className="arrow">→</span>}
          </div>
        ))}
      </div>

      <div className="arch card">
        <div className="arch-head">
          <Mascot pose="think" size={90} />
          <div>
            <h3>One orchestrator, many mini agents</h3>
            <p>
              A prompt goes to the orchestrator (gpt-oss-120b on Groq). It picks tools from the agents below,
              runs independent calls in parallel, and returns the answer plus the actions it took. A cron
              scheduler runs the background jobs: Gmail sync, meeting reminders, the morning briefing, and a
              keep-alive ping every 13 minutes so the free Render instance never sleeps.
            </p>
          </div>
        </div>
        <div className="agents">
          {AGENTS.map((a) => (
            <div key={a.name} className="agent">
              <span className="dot" style={{ background: a.color }} />
              <div>
                <strong>{a.name}</strong>
                <span>{a.tools}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MeetMini() {
  return (
    <section className="section">
      <h2>Meet Mini</h2>
      <p className="sub">
        An original character drawn in code (react-native-svg, ported to web for this page). No image files,
        so it stays sharp at every size. Its pose follows what the app is doing.
      </p>
      <div className="poses">
        {POSES.map((p) => (
          <div key={p.pose} className="card pose">
            <Mascot pose={p.pose} size={120} />
            <strong>{p.pose}</strong>
            <span>{p.when}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Stack() {
  return (
    <section className="section" id="stack">
      <h2>Built with</h2>
      <p className="sub">A typed stack end to end, chosen to run 24/7 on free tiers.</p>
      <div className="grid-4">
        {STACK.map((s) => (
          <div key={s.area} className="card stack">
            <h4>{s.area}</h4>
            <div className="chips">
              {s.items.map((i) => <span key={i} className="chip chip-small">{i}</span>)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <Mascot pose="sleep" size={110} />
      <p>That's the tour! The full code, setup guide and architecture notes are on GitHub.</p>
      <a className="btn" href={REPO_URL}>github.com/CODERNSINGH/mini_you</a>
    </footer>
  );
}

export function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Features />
        <Tour />
        <HowItWorks />
        <MeetMini />
        <Stack />
      </main>
      <Footer />
    </>
  );
}
