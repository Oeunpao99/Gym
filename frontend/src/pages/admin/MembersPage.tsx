import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { deleteMember, listMembers } from '../../api/members'
import { downloadMembersCsv } from '../../api/reports'
import { listEntities } from '../../api/entities'
import { MemberFormModal } from './members/MemberFormModal'
import { MemberDetailsModal } from './members/MemberDetailsModal'
import { BuyPackageModal } from './members/BuyPackageModal'
import { Avatar } from '../../components/Avatar'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { FitTable } from '../../components/FitTable'
import { StatusBadge } from '../../components/StatusBadge'
import type { Branch, Member, MembershipType } from '../../types'
import { formatBalance } from '../../utils/time'
import { SkeletonTable } from '../../components/Skeleton'

// Drawing every member at once freezes the page when there are thousands.
const PAGE_SIZE = 50

export function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [membershipTypes, setMembershipTypes] = useState<MembershipType[]>([])
  const [branch, setBranch] = useState('')
  const [status, setStatus] = useState('')
  const [membershipType, setMembershipType] = useState('')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const searchParam = params.get('search') ?? ''
  const [search, setSearch] = useState(searchParam)
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const latestRequest = useRef(0)

  const [formMember, setFormMember] = useState<Member | null | undefined>(undefined)
  const [detailsMember, setDetailsMember] = useState<Member | null>(null)
  const [deletingMember, setDeletingMember] = useState<Member | null>(null)
  const [buyingMember, setBuyingMember] = useState<Member | null>(null)

  // The top bar search navigates here with ?search=, also while this page is already open.
  useEffect(() => setSearch(searchParam), [searchParam])

  async function load(count: number) {
    const request = ++latestRequest.current
    const data = await listMembers({
      branch: branch || undefined,
      status: status || undefined,
      membership_type: membershipType || undefined,
      search: search || undefined,
      // One extra tells whether there are more to show.
      limit: count + 1,
    })
    // A slow answer must not replace the result of a newer search.
    if (request !== latestRequest.current) return
    setMembers(data.slice(0, count))
    setHasMore(data.length > count)
    setLoading(false)
  }

  function refresh() {
    return load(Math.max(PAGE_SIZE, members.length))
  }

  async function showMore() {
    setLoadingMore(true)
    try {
      await load(members.length + PAGE_SIZE)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    listEntities<Branch>('/api/branches').then(setBranches)
    listEntities<MembershipType>('/api/membership-types').then(setMembershipTypes)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      load(PAGE_SIZE)
    }, 250)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch, status, membershipType, search])

  async function handleDelete(member: Member) {
    await deleteMember(member.id)
    refresh()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Members</h2>
          <p className="page-subtitle">Everyone registered, and the hours they have left.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadMembersCsv}>Export CSV</button>
          <button className="primary" onClick={() => setFormMember(null)}>
            New member
          </button>
        </div>
      </div>

      <div className="mb-3.5 flex flex-wrap gap-2.5">
        <input
          className="flex-[1_1_240px]"
          placeholder="Search name/email/phone/code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {branches.length > 1 && (
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Low hours">Low hours</option>
          <option value="No hours">No hours</option>
        </select>
        <select value={membershipType} onChange={(e) => setMembershipType(e.target.value)}>
          <option value="">All packages</option>
          {membershipTypes.map((mt) => (
            <option key={mt.id} value={mt.name}>
              {mt.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonTable />
      ) : (
        <>
        <FitTable>
            <thead>
              <tr>
                <th>Member</th>
                <th>Hours left</th>
                {branches.length > 1 && <th>Branch</th>}
                <th className="optional">Trainer</th>
                <th className="optional">Joined</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="person">
                      <Avatar name={m.name} photoUrl={m.photo_url} />
                      <span>
                        {m.name}
                        <small>{m.member_code}</small>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className="person">
                      <span>
                        {formatBalance(m.minutes_left)}
                        <small>{m.membership_type}</small>
                      </span>
                    </span>
                  </td>
                  {branches.length > 1 && <td>{m.branch}</td>}
                  <td className="optional">{m.trainer_name ?? '—'}</td>
                  <td className="optional">{m.join_date ?? '—'}</td>
                  <td>
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="actions-cell">
                    <button onClick={() => setDetailsMember(m)}>Details</button>
                    <button onClick={() => setFormMember(m)}>Edit</button>
                    <button onClick={() => setBuyingMember(m)}>Buy hours</button>
                    <button onClick={() => navigate(`/members/${m.id}/billing`)}>Billing</button>
                    <button className="danger" onClick={() => setDeletingMember(m)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    No members found.
                  </td>
                </tr>
              )}
            </tbody>
          </FitTable>
        {hasMore && (
          <div className="flex justify-center pb-6">
            <button onClick={showMore} disabled={loadingMore}>
              {loadingMore ? 'Loading...' : 'Show more members'}
            </button>
          </div>
        )}
        </>
      )}

      {formMember !== undefined && (
        <MemberFormModal member={formMember} onClose={() => setFormMember(undefined)} onSaved={refresh} />
      )}
      {detailsMember && <MemberDetailsModal member={detailsMember} onClose={() => setDetailsMember(null)} />}
      {deletingMember && (
        <ConfirmDialog
          title={`Delete ${deletingMember.name}?`}
          message={`Balance: ${formatBalance(deletingMember.minutes_left)}. Their visit history is deleted too, but sales are kept. This cannot be undone.`}
          onConfirm={() => handleDelete(deletingMember)}
          onClose={() => setDeletingMember(null)}
        />
      )}
      {buyingMember && (
        <BuyPackageModal member={buyingMember} onClose={() => setBuyingMember(null)} onSaved={refresh} />
      )}
    </div>
  )
}
