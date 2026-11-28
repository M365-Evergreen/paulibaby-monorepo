import { useCallback, useEffect, useState } from 'react';
import { useAgent } from 'agents/react';
import { useAgentChat, type UseAgentChatOptions } from '@cloudflare/ai-chat/react';
import type { UIMessage } from 'ai';

import type { AgentState } from '../../../backend/src/agent';
import type {
  AgentFileEntry,
  ChatConnectionState,
  ChatSessionViewModel,
  ChatStorageStatus,
} from '../components/Chat/types';

export interface UseAgentSessionOptions {
  sessionId: string;
  agentName?: string;
  enabled?: boolean;
  initialMessages?: UIMessage[];
  getInitialMessages?: UseAgentChatOptions<AgentState, UIMessage>['getInitialMessages'];
  useAgentHook?: typeof useAgent;
  useAgentChatHook?: typeof useAgentChat;
}

interface FetchMetadata {
  sessionId: string;
  status: ChatStorageStatus;
  notice: string | null;
}

const DEFAULT_AGENT_NAME = 'cf-ai-paulibaby';
const fetchMetadataCache = new Map<string, FetchMetadata>();

function buildGetMessagesUrl(baseUrl: string): string {
  const parsed = new URL(baseUrl);
  if (!parsed.pathname.endsWith('/get-messages')) {
    parsed.pathname = `${parsed.pathname.replace(/\/$/, '')}/get-messages`;
  }
  return parsed.toString();
}

export function useAgentSession(options: UseAgentSessionOptions): ChatSessionViewModel {
  const {
    sessionId,
    agentName = DEFAULT_AGENT_NAME,
    enabled = true,
    initialMessages,
    getInitialMessages: customGetInitialMessages,
    useAgentHook = useAgent,
    useAgentChatHook = useAgentChat,
  } = options;

  const metaKey = `${agentName}|${sessionId}`;

  const [connectionState, setConnectionState] = useState<ChatConnectionState>(
    enabled ? 'connecting' : 'disconnected'
  );
  const [storageState, setStorageState] = useState<FetchMetadata>(() => {
    return (
      fetchMetadataCache.get(metaKey) ?? {
        sessionId,
        status: 'idle',
        notice: null,
      }
    );
  });

  const agent = useAgentHook<AgentState>({
    agent: agentName,
    name: sessionId,
    enabled,
    onOpen: () => setConnectionState('connected'),
    onClose: () => setConnectionState('disconnected'),
    onConnectionError: () => setConnectionState('error'),
  });

  const safeGetInitialMessages = useCallback<
    NonNullable<
      Exclude<UseAgentChatOptions<AgentState, UIMessage>['getInitialMessages'], null | undefined>
    >
  >(
    async ({ url }) => {
      if (!url) {
        fetchMetadataCache.set(metaKey, {
          sessionId,
          status: 'local-fallback',
          notice: 'Backend URL unavailable; running in local fallback mode.',
        });
        return [];
      }

      try {
        const response = await fetch(buildGetMessagesUrl(url), {
          credentials: 'include',
        });

        if (response.status === 401 || response.status === 403) {
          fetchMetadataCache.set(metaKey, {
            sessionId,
            status: 'auth-required',
            notice: 'Remote history is auth-protected; running in local session mode.',
          });
          return [];
        }

        if (!response.ok) {
          fetchMetadataCache.set(metaKey, {
            sessionId,
            status: 'unavailable',
            notice: 'Remote storage unavailable; messages apply to this browser session.',
          });
          return [];
        }

        const text = await response.text();
        fetchMetadataCache.set(metaKey, {
          sessionId,
          status: 'remote',
          notice: null,
        });

        if (!text.trim()) {
          return [];
        }

        const parsed = JSON.parse(text);
        return Array.isArray(parsed) ? (parsed as UIMessage[]) : [];
      } catch {
        fetchMetadataCache.set(metaKey, {
          sessionId,
          status: 'local-fallback',
          notice: 'Backend unreachable; running in local fallback mode.',
        });
        return [];
      }
    },
    [metaKey, sessionId]
  );

  const resolvedGetInitialMessages =
    customGetInitialMessages === undefined
      ? safeGetInitialMessages
      : customGetInitialMessages;

  const chat = useAgentChatHook<AgentState, UIMessage>({
    agent,
    messages: initialMessages,
    getInitialMessages: resolvedGetInitialMessages,
    credentials: 'include',
  });

  useEffect(() => {
    const latest = fetchMetadataCache.get(metaKey);
    if (
      latest &&
      latest.sessionId === sessionId &&
      (latest.sessionId !== storageState.sessionId ||
        latest.status !== storageState.status ||
        latest.notice !== storageState.notice)
    ) {
      setStorageState(latest);
    }
  }, [
    metaKey,
    sessionId,
    chat.messages.length,
    storageState.sessionId,
    storageState.status,
    storageState.notice,
  ]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) {
        return;
      }
      await chat.sendMessage({ text: trimmed });
    },
    [chat]
  );

  const regenerate = useCallback(async () => {
    await chat.regenerate();
  }, [chat]);

  const listFiles = useCallback(
    async (prefix?: string): Promise<AgentFileEntry[]> => {
      return await agent.call<AgentFileEntry[]>('listFiles', prefix ? [prefix] : []);
    },
    [agent]
  );

  const searchWorkspace = useCallback(
    async (query: string): Promise<unknown> => {
      return await agent.call('search', [query]);
    },
    [agent]
  );

  const approveWriteFile = useCallback(
    async (id: string): Promise<{ ok: boolean; path: string }> => {
      return await agent.call<{ ok: boolean; path: string }>('approveWriteFile', [id]);
    },
    [agent]
  );

  const effectiveConnectionError = chat.connectionError ?? agent.connectionError ?? null;
  const effectiveConnectionState: ChatConnectionState = effectiveConnectionError
    ? 'error'
    : connectionState;

  return {
    sessionId,
    messages: chat.messages,
    status: chat.status,
    isStreaming: chat.isStreaming,
    isRecovering: chat.isRecovering,
    connectionState: effectiveConnectionState,
    connectionError: effectiveConnectionError,
    error: chat.error,
    storageStatus: storageState.sessionId === sessionId ? storageState.status : 'idle',
    storageNotice: storageState.sessionId === sessionId ? storageState.notice : null,
    pendingWrites: agent.state?.pendingWrites ?? [],
    sendMessage,
    stop: chat.stop,
    clearHistory: chat.clearHistory,
    regenerate,
    clearError: chat.clearError,
    listFiles,
    searchWorkspace,
    approveWriteFile,
  };
}

export default useAgentSession;
