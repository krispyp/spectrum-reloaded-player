import type {GameGuide} from "./guides"

export function EnhancementNotes({guide}: {guide: GameGuide}) {
  if (!guide.enhancementNotes?.length) return null
  return <details className="enhancement-notes">
    <summary>About the enhancements</summary>
    {guide.enhancementNotes.map(note=><p key={note}>{note}</p>)}
  </details>
}

export function ManualIntro({guide}: {guide: GameGuide}) {
  const {description, manual} = guide
  if (!manual) return <p>{description}</p>
  return <div className="manual-intro">
    <p>{description}</p>
    <p><strong>{manual.heading}</strong> {manual.goal}</p>
    {manual.start && <p><strong>To start</strong> {manual.start}</p>}
  </div>
}
