import { Suspense } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UIMessage } from 'ai';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChatErrorBoundary } from '../components/Chat';
import { useAgentSession } from '../hooks/useAgentSession';

function createMockAgent(sessionId: string) {
  const callMock = vi.fn(async (method: string) => {
    if (method === 'listFiles') {
      return [{ key: 'readme.md', size: 42, uploaded: '2026-11-26T00:00:00Z' }];
    }
    if (method === 'approveWriteFile') {
      return { ok: true, path: 'readme.md' };
    }
    return { result: 'ok' };
  });

  return {
    agent: 'cf-ai-paulibaby',
    name: sessionId,
    path: [{ agent: 'cf-ai-paulibaby', name: sessionId }],
    identified: true,
    ready: Promise.resolve(),
    readyState: 1,
    state: {
      pendingWrites: [
        {
          id: 'pw-1',
          path: 'notes/draft.md',
          content: 'hello',
          createdAt: '2026-11-26T00:00:00Z',
        },
      ],
      approvedMcpServers: [],
    },
    connectionError: null,
    setState: vi.fn(),
    call: callMock,
    stub: {},
    getHttpUrl: () => `http://localhost:8787/agents/cf-ai-paulibaby/${sessionId}`,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    send: vi.fn(),
    close: vi.fn(),
    reconnect: vi.fn(),
  };
}

interface HarnessProps {
  sessionId: string;
  mockAgent: ReturnType<typeof createMockAgent>;
}

function SessionHarness({ sessionId, mockAgent }: HarnessProps) {
  const useAgentHook = vi.fn(() => mockAgent as never);
  const session = useAgentSession({
    sessionId,
    useAgentHook: useAgentHook as never,
  });

  return (
    <div>
      <span data-testid="storage-status">{session.storageStatus}</span>
      <span data-testid="storage-notice">{session.storageNotice ?? 'none'}</span>
      <span data-testid="message-count">{session.messages.length}</span>
      <span data-testid="pending-count">{session.pendingWrites.length}</span>
      <button type="button" onClick={() => void session.listFiles?.('notes/')}>
        List Files
      </button>
      <button type="button" onClick={() => void session.approveWriteFile?.('pw-1')}>
        Approve
      </button>
      <ul>
        {session.messages.map((m: UIMessage) => (
          <li key={m.id}>{m.id}</li>
        ))}
      </ul>
    </div>
  );
}

describe('useAgentSession with real useAgentChat + <Suspense>', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('hydrates remote messages on 200 OK and forwards @callable() RPC calls', async () => {
    const user = userEvent.setup();
    const mockAgent = createMockAgent('s-ok');
    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify([
          { id: 'hydrated-1', role: 'assistant', parts: [{ type: 'text', text: 'Hi' }] },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    await act(async () => {
      render(
        <ChatErrorBoundary>
          <Suspense fallback={<div>Loading…</div>}>
            <SessionHarness sessionId="s-ok" mockAgent={mockAgent} />
          </Suspense>
        </ChatErrorBoundary>
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('storage-status')).toHaveTextContent('remote');
    });
    expect(screen.getByTestId('message-count')).toHaveTextContent('1');
    expect(screen.getByTestId('pending-count')).toHaveTextContent('1');
    expect(screen.getByTestId('storage-notice')).toHaveTextContent('none');

    await user.click(screen.getByRole('button', { name: 'List Files' }));
    expect(mockAgent.call).toHaveBeenCalledWith('listFiles', ['notes/']);

    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(mockAgent.call).toHaveBeenCalledWith('approveWriteFile', ['pw-1']);
  });

  it('handles 401/403 auth-protected storage without throwing through Suspense', async () => {
    const mockAgent = createMockAgent('s-auth');
    globalThis.fetch = vi.fn(async () => {
      return new Response('Unauthorized', { status: 401 });
    }) as typeof fetch;

    await act(async () => {
      render(
        <ChatErrorBoundary>
          <Suspense fallback={<div>Loading…</div>}>
            <SessionHarness sessionId="s-auth" mockAgent={mockAgent} />
          </Suspense>
        </ChatErrorBoundary>
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('storage-status')).toHaveTextContent('auth-required');
    });
    expect(screen.getByTestId('storage-notice')).toHaveTextContent(
      'Remote history is auth-protected; running in local session mode.'
    );
    expect(screen.getByTestId('message-count')).toHaveTextContent('0');
  });

  it('handles network rejection gracefully in local fallback mode', async () => {
    const mockAgent = createMockAgent('s-offline');
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Network unreachable');
    }) as typeof fetch;

    await act(async () => {
      render(
        <ChatErrorBoundary>
          <Suspense fallback={<div>Loading…</div>}>
            <SessionHarness sessionId="s-offline" mockAgent={mockAgent} />
          </Suspense>
        </ChatErrorBoundary>
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('storage-status')).toHaveTextContent('local-fallback');
    });
    expect(screen.getByTestId('storage-notice')).toHaveTextContent(
      'Backend unreachable; running in local fallback mode.'
    );
  });

  it('synchronizes storageState when switching sessionId without remounting even if status and notice match', async () => {
    const mockAgentA = createMockAgent('s-switch-a');
    const mockAgentB = createMockAgent('s-switch-b');
    globalThis.fetch = vi.fn(async () => {
      return new Response('Unauthorized', { status: 401 });
    }) as typeof fetch;

    const { rerender } = await act(async () =>
      render(
        <ChatErrorBoundary>
          <Suspense fallback={<div>Loading…</div>}>
            <SessionHarness sessionId="s-switch-a" mockAgent={mockAgentA} />
          </Suspense>
        </ChatErrorBoundary>
      )
    );

    await waitFor(() => {
      expect(screen.getByTestId('storage-status')).toHaveTextContent('auth-required');
    });

    await act(async () => {
      rerender(
        <ChatErrorBoundary>
          <Suspense fallback={<div>Loading…</div>}>
            <SessionHarness sessionId="s-switch-b" mockAgent={mockAgentB} />
          </Suspense>
        </ChatErrorBoundary>
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('storage-status')).toHaveTextContent('auth-required');
    });
    expect(screen.getByTestId('storage-notice')).toHaveTextContent(
      'Remote history is auth-protected; running in local session mode.'
    );
  });
});
