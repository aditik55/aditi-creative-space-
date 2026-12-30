import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Profile, Work } from '../data/profile'
import { last, places } from '../scenes/paris/plan'

const heads: Record<string, string> = {
  about: 'About me',
  journey: 'My journey',
  skills: 'Skills and tools',
  content: 'Stories and content',
  design: 'Design work',
  projects: 'Projects',
  contact: 'Say hello!',
  connect: 'Stay in touch',
}
const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>
const Tags = ({ items }: { items: string[] }) => (
  <ul className="tags">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
)

/** One piece at a time, with a closer look on request. */
function Showcase({ items, title, noun }: { items: Work[]; title: string; noun: string }) {
  const [index, choose] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  if (!items.length)
    return (
      <>
        <h2>{title}</h2>
        <Empty>Nothing is on display here yet.</Empty>
      </>
    )
  const at = index % items.length,
    item = items[at]
  return (
    <>
      <div className="row">
        <h2>{title}</h2>
        {items.length > 1 && (
          <div className="pager">
            <button aria-label={'Previous ' + noun} onClick={() => choose((at + items.length - 1) % items.length)}>
              ←
            </button>
            <span>
              {at + 1} / {items.length}
            </span>
            <button aria-label={'Next ' + noun} onClick={() => choose((at + 1) % items.length)}>
              →
            </button>
          </div>
        )}
      </div>
      <button className="artwork" onClick={() => dialog.current?.showModal()} aria-label={'Enlarge ' + item.title}>
        <img src={item.image} alt={item.title} />
        <svg viewBox="0 0 24 24" aria-hidden="true">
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
        <button className="tool" aria-label="Close preview" onClick={() => dialog.current?.close()}>
          ×
        </button>
      </dialog>
      <h3 aria-live="polite">{item.title}</h3>
      <p>{item.description}</p>
      <a href={item.link} target="_blank" rel="noopener noreferrer">
        {item.link.startsWith('/') ? 'View artwork' : 'Visit project'} ↗
      </a>
    </>
  )
}

function Section({ slug, data, go }: { slug: string; data: Profile; go: (slug: string) => void }) {
  const title = heads[slug]
  if (slug === 'design')
    return <Showcase key={slug} title={title} noun="piece" items={data.projects.filter((p) => p.category === 'design')} />
  if (slug === 'projects')
    return <Showcase key={slug} title={title} noun="project" items={data.projects.filter((p) => p.category !== 'design')} />
  if (slug === 'about')
    return (
      <>
        <h2>{title}</h2>
        <p>{data.about}</p>
        {data.philosophy && (
          <>
            <h3>How I like to work</h3>
            <p>{data.philosophy}</p>
          </>
        )}
      </>
    )
  if (slug === 'journey') {
    const education = data.education ?? []
    return (
      <>
        <h2>{title}</h2>
        {!data.experience.length && !education.length && (
          <Empty>This chapter is still being written. Say hello and ask me about it.</Empty>
        )}
        {!!data.experience.length && (
          <ol className="timeline">
            {data.experience.map((job) => (
              <li key={job.role + job.dates}>
                <small>{job.dates}</small>
                <h3>{job.role}</h3>
                <p>{job.summary}</p>
              </li>
            ))}
          </ol>
        )}
        {!!education.length && (
          <>
            <h3>Education</h3>
            <ol className="timeline">
              {education.map((study) => (
                <li key={study.title + study.dates}>
                  <small>{study.dates}</small>
                  <h3>{study.title}</h3>
                  <p>{study.place}</p>
                  {study.summary && <p>{study.summary}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
        {!!data.achievements.length && <h3>Highlights</h3>}
        {data.achievements.map((a) => (
          <p key={a}>{a}</p>
        ))}
      </>
    )
  }
  if (slug === 'skills')
    return (
      <>
        <h2>{title}</h2>
        {!!data.skills.length && (
          <>
            <h3>What I do</h3>
            <Tags items={data.skills} />
          </>
        )}
        {!!data.tools?.length && (
          <>
            <h3>What I use</h3>
            <Tags items={data.tools} />
          </>
        )}
        {!data.skills.length && !data.tools?.length && <Empty>The workbench is still being set up.</Empty>}
        <button className="onward" onClick={() => go('design')}>
          See them at work <span aria-hidden="true">→</span>
        </button>
      </>
    )
  if (slug === 'content')
    return (
      <>
        <h2>{title}</h2>
        {!data.content?.length && (
          <Empty>Nothing is showing just yet. Videos, stories and writing will be shared here.</Empty>
        )}
        {data.content?.map((story) => (
          <article key={story.link}>
            {story.kind && <small>{story.kind}</small>}
            <h3>{story.title}</h3>
            {story.description && <p>{story.description}</p>}
            <a href={story.link} target="_blank" rel="noopener noreferrer">
              Open ↗
            </a>
          </article>
        ))}
      </>
    )
  if (slug === 'contact')
    return (
      <>
        <h2>{title}</h2>
        <p>{data.contact}</p>
        <a className="email" href={'mailto:' + data.email}>
          {data.email}
        </a>
      </>
    )
  return (
    <>
      <h2>{title}</h2>
      {!data.socials.length && <Empty>Profiles will be linked here soon.</Empty>}
      <ul className="socials">
        {data.socials.map((s) => (
          <li key={s.label}>
            <a href={s.link} target="_blank" rel="noopener noreferrer">
              {s.label} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

interface PortfolioProps {
  data: Profile
  stop: number
  /** Whether the visitor wants panels open, or is just looking around. */
  open: boolean
  moving: boolean
  go: (n: number) => void
  setOpen: (open: boolean) => void
  leave: () => void
}
export function Portfolio({ data, stop, open, moving, go, setOpen, leave }: PortfolioProps) {
  const ref = useRef<HTMLElement>(null)
  const chosen = useRef(false)
  const place = places[stop]
  const view = moving ? 'walking' : !stop ? 'arrival' : stop === last ? 'doorstep' : open ? 'panel' : 'prompt'
  useLayoutEffect(() => {
    const panel = ref.current
    if (!panel) return
    panel.scrollTop = 0
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      panel.animate(
        [
          { opacity: 0, transform: view === 'panel' ? 'translateY(18px) scale(.985)' : 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' },
      )
  }, [stop, view])
  // Opening or closing swaps the control under the cursor, so carry focus over.
  useEffect(() => {
    if (!chosen.current) return
    chosen.current = false
    ref.current?.querySelector<HTMLElement>(view === 'panel' ? '.close' : 'button')?.focus({ preventScroll: true })
  }, [view])
  function toggle(next: boolean) {
    chosen.current = true
    setOpen(next)
  }
  useEffect(() => {
    if (view !== 'panel') return
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      chosen.current = true
      setOpen(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [view, setOpen])

  if (view === 'walking') return null
  if (view === 'arrival')
    return (
      <section ref={ref} aria-label="Paris" className="arrival card">
        <strong>Bienvenue à Paris</strong>
        <p>Scroll to stroll, or choose a building.</p>
        <button onClick={() => go(1)}>
          Explore the city <span aria-hidden="true">→</span>
        </button>
      </section>
    )
  if (view === 'doorstep')
    return (
      <section ref={ref} aria-label="Aditi’s home" className="arrival card doorstep">
        <strong>{place.name}</strong>
        <p>You’ve walked all the way home. The door is open.</p>
        <button onClick={leave}>
          Step inside <span aria-hidden="true">→</span>
        </button>
        <button className="quiet" onClick={() => go(0)}>
          Walk the city again
        </button>
      </section>
    )
  if (view === 'prompt')
    return (
      <section ref={ref} aria-label={place.nav} className="prompt card">
        <span>
          <small>{place.name}</small>
          <strong>{place.nav}</strong>
        </span>
        <button onClick={() => toggle(true)}>
          Look inside <span aria-hidden="true">→</span>
        </button>
      </section>
    )
  return (
    <section ref={ref} tabIndex={0} aria-label={heads[place.slug]} className="panel">
      <div className="heading">
        <small className="location">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 22C9 19 4 14 4 9a8 8 0 1 1 16 0c0 5-5 10-8 13Z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          {place.name}
          {data.sample ? ' · Sample content' : ''}
        </small>
        <button className="close" aria-label={'Close ' + heads[place.slug]} onClick={() => toggle(false)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" />
          </svg>
        </button>
      </div>
      <Section slug={place.slug} data={data} go={(slug) => go(places.findIndex((p) => p.slug === slug))} />
    </section>
  )
}
