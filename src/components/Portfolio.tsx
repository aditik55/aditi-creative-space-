import { useRef, useLayoutEffect, useState } from 'react'
import type { Profile } from '../data/profile'
export function Portfolio({ data, stop, go }: { data: Profile; stop: number; go: (n: number) => void }) {
  const [index, choose] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const ref = useRef<HTMLElement>(null)
  const item = data.projects[index % data.projects.length]
  useLayoutEffect(() => {
    const panel = ref.current!
    panel.scrollTop = 0
    dialog.current?.close()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 360, easing: 'ease-out' },
      )
    }
  }, [stop])
  return (
    <section
      ref={ref}
      tabIndex={stop ? 0 : undefined}
      aria-label={['Paris', 'About me', 'My work', 'Experience', 'Contact'][stop]}
      aria-live="polite"
      className={stop === 0 ? 'arrival' : 'panel'}
    >
      {!stop ? (
        <button onClick={() => go(1)}>
          <span>Bienvenue à Paris</span>
          <strong>
            Explore the city <span aria-hidden="true">↓</span>
          </strong>
        </button>
      ) : (
        <>
          <small className="location">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 22C9 19 4 14 4 9a8 8 0 1 1 16 0c0 5-5 10-8 13Z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            {['', 'Café des Fleurs', 'Atelier Lumière', 'Hôtel Étoile', 'The Seine'][stop]}
            {data.sample ? ' · Sample content' : ''}
          </small>
          {stop === 1 && (
            <>
              <h2>About me</h2>
              <p>{data.about}</p>
              <div className="tags">
                {data.skills.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            </>
          )}
          {stop === 2 && (
            <>
              <div className="row">
                <h2>My work</h2>
                {data.projects.length > 1 && (
                  <div className="pager">
                    <button
                      aria-label="Previous project"
                      onClick={() => choose((index + data.projects.length - 1) % data.projects.length)}
                    >
                      ←
                    </button>
                    <span>
                      {(index % data.projects.length) + 1} / {data.projects.length}
                    </span>
                    <button
                      aria-label="Next project"
                      onClick={() => choose((index + 1) % data.projects.length)}
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
              <button
                className="artwork"
                onClick={() => dialog.current?.showModal()}
                aria-label={'Enlarge ' + item.title}
              >
                <img src={item.image} alt={item.title} />
                <svg viewBox="0 0 24 24">
                  <path d="M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14" />
                </svg>
              </button>
              <dialog
                ref={dialog}
                aria-label={item.title}
                onClick={(e) => {
                  if (e.target === dialog.current) dialog.current.close()
                }}
              >
                <img src={item.image} alt={item.title} />
                <button
                  className="tool"
                  aria-label="Close preview"
                  onClick={() => dialog.current?.close()}
                >
                  ×
                </button>
              </dialog>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <a href={item.link} target="_blank" rel="noopener noreferrer">
                {item.link.startsWith('/') ? 'View artwork' : 'Visit project'} ↗
              </a>
            </>
          )}
          {stop === 3 && (
            <>
              <h2>Experience</h2>
              {data.experience.map((job) => (
                <article key={job.role}>
                  <small>{job.dates}</small>
                  <h3>{job.role}</h3>
                  <p>{job.summary}</p>
                </article>
              ))}
              {!!data.achievements.length && <h3>Highlights</h3>}
              {data.achievements.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </>
          )}
          {stop === 4 && (
            <>
              <h2>Say hello!</h2>
              <p>{data.contact}</p>
              <a href={'mailto:' + data.email}>{data.email}</a>
              <div className="socials">
                {data.socials.map((s) => (
                  <a key={s.label} href={s.link} target="_blank" rel="noopener noreferrer">
                    {s.label} ↗
                  </a>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}
