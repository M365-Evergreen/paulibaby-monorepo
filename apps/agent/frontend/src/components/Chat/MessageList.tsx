import { useEffect, useRef, type FC } from 'react';
import { isTextUIPart } from 'ai';

import styles from './Chat.module.css';
import { MessageBubble } from './MessageBubble';
import type { MessageListProps } from './types';

export const MessageList: FC<MessageListProps> = ({
  messages,
  status = 'ready',
  isStreaming = false,
  isRecovering = false,
  emptyState,
  ariaLabel = 'Conversation messages',
  className,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const wasStreamingRef = useRef(false);
  const announcementRef = useRef('');

  const activeStreaming = isStreaming || status === 'streaming';

  let liveAnnouncement = '';
  if (isRecovering) {
    liveAnnouncement = 'Recovering response';
  } else if (activeStreaming || status === 'submitted') {
    liveAnnouncement = 'Generating response';
  } else if (wasStreamingRef.current && status === 'ready') {
    liveAnnouncement = 'Response ready';
  }
  announcementRef.current = liveAnnouncement;

  useEffect(() => {
    wasStreamingRef.current = activeStreaming || status === 'submitted';
  }, [activeStreaming, status]);

  const lastMessage = messages[messages.length - 1];
  const lastMessageTextLength = lastMessage
    ? lastMessage.parts
        .filter(isTextUIPart)
        .reduce((total, part) => total + part.text.length, 0)
    : 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages.length, lastMessageTextLength]);

  const showThinkingIndicator =
    status === 'submitted' &&
    (!lastMessage || lastMessage.role !== 'assistant' || lastMessageTextLength === 0);

  if (messages.length === 0) {
    return (
      <>
        <div role="status" aria-live="polite" aria-atomic="true" className={styles.srOnly}>
          {announcementRef.current}
        </div>
        {emptyState ?? null}
      </>
    );
  }

  const scrollClassName = [styles.messageScroll, className].filter(Boolean).join(' ');

  return (
    <div className={scrollClassName} role="region" aria-label={ariaLabel} tabIndex={0}>
      <div role="status" aria-live="polite" aria-atomic="true" className={styles.srOnly}>
        {announcementRef.current}
      </div>

      <ol className={styles.messageList}>
        {messages.map((message, index) => {
          const isLastAssistant =
            activeStreaming &&
            index === messages.length - 1 &&
            message.role === 'assistant';

          return (
            <MessageBubble
              key={message.id}
              message={message}
              isStreaming={isLastAssistant}
            />
          );
        })}
      </ol>

      {showThinkingIndicator && (
        <div className={styles.thinkingRow} role="status">
          Thinking…
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;
