import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UIMessage } from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import type { ChatSessionViewModel } from '../components/Chat';
import { expectNoA11yViolations } from './helpers/a11y';

function createSessionStore() {
  const transcripts = new Map<string, UIMessage[]>([
    [
      'default',
      [
        {
          id: 'seed-1',
          role: 'assistant',
          parts: [{ type: 'text', text: 'Ready to help with Cloudflare Workers.' }],
        },
      ],
    ],
  ]);

  const sendMessageSpy = vi.fn(async (sessionId: string, text: string) => {
    const existing = transcripts.get(sessionId) ?? [];
    transcripts.set(sessionId, [
      ...existing,
      { id: `u-${Date.now()}`, role: 'user', parts: [{ type: 'text', text }] },
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        parts: [{ type: 'text', text: `Agent reply to: ${text}` }],
      },
    ]);
  });

  return { transcripts, sendMessageSpy };
}

describe('App integration (F1–F7, F10, F11)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('supports sidebar collapse, pushState/popstate routing, + New, recent switching, mode toggle, and chat submission', async () => {
    const user = userEvent.setup();
    const store = createSessionStore();

    const useTestChatSession = (sessionId: string): ChatSessionViewModel => ({
      sessionId,
      messages: store.transcripts.get(sessionId) ?? [],
      status: 'ready',
      isStreaming: false,
      isRecovering: false,
      connectionState: 'connected',
      connectionError: null,
      error: undefined,
      storageStatus: 'auth-required',
      storageNotice: 'Remote history is auth-protected; running in local session mode.',
      pendingWrites: [
        {
          id: 'pw-1',
          path: 'docs/plan.md',
          content: '# Plan',
          createdAt: '2026-11-26T00:00:00Z',
        },
      ],
      sendMessage: async (text) => {
        await store.sendMessageSpy(sessionId, text);
      },
      stop: vi.fn(async () => {}),
      clearHistory: vi.fn(),
      listFiles: vi.fn(async () => {
        throw new Error('401 Unauthorized');
      }),
      approveWriteFile: vi.fn(async () => ({ ok: true, path: 'docs/plan.md' })),
    });

    const { container } = render(<App useChatSession={useTestChatSession} />);

    // Top-level heading and seeded chat message render
    expect(screen.getByRole('heading', { level: 1, name: 'Chat' })).toBeInTheDocument();
    expect(
      screen.getByText('Ready to help with Cloudflare Workers.')
    ).toBeInTheDocument();

    // Full-page axe check in default Chat mode
    await expectNoA11yViolations(container);

    // Submit message via modular ChatComposer
    const input = screen.getByLabelText('Message');
    await user.type(input, 'Check R2 status{Enter}');
    expect(store.sendMessageSpy).toHaveBeenCalledWith('default', 'Check R2 status');

    // Navigate to Documents via pushState
    await user.click(screen.getByRole('link', { name: 'Documents' }));
    expect(window.location.pathname).toBe('/documents');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Documents' })
    ).toBeInTheDocument();

    // Browser popstate back to '/'
    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Chat' })).toBeInTheDocument();

    // + New creates a new thread and updates URL
    await user.click(screen.getByRole('button', { name: 'New chat' }));
    expect(window.location.pathname).toMatch(/^\/c\/session-/);
    expect(screen.getByText('Start a conversation')).toBeInTheDocument();

    // Switch back to a Recent conversation
    await user.click(
      screen.getByRole('button', { name: 'Cloudflare Worker routing setup' })
    );
    expect(window.location.pathname).toBe('/c/default');
    expect(
      screen.getByText('Ready to help with Cloudflare Workers.')
    ).toBeInTheDocument();

    // Switch to Workspace mode and inspect graceful auth-protected R2 fallback
    await user.click(screen.getByRole('radio', { name: 'Workspace' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Workspace' })
    ).toBeInTheDocument();
    expect(screen.getByText('docs/plan.md')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Refresh files' }));
    expect(
      screen.getByText(
        'Unable to load R2 files locally (remote storage requires authentication).'
      )
    ).toBeInTheDocument();

    // Collapse sidebar & check full-page accessibility in collapsed Workspace mode
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByLabelText('Workspace sidebar')).toHaveAttribute(
      'data-collapsed',
      'true'
    );
    await expectNoA11yViolations(container);
  });

  it('handles malformed /c/ percent-encoding on initial render and popstate without throwing URIError', () => {
    window.history.replaceState(null, '', '/c/%E0%A4%A');
    const useTestChatSession = (sessionId: string): ChatSessionViewModel => ({
      sessionId,
      messages: [],
      status: 'ready',
      isStreaming: false,
      isRecovering: false,
      connectionState: 'connected',
      connectionError: null,
      error: undefined,
      storageStatus: 'remote',
      storageNotice: null,
      pendingWrites: [],
      sendMessage: vi.fn(async () => {}),
      stop: vi.fn(async () => {}),
      clearHistory: vi.fn(),
    });

    expect(() => render(<App useChatSession={useTestChatSession} />)).not.toThrow();
    expect(screen.getByRole('heading', { level: 1, name: 'Chat' })).toBeInTheDocument();

    act(() => {
      window.history.replaceState(null, '', '/c/%E0%A4%A');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Chat' })).toBeInTheDocument();
  });

  it('exits Workspace mode cleanly when navigating to Documents via nav click or popstate', async () => {
    const user = userEvent.setup();
    const useTestChatSession = (sessionId: string): ChatSessionViewModel => ({
      sessionId,
      messages: [],
      status: 'ready',
      isStreaming: false,
      isRecovering: false,
      connectionState: 'connected',
      connectionError: null,
      error: undefined,
      storageStatus: 'remote',
      storageNotice: null,
      pendingWrites: [],
      sendMessage: vi.fn(async () => {}),
      stop: vi.fn(async () => {}),
      clearHistory: vi.fn(),
    });

    render(<App useChatSession={useTestChatSession} />);

    // Enter Workspace mode, then click Documents in primary nav
    await user.click(screen.getByRole('radio', { name: 'Workspace' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Workspace' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Documents' }));
    expect(window.location.pathname).toBe('/documents');
    expect(screen.getByRole('heading', { level: 1, name: 'Documents' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Chat' })).toHaveAttribute('aria-checked', 'true');

    // Enter Workspace mode again via Open Workspace Inspector, then trigger popstate to /documents
    await user.click(screen.getByRole('button', { name: 'Open Workspace Inspector' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Workspace' })).toBeInTheDocument();

    act(() => {
      window.history.replaceState(null, '', '/documents');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Documents' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Chat' })).toHaveAttribute('aria-checked', 'true');
  });

  it('generates unique session IDs and URLs on rapid sub-millisecond + New clicks', async () => {
    const user = userEvent.setup();
    const dateNowSpy = vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    const useTestChatSession = (sessionId: string): ChatSessionViewModel => ({
      sessionId,
      messages: [],
      status: 'ready',
      isStreaming: false,
      isRecovering: false,
      connectionState: 'connected',
      connectionError: null,
      error: undefined,
      storageStatus: 'remote',
      storageNotice: null,
      pendingWrites: [],
      sendMessage: vi.fn(async () => {}),
      stop: vi.fn(async () => {}),
      clearHistory: vi.fn(),
    });

    try {
      render(<App useChatSession={useTestChatSession} />);

      const newChatButton = screen.getByRole('button', { name: 'New chat' });
      await user.click(newChatButton);
      const firstPath = window.location.pathname;

      await user.click(newChatButton);
      const secondPath = window.location.pathname;

      expect(firstPath).toMatch(/^\/c\/session-/);
      expect(secondPath).toMatch(/^\/c\/session-/);
      expect(secondPath).not.toBe(firstPath);
    } finally {
      dateNowSpy.mockRestore();
    }
  });
});
