import { useState, type FormEvent } from 'react';
import {
  isoDateSchema,
  TOURNAMENT_STATUSES,
  type CreateTournamentInput,
  type TournamentRecord,
  type TournamentStatusValue,
  type UpdateTournamentInput,
} from '@bgmi/shared';
import { Button, Modal, NoticeBanner } from '../ui';

const STATUS_LABELS: Record<TournamentStatusValue, string> = {
  upcoming: 'Upcoming',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export interface TournamentFormModalProps {
  readonly mode: 'create' | 'edit';
  readonly initial?: TournamentRecord;
  readonly onClose: () => void;
  readonly onSubmit: (
    payload: CreateTournamentInput | UpdateTournamentInput,
  ) => Promise<void>;
}

interface FieldErrors {
  name?: string;
  startDate?: string;
  endDate?: string;
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function TournamentFormModal({
  mode,
  initial,
  onClose,
  onSubmit,
}: TournamentFormModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [organizer, setOrganizer] = useState(initial?.organizer ?? '');
  const [region, setRegion] = useState(initial?.region ?? '');
  const [format, setFormat] = useState(initial?.format ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [status, setStatus] = useState<TournamentStatusValue>(initial?.status ?? 'upcoming');
  const [description, setDescription] = useState(initial?.description ?? '');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty =
    name !== (initial?.name ?? '') ||
    organizer !== (initial?.organizer ?? '') ||
    region !== (initial?.region ?? '') ||
    format !== (initial?.format ?? '') ||
    startDate !== (initial?.startDate ?? '') ||
    endDate !== (initial?.endDate ?? '') ||
    status !== (initial?.status ?? 'upcoming') ||
    description !== (initial?.description ?? '');

  const requestClose = () => {
    if (submitting) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (name.trim().length === 0) {
      errors.name = 'Tournament name is required.';
    }
    if (startDate.trim().length > 0 && !isoDateSchema.safeParse(startDate.trim()).success) {
      errors.startDate = 'Enter a valid calendar date (YYYY-MM-DD).';
    }
    if (endDate.trim().length > 0 && !isoDateSchema.safeParse(endDate.trim()).success) {
      errors.endDate = 'Enter a valid calendar date (YYYY-MM-DD).';
    }
    if (
      !errors.startDate &&
      !errors.endDate &&
      startDate.trim().length > 0 &&
      endDate.trim().length > 0 &&
      endDate.trim() < startDate.trim()
    ) {
      errors.endDate = 'End date cannot be earlier than start date.';
    }
    return errors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload: UpdateTournamentInput = {
      name: name.trim(),
      organizer: emptyToNull(organizer),
      region: emptyToNull(region),
      format: emptyToNull(format),
      startDate: emptyToNull(startDate),
      endDate: emptyToNull(endDate),
      status,
      description: emptyToNull(description),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to save tournament. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={mode === 'create' ? 'Create Tournament' : 'Edit Tournament'}
      onClose={requestClose}
      footer={
        <>
          {confirmDiscard ? (
            <>
              <span className="text-warning" style={{ fontSize: 12, marginRight: 'auto' }}>
                Discard unsaved changes?
              </span>
              <Button variant="secondary" size="sm" onClick={() => setConfirmDiscard(false)}>
                Keep Editing
              </Button>
              <Button variant="primary" size="sm" onClick={onClose}>
                Discard
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={requestClose} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="tournament-form"
                variant="primary"
                size="sm"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : mode === 'create' ? 'Create Tournament' : 'Save Changes'}
              </Button>
            </>
          )}
        </>
      }
    >
      <form id="tournament-form" className="stack-md" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="notice-banner" role="alert" style={{ borderColor: 'rgba(255,179,173,0.45)', backgroundColor: 'rgba(255,179,173,0.08)', color: 'var(--color-error)' }}>
            {submitError}
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="trn-name">
            Tournament Name <span className="text-error">*</span>
          </label>
          <input
            id="trn-name"
            className="input"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setConfirmDiscard(false);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
            }}
            placeholder="e.g. Regional Split 2027"
            required
            disabled={submitting}
          />
          {fieldErrors.name && (
            <span className="text-error" role="alert" style={{ fontSize: 11 }}>
              {fieldErrors.name}
            </span>
          )}
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="trn-start-date">
              Start Date
            </label>
            <input
              id="trn-start-date"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setConfirmDiscard(false);
                if (fieldErrors.startDate || fieldErrors.endDate) {
                  setFieldErrors((p) => ({ ...p, startDate: undefined, endDate: undefined }));
                }
              }}
              disabled={submitting}
            />
            {fieldErrors.startDate && (
              <span className="text-error" role="alert" style={{ fontSize: 11 }}>
                {fieldErrors.startDate}
              </span>
            )}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="trn-end-date">
              End Date
            </label>
            <input
              id="trn-end-date"
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setConfirmDiscard(false);
                if (fieldErrors.endDate) setFieldErrors((p) => ({ ...p, endDate: undefined }));
              }}
              disabled={submitting}
            />
            {fieldErrors.endDate && (
              <span className="text-error" role="alert" style={{ fontSize: 11 }}>
                {fieldErrors.endDate}
              </span>
            )}
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="trn-organizer">
              Organizer
            </label>
            <input
              id="trn-organizer"
              className="input"
              value={organizer}
              onChange={(e) => {
                setOrganizer(e.target.value);
                setConfirmDiscard(false);
              }}
              placeholder="Optional"
              disabled={submitting}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="trn-region">
              Region
            </label>
            <input
              id="trn-region"
              className="input"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setConfirmDiscard(false);
              }}
              placeholder="Optional (e.g. India)"
              disabled={submitting}
            />
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="trn-format">
              Format
            </label>
            <input
              id="trn-format"
              className="input"
              value={format}
              onChange={(e) => {
                setFormat(e.target.value);
                setConfirmDiscard(false);
              }}
              placeholder="Optional (e.g. League + Finals)"
              disabled={submitting}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="trn-status">
              Status
            </label>
            <select
              id="trn-status"
              className="select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as TournamentStatusValue);
                setConfirmDiscard(false);
              }}
              disabled={submitting}
            >
              {TOURNAMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="trn-description">
            Description
          </label>
          <textarea
            id="trn-description"
            className="input"
            rows={3}
            style={{ height: 'auto', padding: '10px 12px', resize: 'vertical' }}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setConfirmDiscard(false);
            }}
            placeholder="Optional tournament notes or context"
            disabled={submitting}
          />
        </div>

        <NoticeBanner>
          Saved locally to SQLite. Tournament names do not need to be globally unique.
        </NoticeBanner>
      </form>
    </Modal>
  );
}
