import type { FC } from 'react';
import {
  getToolName,
  isFileUIPart,
  isReasoningUIPart,
  isTextUIPart,
  isToolUIPart,
} from 'ai';
import { getToolPartState } from '@cloudflare/ai-chat/react';
import { Paperclip } from 'lucide-react';

import styles from './Chat.module.css';
import type { MessageBubbleProps } from './types';

function getRoleLabel(role: MessageBubbleProps['message']['role']): string {
  if (role === 'user') return 'You';
  if (role === 'assistant') return 'Assistant';
  return 'System';
}

export const MessageBubble: FC<MessageBubbleProps> = ({
  message,
  isStreaming = false,
  className,
}) => {
  const roleLabel = getRoleLabel(message.role);
  const rowClassName = [styles.messageRow, className].filter(Boolean).join(' ');

  return (
    <li className={rowClassName} data-role={message.role}>
      <article className={styles.bubble} aria-label={roleLabel}>
        <header className={styles.bubbleHeader}>
          <span>{roleLabel}</span>
          {isStreaming && (
            <span className={styles.streamingTag} aria-label="Streaming response">
              Streaming…
            </span>
          )}
        </header>

        {message.parts.map((part, index) => {
          if (isTextUIPart(part)) {
            return (
              <p key={`text-${index}`} className={styles.textPart}>
                {part.text}
              </p>
            );
          }

          if (isReasoningUIPart(part)) {
            return (
              <details key={`reasoning-${index}`} className={styles.reasoningPart}>
                <summary>Reasoning</summary>
                <p className={styles.textPart}>{part.text}</p>
              </details>
            );
          }

          if (isToolUIPart(part)) {
            const toolName = getToolName(part);
            const toolState = getToolPartState(part);
            const errorText = 'errorText' in part ? part.errorText : undefined;

            return (
              <div key={`tool-${part.toolCallId}-${index}`} className={styles.toolPart}>
                <div className={styles.toolHeader}>
                  <span className={styles.toolName}>{toolName}</span>
                  <span className={styles.toolState}>{toolState}</span>
                </div>
                {typeof errorText === 'string' && errorText.length > 0 && (
                  <p className={styles.toolError}>{errorText}</p>
                )}
              </div>
            );
          }

          if (isFileUIPart(part)) {
            return (
              <span key={`file-${index}`} className={styles.filePart}>
                <Paperclip size={14} aria-hidden="true" />
                <span>{part.filename ?? part.mediaType}</span>
              </span>
            );
          }

          return null;
        })}
      </article>
    </li>
  );
};

export default MessageBubble;
