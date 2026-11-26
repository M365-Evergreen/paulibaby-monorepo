import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  SuggestionKeyDownProps,
  SuggestionProps,
} from '@tiptap/suggestion';
import {
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  SquareCode,
  Table2,
} from 'lucide-react';
import type { SlashCommandItem } from '../editor/slashCommand';
import styles from './SlashCommandMenu.module.css';

export interface SlashCommandMenuHandle {
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
}

export type SlashCommandMenuProps = SuggestionProps<
  SlashCommandItem,
  SlashCommandItem
>;

function getCommandIcon(id: string): ReactNode {
  switch (id) {
    case 'paragraph':
      return <Pilcrow size={16} aria-hidden="true" />;
    case 'heading-1':
      return <Heading1 size={16} aria-hidden="true" />;
    case 'heading-2':
      return <Heading2 size={16} aria-hidden="true" />;
    case 'heading-3':
      return <Heading3 size={16} aria-hidden="true" />;
    case 'bullet-list':
      return <List size={16} aria-hidden="true" />;
    case 'ordered-list':
      return <ListOrdered size={16} aria-hidden="true" />;
    case 'task-list':
      return <ListChecks size={16} aria-hidden="true" />;
    case 'blockquote':
      return <Quote size={16} aria-hidden="true" />;
    case 'code-block':
      return <SquareCode size={16} aria-hidden="true" />;
    case 'table':
      return <Table2 size={16} aria-hidden="true" />;
    case 'horizontal-rule':
      return <Minus size={16} aria-hidden="true" />;
    case 'image':
      return <ImagePlus size={16} aria-hidden="true" />;
    case 'link':
      return <Link2 size={16} aria-hidden="true" />;
    default:
      return <Pilcrow size={16} aria-hidden="true" />;
  }
}

export const SlashCommandMenu = forwardRef<
  SlashCommandMenuHandle,
  SlashCommandMenuProps
>(function SlashCommandMenu({ items, command, query, loading }, ref) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, items.length]);

  const safeIndex =
    items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0;

  useEffect(() => {
    const activeEl = itemRefs.current[safeIndex];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [safeIndex, items.length]);

  const selectItem = (index: number) => {
    const item = items[index];
    if (item) {
      command(item);
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      onKeyDown: ({ event }) => {
        if (event.key === 'ArrowUp') {
          if (items.length === 0) {
            return false;
          }
          event.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
          return true;
        }

        if (event.key === 'ArrowDown') {
          if (items.length === 0) {
            return false;
          }
          event.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % items.length);
          return true;
        }

        if (event.key === 'Enter' || event.key === 'Tab') {
          if (items.length === 0) {
            return false;
          }
          event.preventDefault();
          selectItem(safeIndex);
          return true;
        }

        if (event.key === 'Escape' || event.key === 'Esc') {
          return true;
        }

        return false;
      },
    }),
    [items, safeIndex, command],
  );

  if (loading && items.length === 0) {
    return null;
  }

  return (
    <div
      className={styles.menu}
      role="listbox"
      aria-label="Slash commands"
      data-testid="slash-command-menu"
    >
      {items.length === 0 ? (
        <div className={styles.empty} role="status">
          No matching commands
        </div>
      ) : (
        items.map((item, index) => {
          const isSelected = index === safeIndex;
          return (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="option"
              aria-selected={isSelected}
              data-testid={`slash-command-item-${item.id}`}
              className={
                isSelected ? `${styles.item} ${styles.itemSelected}` : styles.item
              }
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setSelectedIndex(index)}
              onClick={() => selectItem(index)}
            >
              <span className={styles.iconBox} aria-hidden="true">
                {getCommandIcon(item.id)}
              </span>
              <span className={styles.itemContent}>
                <span className={styles.itemTitle}>{item.title}</span>
                <span className={styles.itemDescription}>
                  {item.description}
                </span>
              </span>
              {item.shortcutHint ? (
                <span className={styles.shortcutHint}>{item.shortcutHint}</span>
              ) : null}
            </button>
          );
        })
      )}
    </div>
  );
});
