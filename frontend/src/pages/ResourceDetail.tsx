import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import {
  isCollaborativeType,
  type Comment,
  type Participant,
  type Participation,
  type ProgressState,
  type Resource,
  type ResourceMessage,
  type ShareResult,
} from '../types'

export function ResourceDetail() {
  const { slug } = useParams<{ slug: string }>()
  const { token, user } = useAuth()
  const [r, setR] = useState<Resource | null>(null)
  const [progress, setProgress] = useState<ProgressState | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [participants, setParticipants] = useState<Participant[]>([])
  const [messages, setMessages] = useState<ResourceMessage[]>([])
  const [commentBody, setCommentBody] = useState('')
  const [messageBody, setMessageBody] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [shareMsg, setShareMsg] = useState<string | null>(null)
  const [inviteOk, setInviteOk] = useState<string | null>(null)
  const [invitedHere, setInvitedHere] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const isAuthor = Boolean(user && r && r.author_id === user.id)
  const collaborative = r ? isCollaborativeType(r.resource_type) : false
  const isParticipant = Boolean(
    user && (participants.some((p) => p.user_id === user.id) || invitedHere),
  )
  const showCollab = collaborative && Boolean(token) && (isAuthor || isParticipant)

  const load = useCallback(async () => {
    if (!slug) return
    setErr(null)
    setShareMsg(null)
    setInviteOk(null)
    try {
      const res = await fetch(`/api/resources/by-slug/${encodeURIComponent(slug)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) throw new Error('Ressource introuvable')
      const data = (await res.json()) as Resource
      setR(data)
      const cc = await apiGet<Comment[]>(`/api/comments/resource/${data.id}`)
      setComments(cc)
      if (token) {
        const pr = await apiGet<ProgressState>(`/api/progress/resource/${data.id}`, token)
        setProgress(pr)
        const mineParts = await apiGet<Participation[]>('/api/participations/mine', token).catch(
          () => [] as Participation[],
        )
        const amInvited = mineParts.some((p) => p.resource_id === data.id)
        setInvitedHere(amInvited)
        if (isCollaborativeType(data.resource_type)) {
          try {
            const parts = await apiGet<Participant[]>(
              `/api/resources/${data.id}/participants`,
              token,
            )
            setParticipants(parts)
            const msgs = await apiGet<ResourceMessage[]>(`/api/resources/${data.id}/messages`, token)
            setMessages(msgs)
          } catch {
            setParticipants([])
            setMessages([])
            if (amInvited) {
              setErr(
                'Vous êtes invité sur cette activité. Rechargez la page ou ouvrez-la depuis Mon espace.',
              )
            }
          }
        } else {
          setParticipants([])
          setMessages([])
        }
      } else {
        setProgress(null)
        setParticipants([])
        setMessages([])
        setInvitedHere(false)
      }
    } catch (e) {
      setErr((e as Error).message)
    }
  }, [slug, token])

  useEffect(() => {
    load()
  }, [load])

  const toggleProgress = async (patch: Partial<ProgressState>) => {
    if (!r || !token) return
    const updated = await apiSend<ProgressState & { title?: string; slug?: string }>(
      `/api/progress/resource/${r.id}`,
      'PATCH',
      patch,
      token,
    )
    setProgress({
      resource_id: updated.resource_id,
      is_favourite: updated.is_favourite,
      exploited: updated.exploited,
      bookmarked: updated.bookmarked,
    })
  }

  const share = async () => {
    if (!r || !token) return
    setErr(null)
    try {
      const result = await apiSend<ShareResult>(`/api/resources/id/${r.id}/share`, 'POST', {}, token)
      const full = `${window.location.origin}${result.share_url}`
      try {
        await navigator.clipboard.writeText(full)
      } catch {
        /* presse-papiers indisponible */
      }
      setShareMsg(`${result.message || 'Lien prêt.'} ${full}`)
      load()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  const invite = async (e: FormEvent) => {
    e.preventDefault()
    if (!r || !token || !inviteEmail.trim()) return
    setErr(null)
    setInviteOk(null)
    try {
      const invited = await apiSend<Participant>(
        `/api/resources/${r.id}/participants/invite`,
        'POST',
        { email: inviteEmail.trim() },
        token,
      )
      setInviteEmail('')
      setInviteOk(
        `Invitation envoyée à ${invited.email}. La personne verra l'activité dans Mon espace → Invitations reçues.`,
      )
      load()
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault()
    if (!r || !token || !messageBody.trim()) return
    await apiSend(`/api/resources/${r.id}/messages`, 'POST', { body: messageBody.trim() }, token)
    setMessageBody('')
    const msgs = await apiGet<ResourceMessage[]>(`/api/resources/${r.id}/messages`, token)
    setMessages(msgs)
  }

  const sendComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!r || !token || !commentBody.trim()) return
    await apiSend(`/api/comments/resource/${r.id}`, 'POST', { body: commentBody.trim() }, token)
    setCommentBody('')
    load()
  }

  if (err && !r) {
    return (
      <div className="page">
        <p className="error">{err}</p>
        <Link to="/ressources">Retour au catalogue</Link>
      </div>
    )
  }
  if (!r) return <div className="page muted">Chargement…</div>

  const fav = progress?.is_favourite ?? false
  const exploited = progress?.exploited
  const bookmarked = progress?.bookmarked ?? false

  const canShareAsCitizen =
    Boolean(token && r && r.status === 'published' && r.visibility === 'public')
  const canAuthorShare = Boolean(
    token && isAuthor && r && ['draft', 'pending', 'published'].includes(r.status),
  )
  const showShareBlock = canShareAsCitizen || canAuthorShare

  return (
    <article className="page prose">
      <p className="eyebrow">
        {r.resource_type} · {r.visibility} · {r.status}
      </p>
      <h1>{r.title}</h1>
      <p className="lead">{r.summary}</p>

      {isAuthor && (
        <p>
          <Link className="btn ghost" to={`/mes-ressources/${r.id}/editer`}>
            Modifier
          </Link>
        </p>
      )}

      {user && (
        <section className="card progress-panel">
          <h2>Ma progression</h2>
          <div className="toolbar progress-toolbar">
            <button
              type="button"
              className={`btn ghost${fav ? ' active' : ''}`}
              onClick={() => toggleProgress({ is_favourite: !fav })}
            >
              {fav ? '★ Retirer des favoris' : '☆ Ajouter aux favoris'}
            </button>
            <button
              type="button"
              className={`btn ghost${exploited === true ? ' active' : ''}`}
              onClick={() => toggleProgress({ exploited: exploited === true ? false : true })}
            >
              {exploited === true ? 'Marquer non exploitée' : 'Marquer exploitée'}
            </button>
            <button
              type="button"
              className={`btn ghost${exploited === false ? ' active' : ''}`}
              onClick={() => toggleProgress({ exploited: exploited === false ? null : false })}
            >
              {exploited === false ? 'Annuler « non exploitée »' : 'Marquer non exploitée'}
            </button>
            <button
              type="button"
              className={`btn ghost${bookmarked ? ' active' : ''}`}
              onClick={() => toggleProgress({ bookmarked: !bookmarked })}
            >
              {bookmarked ? 'Retirer de côté' : 'Mettre de côté'}
            </button>
          </div>
        </section>
      )}

      {showShareBlock && (
        <section className="card share-panel">
          <h2>Partager cette publication</h2>
          {isAuthor && r.visibility === 'private' && (
            <p className="muted small">
              Votre brouillon privé passera en <strong>partagé</strong> (visible par les comptes connectés).
            </p>
          )}
          {isAuthor && r.status === 'pending' && (
            <p className="muted small">En attente de validation : le lien pourra être diffusé une fois publiée.</p>
          )}
          {!isAuthor && canShareAsCitizen && (
            <p className="muted small">
              Recommandez cette ressource publique en envoyant le lien à d&apos;autres personnes.
            </p>
          )}
          <button type="button" className="btn" onClick={share}>
            {isAuthor && r.visibility === 'private'
              ? 'Partager (passer en visibilité partagée)'
              : 'Copier le lien de partage'}
          </button>
          {shareMsg && <p className="muted small share-feedback">{shareMsg}</p>}
        </section>
      )}

      <div className="markdown-body">{r.body}</div>

      {showCollab && (
        <section className="card collab-panel">
          <h2>Activité collaborative</h2>
          <p className="muted small">
            Invitez des participants et échangez des messages dans le cadre de cette ressource.
          </p>

          {isAuthor && (
            <form className="stack invite-form" onSubmit={invite}>
              <label className="field">
                <span>Inviter un participant (email du compte)</span>
                <input
                  className="input"
                  type="email"
                  placeholder="ex. citoyen2@demo.fr"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </label>
              <button type="submit" className="btn">
                Envoyer l&apos;invitation
              </button>
              {inviteOk && <p className="muted small">{inviteOk}</p>}
            </form>
          )}

          <h3>Participants ({participants.length})</h3>
          <ul className="list flat participant-list">
            {participants.map((p) => (
              <li key={p.id}>
                <strong>{p.full_name || p.email}</strong>
                {p.is_owner && <span className="pill">Auteur</span>}
                <span className="muted small"> · {p.email}</span>
              </li>
            ))}
          </ul>

          <h3>Messages entre participants</h3>
          <ul className="message-list">
            {messages.map((m) => (
              <li key={m.id} className="card message-item">
                <strong>{m.author_name}</strong>
                <span className="muted small"> · {new Date(m.created_at).toLocaleString()}</span>
                <p>{m.body}</p>
              </li>
            ))}
          </ul>
          {!messages.length && <p className="muted">Aucun message pour le moment.</p>}
          <form className="stack" onSubmit={sendMessage}>
            <textarea
              className="input"
              rows={3}
              placeholder="Votre message aux participants…"
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
            />
            <button type="submit" className="btn">
              Envoyer
            </button>
          </form>
        </section>
      )}

      {collaborative && token && !showCollab && (
        <p className="muted card">
          Cette ressource est une activité. Seuls l&apos;auteur et les participants invités peuvent accéder à
          l&apos;espace de messages.
        </p>
      )}

      <section className="comments">
        <h2>Échanges publics</h2>
        <ul>
          {comments.map((c) => (
            <li key={c.id} className="card">
              <strong>{c.author_name || 'Utilisateur'}</strong>
              <span className="muted small"> · {new Date(c.created_at).toLocaleString()}</span>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
        {token ? (
          <form onSubmit={sendComment} className="stack">
            <textarea
              className="input"
              rows={3}
              placeholder="Votre commentaire public…"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
            />
            <button type="submit" className="btn">
              Publier
            </button>
          </form>
        ) : (
          <p className="muted">
            <Link to="/connexion">Connectez-vous</Link> pour commenter.
          </p>
        )}
      </section>
      {err && <p className="error">{err}</p>}
    </article>
  )
}
