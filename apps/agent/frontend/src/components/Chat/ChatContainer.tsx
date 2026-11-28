import type { FC } from 'react';
import { Trash2 } from 'lucide-react';

import styles from './Chat.module.css';
import { ChatComposer } from './ChatComposer';
import { ChatEmptyState } from './ChatEmptyState';
import { MessageList } from './MessageList';
import type { ChatConnectionState, ChatContainerProps, ChatStorageStatus } from './types';

function getStatusLabel(
  connectionState: ChatConnectionState,
  storageStatus: ChatStorageStatus
): string {
  if (storageStatus === 'auth-required') return 'Auth-protected storage';
  if (storageStatus === 'unavailable') return 'Storage unavailable';
  if (storageStatus === 'local-fallback') return 'Local fallback';
  if (connectionState === 'connected') return 'Connected';
  if (connectionState === 'connecting') return 'Connecting…';
  if (connectionState === 'error') return 'Connection error';
  return 'Disconnected';
}

export const ChatContainer: FC<ChatContainerProps> = ({
  session,
  title = 'Agent Chat',
  subtitle,
  suggestions,
  placeholder,
  headerActions,
  className,
}) => {
  const activeError = session.error ?? session.connectionError;
  const containerClassName = [styles.container, className].filter(Boolean).join(' ');
  const statusLabel = getStatusLabel(session.connectionState, session.storageStatus);

  return (
    <section
      className={containerClassName}
      aria-label={title ? `${title} conversation` : 'Agent chat'}
    >
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h2 className={styles.headerTitle}>{title}</h2>
          {subtitle && <p className={styles.headerSubtitle}>{subtitle}</p>}
        </div>

        <div className={styles.headerMeta}>
          <span className={styles.statusPill} role="status">
            {statusLabel}
          </span>
          {headerActions}
          {session.messages.length > 0 && (
            <button
              type="button"
              className={styles.clearButton}
              aria-label="Clear chat history"
              onClick={session.clearHistory}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </header>

      {session.storageNotice && (
        <div className={styles.noticeBanner} role="status">
          <span>{session.storageNotice}</span>
        </div>
      )}

      {activeError && (
        <div className={styles.errorBanner} role="alert">
          <span>{activeError.message}</span>
          <div className={styles.bannerActions}>
            {session.regenerate && (
              <button
                type="button"
                className={styles.bannerButton}
                onClick={() => void session.regenerate?.()}
              >
                Retry
              </button>
            )}
            {session.clearError && (
              <button
                type="button"
                className={styles.bannerButton}
                onClick={session.clearError}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      <MessageList
        messages={session.messages}
        status={session.status}
        isStreaming={session.isStreaming}
        isRecovering={session.isRecovering}
        emptyState={
          <ChatEmptyState
            suggestions={suggestions}
            onSelectSuggestion={(prompt) => {
              void session.sendMessage(prompt);
            }}
          />
        }
      />

      <ChatComposer
        status={session.status}
        isStreaming={session.isStreaming}
        placeholder={placeholder}
        onSend={session.sendMessage}
        onStop={session.stop}
      />
    </section>
  );
};

export default ChatContainer;
