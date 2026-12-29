
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

import type {
  ChallengeRecord,
  ChallengeStatus,
} from '@/lib/storage/challenges';

import styles from './dashboard.module.css';

export default function Dashboard() {
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const selected = challenges.find(
    (item) => item.id === selectedId,
  );

  async function loadChallenges() {
    const response = await fetch('/api/challenges');
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Unable to load challenges.');
    }

    setChallenges(result.challenges);

    if (!selectedId && result.challenges.length) {
      setSelectedId(result.challenges[0].id);
    }
  }

  useEffect(() => {
    loadChallenges()
      .catch((error) => setError(error.message))
      .finally(() => setLoading(false));
  }, []);

  async function generateChallenge() {
    setGenerating(true);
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
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Failed to generate challenge.',
      );
    } finally {
      setGenerating(false);
    }
  }

  async function updateStatus(status: ChallengeStatus) {
    if (!selected) return;

    setUpdating(true);
    setError('');

    try {
      const response = await fetch(
        `/api/challenges/${selected.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Status update failed.');
      }

      setChallenges((current) =>
        current.map((item) =>
          item.id === selected.id ? result.record : item,
        ),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Failed to update challenge.',
      );
    } finally {
      setUpdating(false);
    }
  }

  async function copyCaption() {
    if (!selected) return;

    const { caption, hashtags } = selected.challenge;

    await navigator.clipboard.writeText(
      `${caption}\n\n${hashtags.map((tag) =>
        tag.startsWith('#') ? tag : `#${tag}`
      ).join(' ')}`,
    );
  }

  const counts = {
    total: challenges.length,
    pending: challenges.filter((item) => item.status === 'pending').length,
    approved: challenges.filter((item) => item.status === 'approved').length,
    rejected: challenges.filter((item) => item.status === 'rejected').length,
  };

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
          {generating ? 'Generating...' : '+ Generate challenge'}
        </button>
      </header>

      {error && <p className={styles.error}>{error}</p>}

      <section className={styles.stats}>
        <Stat label="Total" value={counts.total} />
        <Stat label="Pending" value={counts.pending} />
        <Stat label="Approved" value={counts.approved} />
        <Stat label="Rejected" value={counts.rejected} />
      </section>

      <section className={styles.workspace}>
        <aside className={styles.sidebar}>
          <h2>Challenge history</h2>

          {loading ? (
            <p>Loading challenges...</p>
          ) : challenges.length === 0 ? (
            <p className={styles.empty}>
              No challenges yet. Generate your first challenge.
            </p>
          ) : (
            <div className={styles.history}>
              {challenges.map((item) => (
                <button
                  key={item.id}
                  className={`${styles.historyItem} ${
                    selectedId === item.id ? styles.active : ''
                  }`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className={styles.historyTitle}>
                    {item.challenge.title}
                  </span>

                  <span className={styles.historyMeta}>
                    {item.challenge.category} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>

                  <Status status={item.status} />
                </button>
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
                <div className={styles.preview}>
                  <Image
                    src={selected.teaserUrl}
                    alt={selected.challenge.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 90vw, 360px"
                  />
                </div>

                <div className={styles.details}>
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
                      {selected.challenge.hashtags.map((tag) =>
                        tag.startsWith('#') ? tag : `#${tag}`
                      ).join(' ')}
                    </p>

                    <button
                      className={styles.secondaryButton}
                      onClick={copyCaption}
                    >
                      Copy caption and hashtags
                    </button>
                  </section>
                </div>
              </div>

              <div className={styles.reviewActions}>
                <button
                  className={styles.rejectButton}
                  disabled={updating}
                  onClick={() => updateStatus('rejected')}
                >
                  Reject
                </button>

                <button
                  className={styles.pendingButton}
                  disabled={updating}
                  onClick={() => updateStatus('pending')}
                >
                  Mark pending
                </button>

                <button
                  className={styles.approveButton}
                  disabled={updating}
                  onClick={() => updateStatus('approved')}
                >
                  {updating ? 'Saving...' : 'Approve challenge'}
                </button>
              </div>
            </>
          )}
        </section>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Status({ status }: { status: ChallengeStatus }) {
  return (
    <span className={`${styles.status} ${styles[status]}`}>
      {status}
    </span>
  );
}
