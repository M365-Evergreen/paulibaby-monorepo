import {
  useId,
  useState,
  type FC,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { SendHorizontal, Square } from 'lucide-react';

import styles from './Chat.module.css';
import type { ChatComposerProps } from './types';

export const ChatComposer: FC<ChatComposerProps> = ({
  onSend,
  onStop,
  status,
  isStreaming = false,
  disabled = false,
  placeholder = 'Ask Paulibaby anything…',
  className,
}) => {
  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputId = useId();
  const hintId = useId();

  const busy = isStreaming || status === 'streaming' || status === 'submitted';

  const submitMessage = async () => {
    const trimmed = draft.trim();
    if (!trimmed || disabled || busy || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    try {
      await onSend(trimmed);
      setDraft((current) => (current.trim() === trimmed ? '' : current));
    } catch {
      // Preserve draft on failed send so the user does not lose unsent text.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submitMessage();
    }
  };

  const wrapClassName = [styles.composerWrap, className].filter(Boolean).join(' ');

  return (
    <div className={wrapClassName}>
      <form className={styles.composerForm} onSubmit={handleSubmit}>
        <label htmlFor={inputId} className={styles.srOnly}>
          Message
        </label>
        <div className={styles.composerBox}>
          <textarea
            id={inputId}
            className={styles.composerInput}
            value={draft}
            placeholder={placeholder}
            aria-describedby={hintId}
            disabled={disabled}
            rows={2}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          {busy ? (
            <button
              type="button"
              className={styles.stopButton}
              aria-label="Stop generating"
              onClick={() => void onStop?.()}
            >
              <Square size={14} aria-hidden="true" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              className={styles.sendButton}
              aria-label="Send message"
              disabled={disabled || isSubmitting || draft.trim().length === 0}
            >
              <SendHorizontal size={16} aria-hidden="true" />
              <span>Send</span>
            </button>
          )}
        </div>
        <p id={hintId} className={styles.composerHint}>
          Press Enter to send, Shift+Enter for newline
        </p>
      </form>
    </div>
  );
};

export default ChatComposer;
