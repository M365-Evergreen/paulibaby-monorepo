import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UIMessage } from 'ai';
import { describe, expect, it, vi } from 'vitest';

import { ChatContainer, type ChatSessionViewModel } from '../components/Chat';
import { expectNoA11yViolations } from './helpers/a11y';

function createMockSession(
  overrides: Partial<ChatSessionViewModel> = {}
): ChatSessionViewModel {
  return {
    sessionId: 'test-session',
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
    regenerate: vi.fn(async () => {}),
    clearError: vi.fn(),
    ...overrides,
  };
}

describe('Modular Chat UI (F10)', () => {
  it('renders empty state suggestions and sends prompt on click', async () => {
    const user = userEvent.setup();
    const session = createMockSession();

    const { container } = render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={session} title="Workspace Chat" />
      </main>
    );

    expect(screen.getByText('Start a conversation')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Summarize workspace state/i })
    );

    expect(session.sendMessage).toHaveBeenCalledWith(
      'Summarize the files and pending actions in this workspace.'
    );

    await expectNoA11yViolations(container);
  });

  it('submits on Enter, preserves Shift+Enter newlines, and guards blank messages', async () => {
    const user = userEvent.setup();
    const session = createMockSession();

    render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={session} />
      </main>
    );

    const input = screen.getByLabelText('Message');
    const sendBtn = screen.getByRole('button', { name: 'Send message' });
    expect(sendBtn).toBeDisabled();

    await user.type(input, '   ');
    expect(sendBtn).toBeDisabled();

    await user.clear(input);
    await user.type(input, 'Line one{Shift>}{Enter}{/Shift}Line two');
    expect(session.sendMessage).not.toHaveBeenCalled();
    expect(input).toHaveValue('Line one\nLine two');

    await user.keyboard('{Enter}');
    expect(session.sendMessage).toHaveBeenCalledWith('Line one\nLine two');
    expect(input).toHaveValue('');
  });

  it('renders text, reasoning, tool, and file UIMessage parts and clear action', async () => {
    const user = userEvent.setup();
    const messages: UIMessage[] = [
      {
        id: 'm1',
        role: 'user',
        parts: [
          { type: 'text', text: 'Inspect workspace files' },
          {
            type: 'file',
            mediaType: 'text/plain',
            url: 'https://example.com/notes.txt',
            filename: 'notes.txt',
          },
        ],
      },
      {
        id: 'm2',
        role: 'assistant',
        parts: [
          { type: 'reasoning', text: 'Checking R2 object listing.' },
          {
            type: 'tool-listFiles',
            toolCallId: 'tc-1',
            state: 'output-available',
            input: {},
            output: [{ key: 'notes.txt' }],
          },
          { type: 'text', text: 'Found 1 file: notes.txt.' },
        ],
      },
    ];

    const session = createMockSession({ messages });

    const { container } = render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={session} />
      </main>
    );

    expect(screen.getByText('Inspect workspace files')).toBeInTheDocument();
    expect(screen.getByText('notes.txt')).toBeInTheDocument();
    expect(screen.getByText('Reasoning')).toBeInTheDocument();
    expect(screen.getByText('listFiles')).toBeInTheDocument();
    expect(screen.getByText('complete')).toBeInTheDocument();
    expect(screen.getByText('Found 1 file: notes.txt.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear chat history' }));
    expect(session.clearHistory).toHaveBeenCalledTimes(1);

    await expectNoA11yViolations(container);
  });

  it('displays streaming controls, live region status, auth-protected storage notice, and error recovery', async () => {
    const user = userEvent.setup();
    const streamingSession = createMockSession({
      status: 'streaming',
      isStreaming: true,
      storageStatus: 'auth-required',
      storageNotice: 'Remote history is auth-protected; running in local session mode.',
      error: new Error('Temporary stream interruption'),
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          parts: [{ type: 'text', text: 'Partial answer…' }],
        },
      ],
    });

    const { container, rerender } = render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={streamingSession} />
      </main>
    );

    expect(screen.getByText('Auth-protected storage')).toBeInTheDocument();
    expect(
      screen.getByText('Remote history is auth-protected; running in local session mode.')
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Temporary stream interruption');
    expect(screen.getByText('Streaming…')).toBeInTheDocument();
    expect(screen.getByText('Generating response')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Stop generating' }));
    expect(streamingSession.stop).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(streamingSession.regenerate).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(streamingSession.clearError).toHaveBeenCalledTimes(1);

    await expectNoA11yViolations(container);

    const finishedSession = createMockSession({
      status: 'ready',
      isStreaming: false,
      messages: streamingSession.messages,
    });
    rerender(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={finishedSession} />
      </main>
    );
    expect(screen.getByText('Response ready')).toBeInTheDocument();
  });

  it('does not announce Response ready when transitioning from streaming to error', () => {
    const streamingSession = createMockSession({
      status: 'streaming',
      isStreaming: true,
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          parts: [{ type: 'text', text: 'Partial answer…' }],
        },
      ],
    });

    const { rerender } = render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={streamingSession} />
      </main>
    );
    expect(screen.getByText('Generating response')).toBeInTheDocument();

    const erroredSession = createMockSession({
      status: 'error',
      isStreaming: false,
      error: new Error('Stream failed'),
      messages: streamingSession.messages,
    });

    rerender(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={erroredSession} />
      </main>
    );

    expect(screen.queryByText('Response ready')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Stream failed');
  });

  it('preserves composer draft without unhandled rejection when sendMessage rejects', async () => {
    const user = userEvent.setup();
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    const sendMessage = vi
      .fn<ChatSessionViewModel['sendMessage']>()
      .mockRejectedValueOnce(new Error('Send failed'))
      .mockResolvedValueOnce(undefined);

    try {
      const session = createMockSession({ sendMessage });
      render(
        <main>
          <h1>Chat</h1>
          <ChatContainer session={session} />
        </main>
      );

      const input = screen.getByLabelText('Message');
      await user.type(input, 'Important message{Enter}');

      expect(sendMessage).toHaveBeenCalledWith('Important message');
      expect(input).toHaveValue('Important message');
      expect(unhandled).toHaveLength(0);

      // Retry succeeds and clears draft
      await user.click(screen.getByRole('button', { name: 'Send message' }));
      expect(sendMessage).toHaveBeenCalledTimes(2);
      expect(input).toHaveValue('');
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('displays Storage unavailable status pill when storageStatus is unavailable', () => {
    const session = createMockSession({
      connectionState: 'connected',
      storageStatus: 'unavailable',
      storageNotice: 'Remote storage unavailable; messages apply to this browser session.',
    });

    render(
      <main>
        <h1>Chat</h1>
        <ChatContainer session={session} />
      </main>
    );

    expect(screen.getByText('Storage unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Connected')).not.toBeInTheDocument();
    expect(
      screen.getByText('Remote storage unavailable; messages apply to this browser session.')
    ).toBeInTheDocument();
  });
});
