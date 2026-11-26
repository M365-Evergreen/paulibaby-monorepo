import type { ReactNode } from 'react';
import type { ChatStatus, UIMessage } from 'ai';
import type { PendingWrite } from '../../../../backend/src/agent';

export type ChatConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export type ChatStorageStatus =
  | 'idle'
  | 'remote'
  | 'auth-required'
  | 'unavailable'
  | 'local-fallback';

export interface ChatPromptSuggestion {
  id: string;
  title: string;
  description?: string;
  prompt: string;
}

export interface AgentFileEntry {
  key: string;
  size: number;
  uploaded: string;
}

export interface ChatSessionViewModel {
  sessionId: string;
  messages: UIMessage[];
  status: ChatStatus;
  isStreaming: boolean;
  isRecovering: boolean;
  connectionState: ChatConnectionState;
  connectionError: Error | null;
  error: Error | undefined;
  storageStatus: ChatStorageStatus;
  storageNotice: string | null;
  pendingWrites: PendingWrite[];
  sendMessage: (text: string) => Promise<void>;
  stop: () => Promise<void>;
  clearHistory: () => void;
  regenerate?: () => Promise<void>;
  clearError?: () => void;
  listFiles?: (prefix?: string) => Promise<AgentFileEntry[]>;
  searchWorkspace?: (query: string) => Promise<unknown>;
  approveWriteFile?: (id: string) => Promise<{ ok: boolean; path: string }>;
}

export interface ChatEmptyStateProps {
  title?: string;
  description?: string;
  suggestions?: ChatPromptSuggestion[];
  onSelectSuggestion?: (prompt: string) => void;
  className?: string;
}

export interface MessageBubbleProps {
  message: UIMessage;
  isStreaming?: boolean;
  className?: string;
}

export interface MessageListProps {
  messages: UIMessage[];
  status?: ChatStatus;
  isStreaming?: boolean;
  isRecovering?: boolean;
  emptyState?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export interface ChatComposerProps {
  onSend: (text: string) => void | Promise<void>;
  onStop?: () => void | Promise<void>;
  status: ChatStatus;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export interface ChatContainerProps {
  session: ChatSessionViewModel;
  title?: string;
  subtitle?: string;
  suggestions?: ChatPromptSuggestion[];
  placeholder?: string;
  headerActions?: ReactNode;
  className?: string;
}
