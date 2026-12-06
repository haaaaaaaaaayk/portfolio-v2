import { projectById, type CaseId } from '../content/projects'
import { CaseArticle } from './CaseArticle'
import { GlassDialog } from './GlassDialog'

/**
 * Full-viewport glass overlay for a case study. Used by variants that
 * are not themselves a reading surface (Desktop OS, Spatial, Lab).
 */
export function CaseDialog({
  id,
  onClose,
}: {
  id: CaseId | null
  onClose: () => void
}) {
  const project = id ? projectById(id) : null
  return (
    <GlassDialog open={!!project} label={project ? `Case study: ${project.title}` : ''} onClose={onClose}>
      {project && <CaseArticle project={project} />}
    </GlassDialog>
  )
}
