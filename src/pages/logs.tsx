import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import type { LogEntry } from '../../electron/models/types';

const LEVEL_STYLES: Record<string, string> = {
  error: 'text-red-400 bg-red-900/30 border-red-800',
  warn: 'text-yellow-400 bg-yellow-900/20 border-yellow-800',
  info: 'text-gray-200 bg-transparent border-gray-800',
  debug: 'text-gray-500 bg-transparent border-gray-800/50',
};

const LEVEL_BADGE: Record<string, string> = {
  error: 'bg-red-600 text-white',
  warn: 'bg-yellow-600 text-white',
  info: 'bg-blue-700 text-white',
  debug: 'bg-gray-600 text-gray-300',
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour12: false });
  } catch {
    return iso;
  }
}

export default function LogsPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [running, setRunning] = useState(false);
  const [startError, setStartError] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Redirect to login if electronAPI not available (shouldn't happen in prod)
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.electronAPI) {
      router.replace('/login');
    }
  }, [router]);

  // Load initial logs and polling status
  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.getLogs(500).then((entries) => setLogs(entries));
    window.electronAPI.getPollingStatus().then(({ running }) => setRunning(running));

    const unsubLog = window.electronAPI.onLog((entry) => {
      setLogs((prev) => [...prev.slice(-999), entry]);
    });

    const unsubStatus = window.electronAPI.onPollingStatus(({ running }) => {
      setRunning(running);
    });

    return () => {
      unsubLog();
      unsubStatus();
    };
  }, []);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setAutoScroll(atBottom);
  }, []);

  async function togglePolling() {
    setStartError('');
    if (running) {
      await window.electronAPI.stopPolling();
    } else {
      const result = await window.electronAPI.startPolling();
      if (!result.ok) {
        setStartError(result.message || 'Failed to start polling.');
      }
    }
  }

  async function clearLogs() {
    await window.electronAPI.clearLogs();
    setLogs([]);
  }

  return (
    <>
      <Head>
        <title>Dutchie Monitor – Logs</title>
      </Head>
      <Layout title="Dutchie Monitor">
        <div className="flex flex-col h-full">
          {/* Toolbar */}
          <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-800/50 border-b border-gray-700 shrink-0">
            <button
              onClick={togglePolling}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                running
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-green-600 hover:bg-green-500 text-white'
              }`}
            >
              {running ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Stop
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Start
                </>
              )}
            </button>

            {/* Status indicator */}
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <span className={`w-2 h-2 rounded-full ${running ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
              {running ? 'Polling active' : 'Idle'}
            </div>

            <div className="ml-auto flex items-center gap-2">
              {!autoScroll && (
                <button
                  onClick={() => {
                    setAutoScroll(true);
                    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-2.5 py-1 text-xs text-gray-300 bg-gray-700 hover:bg-gray-600 rounded transition"
                >
                  Jump to bottom
                </button>
              )}
              <button
                onClick={clearLogs}
                className="px-2.5 py-1 text-xs text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded transition"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Error banner */}
          {startError && (
            <div className="px-4 py-2 bg-red-900/50 border-b border-red-800 text-red-300 text-sm">
              {startError}
            </div>
          )}

          {/* Log list */}
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto font-mono text-xs p-2 space-y-0.5"
          >
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-600">
                <svg className="w-10 h-10 mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p>No logs yet. Press Start to begin polling.</p>
              </div>
            ) : (
              logs.map((log, i) => (
                <LogRow key={i} log={log} />
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      </Layout>
    </>
  );
}

function LogRow({ log }: { log: LogEntry }) {
  const [expanded, setExpanded] = useState(false);
  const rowStyle = LEVEL_STYLES[log.level] ?? LEVEL_STYLES.info;
  const badgeStyle = LEVEL_BADGE[log.level] ?? LEVEL_BADGE.info;
  const hasMeta = log.meta && Object.keys(log.meta).length > 0;

  return (
    <div
      className={`flex items-start gap-2 px-2 py-1 rounded border ${rowStyle} ${hasMeta ? 'cursor-pointer' : ''}`}
      onClick={() => hasMeta && setExpanded((v) => !v)}
    >
      <span className="text-gray-600 shrink-0 w-[72px] text-right">{formatTime(log.timestamp)}</span>
      <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${badgeStyle}`}>
        {log.level}
      </span>
      <div className="flex-1 min-w-0">
        <span className="break-all">{log.message}</span>
        {hasMeta && expanded && (
          <pre className="mt-1 text-[10px] text-gray-400 whitespace-pre-wrap break-all">
            {JSON.stringify(log.meta, null, 2)}
          </pre>
        )}
        {hasMeta && !expanded && (
          <span className="ml-2 text-gray-600 italic">+meta</span>
        )}
      </div>
    </div>
  );
}
