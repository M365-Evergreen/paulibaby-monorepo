import { Suspense, useCallback, useEffect, useMemo, useState, type FC } from 'react';

import styles from './App.module.css';
import {
  ChatContainer,
  ChatErrorBoundary,
  type AgentFileEntry,
  type ChatSessionViewModel,
} from './components/Chat';
import {
  Sidebar,
  type SidebarConversationItem,
  type SidebarModeId,
  type SidebarQuickItem,
  type TreeNavigationItem,
} from './components/Sidebar';
import defaultTreeNav from './components/Sidebar/treeNav.json';
import { useAgentSession } from './hooks/useAgentSession';
import Documents from './pages/Documents/Documents';

export interface AppProps {
  /** Optional hook factory override for testing without live Cloudflare auth/network. */
  useChatSession?: (sessionId: string) => ChatSessionViewModel;
  /** Optional initial sidebar collapse state. */
  initialSidebarCollapsed?: boolean;
}

const navItems: TreeNavigationItem[] = defaultTreeNav.items;

const INITIAL_CONVERSATIONS: SidebarConversationItem[] = [
  { id: 'default', title: 'Cloudflare Worker routing setup' },
  { id: 'r2-notes', title: 'Summarize quarterly R2 storage notes' },
  { id: 'docs-outline', title: 'Draft documentation outline for monorepo' },
];

function findItemByHref(
  items: TreeNavigationItem[],
  pathname: string
): TreeNavigationItem | undefined {
  for (const item of items) {
    if (item.href === pathname) return item;
    if (item.children?.length) {
      const match = findItemByHref(item.children, pathname);
      if (match) return match;
    }
  }
  return undefined;
}

function findItemById(
  items: TreeNavigationItem[],
  id: string
): TreeNavigationItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const match = findItemById(item.children, id);
      if (match) return match;
    }
  }
  return undefined;
}

function parseSessionFromPath(pathname: string): string | null {
  if (!pathname.startsWith('/c/')) return null;
  try {
    const id = decodeURIComponent(pathname.slice(3)).trim();
    return id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

let sessionCounter = 0;

function createSessionId(): string {
  sessionCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `session-${Date.now()}-${sessionCounter}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `session-${Date.now()}-${sessionCounter}`;
}

interface WorkspaceInspectorProps {
  session: ChatSessionViewModel;
}

const WorkspaceInspector: FC<WorkspaceInspectorProps> = ({ session }) => {
  const [files, setFiles] = useState<AgentFileEntry[]>([]);
  const [filesStatus, setFilesStatus] = useState<string | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  const handleLoadFiles = async () => {
    if (!session.listFiles) return;
    setIsLoadingFiles(true);
    setFilesStatus(null);
    try {
      const result = await session.listFiles();
      setFiles(result);
      if (result.length === 0) {
        setFilesStatus('No files found in R2 workspace.');
      }
    } catch {
      setFilesStatus(
        'Unable to load R2 files locally (remote storage requires authentication).'
      );
    } finally {
      setIsLoadingFiles(false);
    }
  };

  return (
    <section className={styles.workspacePane} aria-label="Workspace inspector">
      <div className={styles.workspaceHeader}>
        <h2 className={styles.sectionTitle}>R2 Workspace Files</h2>
        <button
          type="button"
          className={styles.actionButton}
          disabled={isLoadingFiles || !session.listFiles}
          onClick={() => void handleLoadFiles()}
        >
          {isLoadingFiles ? 'Loading…' : 'Refresh files'}
        </button>
      </div>

      {filesStatus && (
        <p className={styles.mutedText} role="status">
          {filesStatus}
        </p>
      )}

      {files.length > 0 && (
        <ul className={styles.workspaceList}>
          {files.map((file) => (
            <li key={file.key} className={styles.workspaceItem}>
              <span>{file.key}</span>
              <span className={styles.mutedText}>{file.size} bytes</span>
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.sectionTitle}>Pending Write Approvals</h2>
      {session.pendingWrites.length === 0 ? (
        <p className={styles.mutedText}>No pending write requests in this session.</p>
      ) : (
        <ul className={styles.workspaceList}>
          {session.pendingWrites.map((item) => (
            <li key={item.id} className={styles.workspaceItem}>
              <span>{item.path}</span>
              {session.approveWriteFile && (
                <button
                  type="button"
                  className={styles.actionButton}
                  onClick={() => void session.approveWriteFile?.(item.id)}
                >
                  Approve write
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

interface SessionPaneProps {
  sessionId: string;
  activeMode: SidebarModeId;
  activeItemLabel: string;
  conversationTitle?: string;
}

const DefaultSessionPane: FC<SessionPaneProps> = ({
  sessionId,
  activeMode,
  activeItemLabel,
  conversationTitle,
}) => {
  const session = useAgentSession({ sessionId });
  if (activeMode === 'workspace') {
    return <WorkspaceInspector session={session} />;
  }
  return (
    <ChatContainer
      session={session}
      title={conversationTitle ?? activeItemLabel}
      subtitle={`Agent: cf-ai-paulibaby · Session ${sessionId}`}
    />
  );
};

interface InjectedSessionPaneProps extends SessionPaneProps {
  useChatSession: (sessionId: string) => ChatSessionViewModel;
}

const InjectedSessionPane: FC<InjectedSessionPaneProps> = ({
  sessionId,
  activeMode,
  activeItemLabel,
  conversationTitle,
  useChatSession,
}) => {
  const session = useChatSession(sessionId);
  if (activeMode === 'workspace') {
    return <WorkspaceInspector session={session} />;
  }
  return (
    <ChatContainer
      session={session}
      title={conversationTitle ?? activeItemLabel}
      subtitle={`Agent: cf-ai-paulibaby · Session ${sessionId}`}
    />
  );
};

export default function App({
  useChatSession,
  initialSidebarCollapsed = false,
}: AppProps = {}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialSidebarCollapsed);
  const [activeMode, setActiveMode] = useState<SidebarModeId>('chat');
  const [conversations, setConversations] = useState<SidebarConversationItem[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    return parseSessionFromPath(window.location.pathname) ?? INITIAL_CONVERSATIONS[0].id;
  });
  const [activeItemId, setActiveItemId] = useState<string>(() => {
    if (parseSessionFromPath(window.location.pathname)) {
      return 'chat';
    }
    const matched = findItemByHref(navItems, window.location.pathname);
    return matched?.id ?? navItems[0]?.id ?? 'chat';
  });
  const [utilityNotice, setUtilityNotice] = useState<string | null>(null);

  const pushPath = useCallback((href: string) => {
    if (href && href !== window.location.pathname) {
      window.history.pushState(null, '', href);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const pathSession = parseSessionFromPath(window.location.pathname);
      if (pathSession) {
        setActiveSessionId(pathSession);
        setActiveItemId('chat');
        setActiveMode('chat');
        return;
      }
      const matched = findItemByHref(navItems, window.location.pathname);
      if (matched) {
        setActiveItemId(matched.id);
      } else {
        setActiveItemId(navItems[0]?.id ?? 'chat');
      }
      setActiveMode('chat');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (item: TreeNavigationItem) => {
    setActiveItemId(item.id);
    setActiveMode('chat');
    if (item.href) {
      pushPath(item.href);
    }
    return true;
  };

  const handleNewChat = () => {
    const nextId = createSessionId();
    const nextTitle = `New thread (${conversations.length + 1})`;
    setConversations((prev) => [{ id: nextId, title: nextTitle }, ...prev]);
    setActiveSessionId(nextId);
    setActiveMode('chat');
    setActiveItemId('chat');
    pushPath(`/c/${encodeURIComponent(nextId)}`);
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveSessionId(conversationId);
    setActiveMode('chat');
    setActiveItemId('chat');
    pushPath(`/c/${encodeURIComponent(conversationId)}`);
  };

  const handleSelectQuickItem = (item: SidebarQuickItem) => {
    const matched = item.href ? findItemByHref(navItems, item.href) : undefined;
    if (matched) {
      setActiveItemId(matched.id);
      if (matched.href) pushPath(matched.href);
    } else {
      setActiveItemId('chat');
      pushPath('/');
    }
    setActiveMode('chat');
  };

  const activeItem = findItemById(navItems, activeItemId);
  const activeConversation = useMemo(
    () => conversations.find((conv) => conv.id === activeSessionId),
    [conversations, activeSessionId]
  );

  const isChatRoute =
    activeItemId === 'chat' ||
    activeItemId === 'search' ||
    activeItemId === 'agents';

  const handleModeChange = (mode: SidebarModeId) => {
    setActiveMode(mode);
    if (mode === 'workspace' && !isChatRoute) {
      setActiveItemId('chat');
      pushPath('/');
    }
  };

  const pageHeading =
    activeMode === 'workspace' && isChatRoute
      ? 'Workspace'
      : activeItem?.label ?? 'Agent';

  const renderMainContent = () => {
    if (activeItemId === 'documents') {
      return (
        <Documents
          onOpenStorageInWorkspace={() => {
            handleModeChange('workspace');
          }}
        />
      );
    }

    if (!isChatRoute) {
      return (
        <section className={styles.routeSection} aria-label={`${pageHeading} view`}>
          <h2 className={styles.sectionTitle}>{pageHeading} overview</h2>
          <p className={styles.mutedText}>
            Select Chat or Workspace mode in the sidebar to interact with the{' '}
            <code>cf-ai-paulibaby</code> agent or inspect R2 workspace storage.
          </p>
        </section>
      );
    }

    return (
      <ChatErrorBoundary key={activeSessionId}>
        <Suspense
          fallback={
            <div className={styles.loadingPane} role="status">
              Loading agent session…
            </div>
          }
        >
          {useChatSession ? (
            <InjectedSessionPane
              sessionId={activeSessionId}
              activeMode={activeMode}
              activeItemLabel={activeItem?.label ?? 'Agent'}
              conversationTitle={activeConversation?.title}
              useChatSession={useChatSession}
            />
          ) : (
            <DefaultSessionPane
              sessionId={activeSessionId}
              activeMode={activeMode}
              activeItemLabel={activeItem?.label ?? 'Agent'}
              conversationTitle={activeConversation?.title}
            />
          )}
        </Suspense>
      </ChatErrorBoundary>
    );
  };

  return (
    <div className={styles.shell}>
      <Sidebar
        title="Paulibaby"
        collapsed={sidebarCollapsed}
        onToggleCollapse={setSidebarCollapsed}
        activeMode={activeMode}
        onModeChange={handleModeChange}
        items={navItems}
        activeItemId={activeItemId}
        onNavigate={handleNavigate}
        onNewChat={handleNewChat}
        recentConversations={conversations}
        activeConversationId={activeSessionId}
        onSelectConversation={handleSelectConversation}
        onSelectPinned={handleSelectQuickItem}
        onSelectProject={handleSelectQuickItem}
        onOpenAppSwitcher={() =>
          setUtilityNotice('App switcher: Paulibaby Agent Workspace')
        }
        onOpenSettings={() =>
          setUtilityNotice(
            'Settings: Remote Cloudflare storage is managed by worker authentication.'
          )
        }
      />

      <main className={styles.main}>
        <div className={styles.mainHeader}>
          <h1 className={styles.pageTitle}>{pageHeading}</h1>
          <span className={styles.modeTag}>
            {activeMode === 'workspace' ? 'Workspace mode' : 'Chat mode'}
          </span>
        </div>

        {utilityNotice && (
          <div className={styles.panelBanner} role="status">
            <span>{utilityNotice}</span>
            <button
              type="button"
              className={styles.panelDismiss}
              onClick={() => setUtilityNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {renderMainContent()}
      </main>
    </div>
  );
}
