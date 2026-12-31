'use client';

import { MouseEvent, useEffect, useState } from 'react';
import Image from 'next/image';

import type { ChallengeRecord, ChallengeStatus } from '@/lib/storage/challenges';
import styles from './dashboard.module.css';

type Filter = 'all' | ChallengeStatus;

const FILTERS: Filter[] = ['all', 'pending', 'approved', 'rejected'];

const Stat = ({ label, value }: { label: string; value: number }) => {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
};

const fetchChallenges = async (): Promise<ChallengeRecord[]> => {
  const response = await fetch('/api/challenges');
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Unable to load challenges.');
  }

  return result.challenges;
};

const Status = ({ status }: { status: ChallengeStatus }) => {
  return (
    <span className={`${styles.status} ${styles[status]}`}>
      {status}
    </span>
  );
};

const formatHashtags = (hashtags: string[]) => {
  return hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ');
};

const formatElapsed = (seconds: number) => {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const Dashboard = () => {
  const [pendingStatus, setPendingStatus] = useState<ChallengeStatus | null>(null);
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [copyMessage, setCopyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  const visible = challenges.filter((item) => filter === 'all' || item.status === filter);
  const selected = challenges.find((item) => item.id === selectedId);

  const counts = challenges.reduce((acc, challenge) => {
    if (challenge.status === 'rejected') acc.rejected = acc.rejected + 1;
    if (challenge.status === 'pending') acc.pending = acc.pending + 1;
    if (challenge.status === 'deleted') acc.deleted = acc.deleted + 1;
    if (challenge.status === 'approved') {
      if (!challenge.tiktok) acc.queued = acc.queued + 1;
      acc.approved = acc.approved + 1;
    }

    const { total, ...rest } = acc;

    acc.total = Object.values(rest).reduce((acc, item) => acc + item);
    return acc;
  }, {
    rejected: 0,
    approved: 0,
    deleted: 0,
    pending: 0,
    queued: 0,
    total: 0
  });

  const deleteOrRestoreChallenge = (challenge: ChallengeRecord) => async (e: MouseEvent) => {
    e.stopPropagation();

    if (challenge.status === 'deleted') return updateStatus(challenge.id, 'pending')();

    setPendingStatus('deleted');
    setError('');

    try {
      const response = await fetch(`/api/challenges/${challenge.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Delete update failed.');
      }

      setChallenges((current) => current.filter(({ id }) => id !== challenge.id));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete challenge.');
    } finally {
      setPendingStatus(null);
    }
  };

  const updateStatus = (id: string, status: ChallengeStatus) => async () => {
    setPendingStatus(status);
    setError('');

    try {
      const response = await fetch(`/api/challenges/${id}`, {
        body: JSON.stringify({ status }),
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Status update failed.');
      }

      setChallenges((current) => current.map((item) => (
        item.id === id ? result.record : item
      )));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update challenge.');
    } finally {
      setPendingStatus(null);
    }
  };

  const selectChallenge = (id: string) => () => {
    setSelectedId(id)
  };

  const sendToTikTok = async (id: string) => {
    setSending(true);
    setError('');

    try {
      const response = await fetch(`/api/tiktok/draft/${id}`, {
        method: 'POST'
      });
      
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'TikTok upload failed.');
      }

      setChallenges((current) => current.map((item) => (item.id === id ? result.record : item)));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'TikTok upload failed.');
    } finally {
      setSending(false);
    }
  };

  const generateChallenge = async () => {
    setGenerating(true);
    setElapsed(0);
    setError('');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Generation failed.');
      }

      const record: ChallengeRecord = result.record;

      setChallenges((current) => [record, ...current]);
      setSelectedId(record.id);
      setFilter('all');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to generate challenge.');
    } finally {
      setGenerating(false);
    }
  };

  const copyCaption = async () => {
    if (!selected) return;

    const { caption, hashtags } = selected.challenge;

    try {
      await navigator.clipboard.writeText(`${caption}\n\n${formatHashtags(hashtags)}`);
      setCopyMessage('Copied');
    } catch {
      setCopyMessage('Copy failed. Select the text and copy it.');
    }

    setTimeout(() => setCopyMessage(''), 2500);
  };

  // Count the seconds and warn before leaving while a challenge is generating.
  useEffect(() => {
    if (!generating) return;

    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);

    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', warn);
    };
  }, [generating]);

  useEffect(() => {
    fetchChallenges()
    .then((records) => {
      setSelectedId((current) => current ?? records[0]?.id ?? null);
      setChallenges(records);
    })
    .catch((error) => setError(error.message))
    .finally(() => setLoading(false));
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.brand}>ALGRITH</p>
          <h1>Content Studio</h1>
          <p className={styles.subtitle}>
            Generate, review and manage your JavaScript teasers.
          </p>
        </div>

        <button
          className={styles.generateButton}
          onClick={generateChallenge}
          disabled={generating}
        >
          {generating ? `Generating... ${formatElapsed(elapsed)}` : '+ Generate challenge'}
        </button>
      </header>

      {generating && (
        <p className={styles.notice} role="status">
          This can take several minutes. Keep this page open.
        </p>
      )}

      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      <section className={styles.stats}>
        <Stat label="Total" value={counts.total} />
        <Stat label="Pending" value={counts.pending} />
        <Stat label="Approved" value={counts.approved} />
        <Stat value={counts.queued} label="Queued" />
        <Stat label="Deleted" value={counts.deleted} />
        <Stat label="Rejected" value={counts.rejected} />
      </section>

      <section className={styles.workspace}>
        <aside className={styles.sidebar}>
          <h2>Challenge history ({visible.length})</h2>

          <div className={styles.filters}>
            {FILTERS.map((value) => (
              <button
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value}
              </button>
            ))}
          </div>

          {loading ? (
            <p>Loading challenges...</p>
          ) : visible.length === 0 ? (
            <p className={styles.empty}>
              {challenges.length === 0
                ? 'No challenges yet. Generate your first challenge.'
                : `No ${filter} challenges.`}
            </p>
          ) : (
            <div className={styles.history}>
              {visible.map((item) => (
                <div
                  className={`${styles.historyItem} ${selectedId === item.id ? styles.active : ''}`}
                  aria-current={selectedId === item.id}
                  onClick={selectChallenge(item.id)}
                  key={item.id}
                >
                  <span className={styles.historyTitle}>
                    {item.challenge.title}
                  </span>

                  <span className={styles.historyMeta}>
                    {item.challenge.category} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>

                  <div className={styles.historyFooter}>
                    <Status status={item.status} />

                    <button
                      className={`${styles.smallButton} ${item.status === 'deleted' ? styles.pendingButton : styles.deleteButton}`}
                      onClick={deleteOrRestoreChallenge(item)}
                    >
                      {item.status === 'deleted' ? 'Restore' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <section className={styles.content}>
          {!selected ? (
            <div className={styles.emptyState}>
              <h2>No challenge selected</h2>
              <p>Generate a challenge to get started.</p>
            </div>
          ) : (
            <>
              <div className={styles.contentHeader}>
                <div>
                  <p className={styles.eyebrow}>
                    {selected.challenge.category}
                  </p>
                  <h2>{selected.challenge.title}</h2>
                  <p className={styles.subtitle}>
                    {selected.challenge.difficulty} ·{' '}
                    {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>

                <Status status={selected.status} />
              </div>

              <div className={styles.previewLayout}>
                <div className={styles.previewColumn}>
                  <div className={styles.preview}>
                    <Image
                      sizes="(max-width: 768px) 90vw, 360px"
                      alt={selected.challenge.title}
                      src={selected.teaserUrl}
                      loading="eager"
                      unoptimized
                      fill
                    />
                  </div>

                  <a
                    download={`algrith-teaser-${selected.id.slice(0, 8)}.png`}
                    className={styles.secondaryButton}
                    href={selected.teaserUrl}
                  >
                    Download PNG
                  </a>
                </div>

                <div className={styles.details}>
                  {/* Older records have no headline or hint. */}
                  {selected.challenge.headline && (
                    <section className={styles.detailCard}>
                      <h3>Headline and hint on the image</h3>
                      <p>{selected.challenge.headline}</p>
                      <p>{selected.challenge.hint}</p>
                    </section>
                  )}

                  <section className={styles.detailCard}>
                    <h3>Challenge code</h3>
                    <pre>
                      <code>{selected.challenge.code}</code>
                    </pre>
                  </section>

                  <section className={styles.detailCard}>
                    <h3>Question</h3>
                    <p>{selected.challenge.question}</p>
                  </section>

                  <section className={styles.detailCard}>
                    <h3>Expected answer</h3>
                    <pre>{selected.challenge.answer}</pre>
                  </section>

                  <section className={styles.detailCard}>
                    <h3>Explanation</h3>
                    <p>{selected.challenge.explanation}</p>
                  </section>

                  <section className={styles.detailCard}>
                    <h3>TikTok caption</h3>
                    <p>{selected.challenge.caption}</p>
                    <p className={styles.hashtags}>
                      {formatHashtags(selected.challenge.hashtags)}
                    </p>

                    <button
                      className={styles.secondaryButton}
                      onClick={copyCaption}
                    >
                      Copy caption and hashtags
                    </button>
                    <span className={styles.copyMessage} role="status">
                      {copyMessage}
                    </span>
                  </section>
                </div>
              </div>

              <div className={styles.reviewActions}>
                {selected.status === 'approved' && (
                  <button
                    disabled={sending}
                    onClick={() => sendToTikTok(selected.id)}
                    className={styles.approveButton}
                  >
                    {sending ? 'Sending...' : selected.tiktok ? 'Send to TikTok again' : 'Send to TikTok'}
                  </button>
                )}

                <button
                  disabled={pendingStatus !== null || selected.status === 'rejected'}
                  onClick={updateStatus(selected.id, 'rejected')}
                  className={styles.rejectButton}
                >
                  {pendingStatus === 'rejected' ? 'Saving...' : 'Reject'}
                </button>

                <button
                  disabled={pendingStatus !== null || selected.status === 'pending'}
                  onClick={updateStatus(selected.id, 'pending')}
                  className={styles.pendingButton}
                >
                  {pendingStatus === 'pending' ? 'Saving...' : 'Mark pending'}
                </button>

                <button
                  disabled={pendingStatus !== null || selected.status === 'approved'}
                  onClick={updateStatus(selected.id, 'approved')}
                  className={styles.approveButton}
                >
                  {pendingStatus === 'approved' ? 'Saving...' : 'Approve challenge'}
                </button>

                <button
                  disabled={pendingStatus !== null || selected.status === 'deleted'}
                  onClick={updateStatus(selected.id, 'deleted')}
                  className={styles.deleteButton}
                >
                  {pendingStatus === 'deleted' ? 'Saving...' : 'Delete challenge'}
                </button>
              </div>
            </>
          )}
        </section>
      </section>
    </main>
  );
};

export default Dashboard;