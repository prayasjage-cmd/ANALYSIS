import { useEffect, useState } from 'react';
import { Archive, ArrowLeft, Edit3, RefreshCw } from 'lucide-react';
import {
  TOURNAMENT_STATUSES,
  type CreateTournamentInput,
  type TournamentRecord,
  type TournamentStatusValue,
  type UpdateTournamentInput,
} from '@bgmi/shared';
import {
  ApiClientError,
  apiClient,
  createApiClient,
  type ApiClientOptions,
} from '../lib/apiClient';
import { Badge, Button, Card, Modal, NoticeBanner } from '../components/ui';
import { TournamentFormModal } from '../components/tournaments/TournamentFormModal';

const STATUS_DISPLAY: Record<
  TournamentStatusValue,
  { label: string; tone: 'success' | 'warning' | 'neutral' | 'error' }
> = {
  active: { label: 'Active', tone: 'success' },
  upcoming: { label: 'Upcoming', tone: 'warning' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'error' },
};

export interface TournamentDetailsPageProps {
  readonly tournamentId: string;
  readonly onBack: () => void;
  readonly clientOptions?: ApiClientOptions;
}

export function TournamentDetailsPage({
  tournamentId,
  onBack,
  clientOptions,
}: TournamentDetailsPageProps) {
  const [tournament, setTournament] = useState<TournamentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<TournamentStatusValue>('upcoming');
  const [busyAction, setBusyAction] = useState<'status' | 'archive' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [reloadToken, setReloadToken] = useState(0);

  const retryLoad = () => {
    setLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;

    client
      .getTournament(tournamentId, controller.signal)
      .then((record) => {
        if (!controller.signal.aborted) {
          setTournament(record);
          setPendingStatus(record.status);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const notFound = err instanceof ApiClientError && err.statusCode === 404;
        setError({
          message: err instanceof Error ? err.message : 'Unable to load tournament.',
          notFound,
        });
        setLoading(false);
      });

    return () => controller.abort();
  }, [clientOptions, tournamentId, reloadToken]);

  const handleEdit = async (payload: CreateTournamentInput | UpdateTournamentInput) => {
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;
    const updated = await client.updateTournament(tournamentId, payload as UpdateTournamentInput);
    setTournament(updated);
    setPendingStatus(updated.status);
  };

  const handleStatusSave = async () => {
    if (!tournament || busyAction || pendingStatus === tournament.status) return;
    setBusyAction('status');
    setActionError(null);
    try {
      const client = clientOptions ? createApiClient(clientOptions) : apiClient;
      const updated = await client.updateTournamentStatus(tournament.id, pendingStatus);
      setTournament(updated);
      setPendingStatus(updated.status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleArchive = async () => {
    if (!tournament || busyAction) return;
    setBusyAction('archive');
    setActionError(null);
    try {
      const client = clientOptions ? createApiClient(clientOptions) : apiClient;
      const archived = await client.archiveTournament(tournament.id);
      setTournament(archived);
      setArchiveOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to archive tournament.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <>
      <div className="breadcrumbs">
        <button type="button" className="breadcrumb-link" onClick={onBack}>
          Tournaments
        </button>
        <span>/</span>
        <span className="mono">{tournament ? tournament.name : tournamentId}</span>
      </div>

      {loading ? (
        <Card>
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-outline)' }}>
            Loading tournament details...
          </div>
        </Card>
      ) : error || !tournament ? (
        <Card>
          <div className="stack-md">
            <h1 className="page-title" style={{ fontSize: 20 }}>
              {error?.notFound ? 'Tournament not found' : 'Unable to load tournament'}
            </h1>
            <p className="text-muted" style={{ margin: 0 }}>
              {error?.message ?? 'The requested tournament record does not exist.'}
            </p>
            <div className="row-wrap">
              <Button onClick={onBack}>
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back to Tournaments</span>
              </Button>
              {!error?.notFound && (
                <Button variant="primary" onClick={retryLoad}>
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="page-header">
            <div className="page-header-copy">
              <div className="page-title-row">
                <h1 className="page-title">{tournament.name}</h1>
                <Badge tone={STATUS_DISPLAY[tournament.status].tone}>
                  {STATUS_DISPLAY[tournament.status].label}
                </Badge>
                {tournament.archivedAt && (
                  <Badge tone="neutral">
                    <Archive size={11} aria-hidden="true" />
                    Archived
                  </Badge>
                )}
              </div>
              <p className="page-subtitle">
                {tournament.organizer ?? 'No organizer specified'}
                {tournament.region ? ` • ${tournament.region}` : ''}
              </p>
            </div>
            <div className="page-actions">
              <Button onClick={onBack}>
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </Button>
              <Button variant="primary" onClick={() => setEditOpen(true)}>
                <Edit3 size={14} aria-hidden="true" />
                <span>Edit</span>
              </Button>
              {!tournament.archivedAt && (
                <Button onClick={() => setArchiveOpen(true)}>
                  <Archive size={14} aria-hidden="true" />
                  <span>Archive</span>
                </Button>
              )}
            </div>
          </div>

          {actionError && (
            <NoticeBanner>
              <span className="text-error">{actionError}</span>
            </NoticeBanner>
          )}

          <div className="grid-2-col">
            <Card>
              <h3 className="card-title" style={{ marginBottom: 14 }}>
                Tournament Information
              </h3>
              <div className="field-grid-2">
                <div className="metric-tile">
                  <span className="metric-tile-label">Start Date</span>
                  <span className="metric-tile-value">{tournament.startDate ?? 'Not set'}</span>
                </div>
                <div className="metric-tile">
                  <span className="metric-tile-label">End Date</span>
                  <span className="metric-tile-value">{tournament.endDate ?? 'Not set'}</span>
                </div>
                <div className="metric-tile">
                  <span className="metric-tile-label">Organizer</span>
                  <span className="metric-tile-value">{tournament.organizer ?? '—'}</span>
                </div>
                <div className="metric-tile">
                  <span className="metric-tile-label">Region</span>
                  <span className="metric-tile-value">{tournament.region ?? '—'}</span>
                </div>
                <div className="metric-tile">
                  <span className="metric-tile-label">Format</span>
                  <span className="metric-tile-value">{tournament.format ?? '—'}</span>
                </div>
                <div className="metric-tile">
                  <span className="metric-tile-label">Record ID</span>
                  <span className="metric-tile-value">{tournament.id}</span>
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <div className="text-muted" style={{ fontSize: 11, marginBottom: 4 }}>
                  Description
                </div>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-on-surface-variant)' }}>
                  {tournament.description ?? 'No description added.'}
                </p>
              </div>
              <div className="card-footer-meta mono" style={{ fontSize: 11 }}>
                <span>Created: {tournament.createdAt}</span>
                <span>Updated: {tournament.updatedAt}</span>
              </div>
            </Card>

            <div className="stack-md">
              <Card>
                <h3 className="card-title" style={{ marginBottom: 12 }}>
                  Status Management
                </h3>
                <div className="row-wrap">
                  <select
                    className="select select--compact"
                    aria-label="Change tournament status"
                    value={pendingStatus}
                    onChange={(e) => setPendingStatus(e.target.value as TournamentStatusValue)}
                    disabled={busyAction !== null}
                  >
                    {TOURNAMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_DISPLAY[s].label}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busyAction !== null || pendingStatus === tournament.status}
                    onClick={handleStatusSave}
                  >
                    {busyAction === 'status' ? 'Updating...' : 'Update Status'}
                  </Button>
                </div>
              </Card>

              <Card>
                <h3 className="card-title" style={{ marginBottom: 10 }}>
                  Related Teams &amp; Matches
                </h3>
                <NoticeBanner>
                  Team enrollment, match scheduling, and standings links will appear here in future
                  phases. No team or match records are fabricated.
                </NoticeBanner>
              </Card>
            </div>
          </div>

          {editOpen && (
            <TournamentFormModal
              mode="edit"
              initial={tournament}
              onClose={() => setEditOpen(false)}
              onSubmit={handleEdit}
            />
          )}

          {archiveOpen && (
            <Modal
              title="Archive Tournament"
              onClose={() => (busyAction ? undefined : setArchiveOpen(false))}
              footer={
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setArchiveOpen(false)}
                    disabled={busyAction !== null}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleArchive}
                    disabled={busyAction !== null}
                  >
                    {busyAction === 'archive' ? 'Archiving...' : 'Confirm Archive'}
                  </Button>
                </>
              }
            >
              <p style={{ margin: 0 }}>
                Archiving <strong>{tournament.name}</strong> will hide it from the default active
                tournament list.
              </p>
              <NoticeBanner>
                The historical record and any future match relationships are{' '}
                <strong>retained safely in SQLite</strong>. You can view archived tournaments using
                the &ldquo;Include archived&rdquo; filter.
              </NoticeBanner>
            </Modal>
          )}
        </>
      )}
    </>
  );
}
