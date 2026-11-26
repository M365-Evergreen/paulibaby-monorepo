import type { FC } from 'react';

import styles from './Chat.module.css';
import type { ChatEmptyStateProps, ChatPromptSuggestion } from './types';

export const DEFAULT_CHAT_SUGGESTIONS: ChatPromptSuggestion[] = [
  {
    id: 'summarize-workspace',
    title: 'Summarize workspace state',
    description: 'Review active files and pending approvals in R2 storage.',
    prompt: 'Summarize the files and pending actions in this workspace.',
  },
  {
    id: 'draft-worker-plan',
    title: 'Plan a Cloudflare Worker route',
    description: 'Outline routing and Durable Object bindings for a new endpoint.',
    prompt: 'Draft a routing plan for adding a new Cloudflare Worker endpoint.',
  },
  {
    id: 'search-notes',
    title: 'Search project notes',
    description: 'Find key technical decisions across stored workspace documents.',
    prompt: 'Search my workspace notes for recent architecture decisions.',
  },
];

export const ChatEmptyState: FC<ChatEmptyStateProps> = ({
  title = 'Start a conversation',
  description = 'Ask the Paulibaby agent to search workspace notes, inspect R2 files, or help draft changes.',
  suggestions = DEFAULT_CHAT_SUGGESTIONS,
  onSelectSuggestion,
  className,
}) => {
  const rootClassName = [styles.emptyState, className].filter(Boolean).join(' ');

  return (
    <div className={rootClassName}>
      <h3 className={styles.emptyTitle}>{title}</h3>
      <p className={styles.emptyDescription}>{description}</p>
      {suggestions.length > 0 && (
        <div className={styles.suggestionGrid}>
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.suggestionCard}
              onClick={() => onSelectSuggestion?.(item.prompt)}
            >
              <span className={styles.suggestionTitle}>{item.title}</span>
              {item.description && (
                <span className={styles.suggestionDescription}>{item.description}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatEmptyState;
