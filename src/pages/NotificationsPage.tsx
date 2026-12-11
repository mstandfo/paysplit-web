import { useState } from 'react'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { api } from '../api/client'
import type { AppNotification, Page } from '../api/types'
import { Card, Empty, ErrorBox, Spinner } from '../components/common'
import { Pager } from '../components/more'
import { dateTime, qs } from '../lib/format'

export default function NotificationsPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const q = useQuery({
    queryKey: ['notifications', page, unreadOnly],
    queryFn: () => api<Page<AppNotification> & { unreadCount: number }>('/notifications?' + qs({ page, limit: 10, unreadOnly: unreadOnly ? 'true' : '' })),
    placeholderData: keepPreviousData,
  })
  const done = () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) }
  const read = useMutation({ mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'POST' }), onSuccess: done })
  const readAll = useMutation({ mutationFn: () => api('/notifications/read-all', { method: 'POST' }), onSuccess: done })

  return (
    <>
      <div className="head">
        <h1>Notifications {q.data ? <span className="badge">{q.data.unreadCount} unread</span> : null}</h1>
        <button type="button" className="btn small" disabled={readAll.isPending || !q.data?.unreadCount} onClick={() => readAll.mutate()}>Mark all as read</button>
      </div>
      <Card>
        <label className="check"><input type="checkbox" checked={unreadOnly} onChange={(e) => { setUnreadOnly(e.target.checked); setPage(1) }} /> Show unread only</label>
        {q.isLoading ? <Spinner /> : q.isError ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> :
          !q.data?.data.length ? <Empty title="You're all caught up">No notifications to show.</Empty> : (
            <>
              <ul className="list">
                {q.data.data.map((n) => (
                  <li key={n.id} style={{ alignItems: 'flex-start' }}>
                    <div>
                      <strong>{n.title}</strong> {!n.read && <span className="badge warn">New</span>}
                      <p style={{ margin: '4px 0' }}>{n.body}</p>
                      <span className="muted">{dateTime(n.createdAt)}</span>
                    </div>
                    {!n.read && <button type="button" className="btn small ghost" disabled={read.isPending} onClick={() => read.mutate(n.id)}>Mark read</button>}
                  </li>
                ))}
              </ul>
              <Pager page={q.data.pagination.page} pages={q.data.pagination.pages} onPage={setPage} />
            </>
          )}
      </Card>
    </>
  )
}
