import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Sidebar, type TreeNavigationItem } from '../components/Sidebar';
import { expectNoA11yViolations } from './helpers/a11y';

const FORBIDDEN_COPY = ['Copilot', 'M365', 'Evergreen', 'Viva', 'SharePoint', 'SPFx'];

describe('Sidebar (F1–F6)', () => {
  it('renders light sidebar sections without third-party product copy', () => {
    const { container } = render(<Sidebar activeItemId="chat" />);

    expect(screen.getByText('Paulibaby')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Workspace mode' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New chat' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
    expect(screen.getByText('Pinned')).toBeInTheDocument();
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Recent')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeInTheDocument();

    const text = container.textContent ?? '';
    for (const term of FORBIDDEN_COPY) {
      expect(text).not.toContain(term);
    }
  });

  it('toggles collapse/expand in uncontrolled mode and preserves accessible icon-rail labels', async () => {
    const user = userEvent.setup();
    render(<Sidebar activeItemId="chat" />);

    const aside = screen.getByLabelText('Workspace sidebar');
    expect(aside).toHaveAttribute('data-collapsed', 'false');

    const collapseButton = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseButton).toHaveAttribute('aria-expanded', 'true');

    await user.click(collapseButton);

    expect(aside).toHaveAttribute('data-collapsed', 'true');
    const expandButton = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(expandButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('radiogroup', { name: 'Workspace mode' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New chat' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Chat' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeInTheDocument();
  });

  it('supports controlled collapse state and mode switching via click and arrow keys', async () => {
    const user = userEvent.setup();
    const onToggleCollapse = vi.fn();
    const onModeChange = vi.fn();

    render(
      <Sidebar
        collapsed={false}
        onToggleCollapse={onToggleCollapse}
        activeMode="chat"
        onModeChange={onModeChange}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(onToggleCollapse).toHaveBeenCalledWith(true);

    const chatRadio = screen.getByRole('radio', { name: 'Chat' });
    const workspaceRadio = screen.getByRole('radio', { name: 'Workspace' });
    expect(chatRadio).toHaveAttribute('aria-checked', 'true');
    expect(workspaceRadio).toHaveAttribute('aria-checked', 'false');

    chatRadio.focus();
    await user.keyboard('{ArrowRight}');
    expect(onModeChange).toHaveBeenCalledWith('workspace');

    await user.click(workspaceRadio);
    expect(onModeChange).toHaveBeenCalledWith('workspace');
  });

  it('triggers navigation, + New, quick sections, recent conversations, and settings callbacks', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn(() => true);
    const onNewChat = vi.fn();
    const onSelectPinned = vi.fn();
    const onSelectProject = vi.fn();
    const onSelectConversation = vi.fn();
    const onOpenSettings = vi.fn();
    const onOpenAppSwitcher = vi.fn();

    render(
      <Sidebar
        activeItemId="chat"
        activeConversationId="recent-routing"
        onNavigate={onNavigate}
        onNewChat={onNewChat}
        onSelectPinned={onSelectPinned}
        onSelectProject={onSelectProject}
        onSelectConversation={onSelectConversation}
        onOpenSettings={onOpenSettings}
        onOpenAppSwitcher={onOpenAppSwitcher}
      />
    );

    await user.click(screen.getByRole('button', { name: 'New chat' }));
    expect(onNewChat).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('link', { name: 'Documents' }));
    expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'documents', href: '/documents' })
    );

    const pinnedRegion = screen.getByRole('region', { name: 'Pinned' });
    await user.click(within(pinnedRegion).getByRole('button', { name: 'Research assistant' }));
    expect(onSelectPinned).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'pinned-research' })
    );

    const projectsRegion = screen.getByRole('region', { name: 'Projects' });
    await user.click(within(projectsRegion).getByRole('button', { name: 'Agent workspace' }));
    expect(onSelectProject).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'project-workspace' })
    );

    const recentButton = screen.getByRole('button', {
      name: 'Cloudflare Worker routing setup',
    });
    expect(recentButton).toHaveAttribute('aria-current', 'true');
    await user.click(
      screen.getByRole('button', { name: 'Summarize quarterly R2 storage notes' })
    );
    expect(onSelectConversation).toHaveBeenCalledWith('recent-r2');

    await user.click(screen.getByRole('button', { name: 'App switcher' }));
    expect(onOpenAppSwitcher).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('supports expandable nested TreeNavigationItem children', async () => {
    const user = userEvent.setup();
    const nestedItems: TreeNavigationItem[] = [
      {
        id: 'workspaces',
        label: 'Workspaces',
        href: '/workspaces',
        icon: 'folder-kanban',
        children: [
          { id: 'ws-alpha', label: 'Alpha Repo', href: '/workspaces/alpha', icon: 'folder' },
        ],
      },
    ];

    render(<Sidebar items={nestedItems} activeItemId="workspaces" />);
    expect(screen.queryByRole('link', { name: 'Alpha Repo' })).not.toBeInTheDocument();

    const expandBranch = screen.getByRole('button', { name: 'Expand Workspaces' });
    await user.click(expandBranch);
    expect(screen.getByRole('link', { name: 'Alpha Repo' })).toBeInTheDocument();
  });

  it('passes axe-core accessibility checks in both expanded and collapsed states', async () => {
    const { container, rerender } = render(
      <Sidebar activeItemId="chat" collapsed={false} />
    );
    await expectNoA11yViolations(container);

    rerender(<Sidebar activeItemId="chat" collapsed={true} />);
    await expectNoA11yViolations(container);
  });

  it('keeps the first mode radio tabbable when activeMode does not match any mode option', () => {
    render(
      <Sidebar
        modes={[
          { id: 'chat', label: 'Chat' },
          { id: 'workspace', label: 'Workspace' },
        ]}
        activeMode="unknown-mode"
      />
    );

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAttribute('tabindex', '0');
    expect(radios[0]).toHaveAttribute('aria-checked', 'false');
    expect(radios[1]).toHaveAttribute('tabindex', '-1');
    expect(radios[1]).toHaveAttribute('aria-checked', 'false');
  });
});
