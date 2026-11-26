import { expect, test } from '@playwright/test';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test.describe('Publisher E2E (built dist)', () => {
  test('renders cleanly, authors rich blocks, switches modes, persists on reload, and exports', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/');
    const toolbar = page.getByRole('toolbar', { name: 'Formatting toolbar' });
    await expect(toolbar).toBeVisible();

    // Start from a clean blank document
    await page.getByRole('button', { name: 'New blank document' }).click();
    const titleInput = page.getByLabel('Document title');
    await titleInput.fill('E2E Authored Post');

    const editor = page.locator('.tiptap');
    await editor.click();

    // FloatingMenu appears on empty paragraph
    await expect(
      page.getByRole('button', { name: 'Quick bullet list', exact: true }),
    ).toBeVisible();

    // Heading + typed content
    await toolbar.getByLabel('Block type').selectOption('h1');
    await page.keyboard.type('E2E Launch Guide');
    await page.keyboard.press('Enter');

    // Inline formatting: bold, italic, underline, strike, code
    await toolbar.getByRole('button', { name: 'Bold', exact: true }).click();
    await page.keyboard.type('BoldText');
    await toolbar.getByRole('button', { name: 'Bold', exact: true }).click();
    await page.keyboard.type(' ');

    await toolbar.getByRole('button', { name: 'Italic', exact: true }).click();
    await page.keyboard.type('ItalicText');
    await toolbar.getByRole('button', { name: 'Italic', exact: true }).click();
    await page.keyboard.type(' ');

    await toolbar.getByRole('button', { name: 'Underline', exact: true }).click();
    await page.keyboard.type('Underlined');
    await toolbar.getByRole('button', { name: 'Underline', exact: true }).click();
    await page.keyboard.type(' ');

    await toolbar.getByRole('button', { name: 'Strikethrough', exact: true }).click();
    await page.keyboard.type('Struck');
    await toolbar.getByRole('button', { name: 'Strikethrough', exact: true }).click();
    await page.keyboard.type(' ');

    await toolbar.getByRole('button', { name: 'Inline code', exact: true }).click();
    await page.keyboard.type('inlineVar');
    await toolbar.getByRole('button', { name: 'Inline code', exact: true }).click();
    await page.keyboard.press('Enter');

    // Bullet list
    await toolbar.getByRole('button', { name: 'Bullet list', exact: true }).click();
    await page.keyboard.type('Bullet item one');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Ordered list
    await toolbar.getByRole('button', { name: 'Ordered list', exact: true }).click();
    await page.keyboard.type('Ordered step one');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Task list
    await toolbar.getByRole('button', { name: 'Task list', exact: true }).click();
    await page.keyboard.type('Task item one');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Blockquote
    await toolbar.getByRole('button', { name: 'Blockquote', exact: true }).click();
    await page.keyboard.type('Quoted insight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Link via accessible modal
    await toolbar.getByRole('button', { name: 'Link', exact: true }).click();
    const linkDialog = page.getByRole('dialog');
    await linkDialog.getByLabel('URL').fill('https://tiptap.dev');
    await linkDialog.getByLabel('Link Text (optional)').fill('Tiptap Site');
    await linkDialog.getByRole('button', { name: 'Apply Link' }).click();
    await page.keyboard.press('Enter');

    // Image via accessible modal
    await toolbar.getByRole('button', { name: 'Insert image', exact: true }).click();
    const imageDialog = page.getByRole('dialog');
    await imageDialog.getByLabel('Image URL or Data URL').fill(TINY_PNG_DATA_URL);
    await imageDialog.getByLabel('Alt Text').fill('Tiny PNG');
    await imageDialog.getByRole('button', { name: 'Insert Image' }).click();

    // Code block with language selector (including nested triple backticks)
    await page.keyboard.press('Enter');
    await toolbar.getByRole('button', { name: 'Code block', exact: true }).click();
    await toolbar.getByLabel('Code language').selectOption('typescript');
    await page.keyboard.type('const published: boolean = true;');
    await page.keyboard.press('Enter');
    await page.keyboard.type('const fence = "```js');
    await page.keyboard.press('Enter');
    await page.keyboard.type('code');
    await page.keyboard.press('Enter');
    await page.keyboard.type('```";');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Table insertion, row/col bounds down to 1x1, and restoration
    await toolbar.getByRole('button', { name: 'Insert table', exact: true }).click();
    const tableControls = page.getByRole('toolbar', { name: 'Table controls' });
    await expect(tableControls).toBeVisible();
    await expect(editor.locator('table tr')).toHaveCount(3);
    await expect(
      tableControls.getByRole('button', { name: 'Delete Row' }),
    ).toBeEnabled();
    await expect(
      tableControls.getByRole('button', { name: 'Delete Col' }),
    ).toBeEnabled();

    // Reduce 3x3 -> 1x1 to verify Delete Row / Delete Col become disabled while Delete Table remains enabled
    await tableControls.getByRole('button', { name: 'Delete Row' }).click();
    await tableControls.getByRole('button', { name: 'Delete Row' }).click();
    await tableControls.getByRole('button', { name: 'Delete Col' }).click();
    await tableControls.getByRole('button', { name: 'Delete Col' }).click();
    await expect(editor.locator('table tr')).toHaveCount(1);
    await expect(editor.locator('table tr td, table tr th')).toHaveCount(1);
    await expect(
      tableControls.getByRole('button', { name: 'Delete Row' }),
    ).toBeDisabled();
    await expect(
      tableControls.getByRole('button', { name: 'Delete Col' }),
    ).toBeDisabled();
    await expect(
      tableControls.getByRole('button', { name: 'Delete Table' }),
    ).toBeEnabled();

    // Grow back to 4 rows for reload persistence check
    await tableControls.getByRole('button', { name: /Row After/i }).click();
    await tableControls.getByRole('button', { name: /Row After/i }).click();
    await tableControls.getByRole('button', { name: /Row After/i }).click();
    await expect(editor.locator('table tr')).toHaveCount(4);

    // Assert rendered rich nodes
    await expect(editor.locator('h1')).toContainText('E2E Launch Guide');
    await expect(editor.locator('strong')).toContainText('BoldText');
    await expect(editor.locator('em')).toContainText('ItalicText');
    await expect(editor.locator('u')).toContainText('Underlined');
    await expect(editor.locator('s')).toContainText('Struck');
    await expect(editor.locator('p code')).toContainText('inlineVar');
    await expect(editor.locator('ul:not([data-type="taskList"]) li')).toContainText(
      'Bullet item one',
    );
    await expect(editor.locator('ol li')).toContainText('Ordered step one');
    await expect(editor.locator('ul[data-type="taskList"] li')).toContainText(
      'Task item one',
    );
    await expect(editor.locator('blockquote')).toContainText('Quoted insight');
    await expect(editor.locator('a[href="https://tiptap.dev"]')).toContainText(
      'Tiptap Site',
    );
    await expect(editor.locator('img[alt="Tiny PNG"]')).toBeVisible();
    await expect(editor.locator('pre code')).toContainText(
      'const published: boolean = true;',
    );

    // Wait for debounced save to finish
    await expect(page.getByText('Saved locally')).toBeVisible();

    // Document vs Web mode switching preserves exact content and changes layout styling
    const canvas = page.getByTestId('publisher-canvas');
    await expect(canvas).toHaveAttribute('data-view-mode', 'document');
    const docMaxWidth = await canvas.evaluate(
      (el) => window.getComputedStyle(el).maxWidth,
    );

    await page.getByRole('button', { name: 'Web' }).click();
    await expect(canvas).toHaveAttribute('data-view-mode', 'web');
    await page.getByRole('button', { name: 'Mobile viewport' }).click();
    await expect(canvas).toHaveAttribute('data-web-viewport', 'mobile');
    const mobileMaxWidth = await canvas.evaluate(
      (el) => window.getComputedStyle(el).maxWidth,
    );
    expect(mobileMaxWidth).not.toBe(docMaxWidth);
    await expect(editor.locator('h1')).toContainText('E2E Launch Guide');

    // Reload and verify localStorage persistence restores content & viewMode
    await page.reload();
    await expect(page.getByLabel('Document title')).toHaveValue('E2E Authored Post');
    await expect(page.getByTestId('publisher-canvas')).toHaveAttribute(
      'data-view-mode',
      'web',
    );
    await expect(editor.locator('h1')).toContainText('E2E Launch Guide');
    await expect(editor.locator('table tr')).toHaveCount(4);

    // Export modal verifies HTML, Markdown, and JSON match editor state
    await page.getByRole('button', { name: 'Export' }).click();
    const exportOutput = page.getByLabel('Export output');
    await expect(exportOutput).toContainText('<h1>E2E Launch Guide</h1>');

    await page.getByRole('tab', { name: 'Markdown' }).click();
    await expect(exportOutput).toContainText('# E2E Launch Guide');
    await expect(exportOutput).toContainText('````typescript');
    const exportedMd = await exportOutput.inputValue();
    expect(exportedMd).toContain(
      '````typescript\nconst published: boolean = true;\nconst fence = "```js\ncode\n```";\n````',
    );

    await page.getByRole('tab', { name: 'JSON' }).click();
    const jsonText = await exportOutput.inputValue();
    const parsedJson = JSON.parse(jsonText) as { type: string };
    expect(parsedJson.type).toBe('doc');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('supports slash command menu for block insertion, keyboard navigation, mouse click, modals, and guards', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'New blank document' }).click();

    const editor = page.locator('.tiptap');
    await editor.click();

    // Empty paragraph shows FloatingMenu
    const floatingBullet = page.getByRole('button', {
      name: 'Quick bullet list',
      exact: true,
    });
    await expect(floatingBullet).toBeVisible();

    // Typing / opens slash command menu and hides FloatingMenu
    await page.keyboard.type('/');
    const slashMenu = page.getByTestId('slash-command-menu');
    await expect(slashMenu).toBeVisible();
    await expect(floatingBullet).toBeHidden();

    // /h2 + Enter inserts Heading 2
    await page.keyboard.type('h2');
    await expect(
      page.getByTestId('slash-command-item-heading-2'),
    ).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');
    await expect(slashMenu).toBeHidden();
    await page.keyboard.type('Slash Section');
    await expect(editor.locator('h2')).toContainText('Slash Section');

    // /todo + Enter inserts Task List
    await page.keyboard.press('Enter');
    await page.keyboard.type('/todo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Ship slash commands');
    await expect(
      editor.locator('ul[data-type="taskList"] li'),
    ).toContainText('Ship slash commands');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Mouse click on Blockquote item
    await page.keyboard.type('/');
    await expect(slashMenu).toBeVisible();
    await page.getByTestId('slash-command-item-blockquote').click();
    await expect(slashMenu).toBeHidden();
    await page.keyboard.type('Quoted via mouse');
    await expect(editor.locator('blockquote')).toContainText('Quoted via mouse');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // /table + Enter inserts 3x3 table, then delete it to continue cleanly
    await page.keyboard.type('/table');
    await page.keyboard.press('Enter');
    await expect(editor.locator('table tr')).toHaveCount(3);
    await page
      .getByRole('toolbar', { name: 'Table controls' })
      .getByRole('button', { name: 'Delete Table' })
      .click();

    // /code + Enter inserts Code Block; typing / inside code block must NOT open slash menu
    await page.keyboard.type('/code');
    await page.keyboard.press('Enter');
    await expect(editor.locator('pre')).toBeVisible();
    await page.keyboard.type('/h1');
    await expect(slashMenu).toBeHidden();
    await expect(editor.locator('pre code')).toContainText('/h1');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Escape dismisses slash menu cleanly
    await page.keyboard.type('/');
    await expect(slashMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(slashMenu).toBeHidden();

    // /link + Enter opens LinkImageDialog and inserts link
    await page.keyboard.press('Enter');
    await page.keyboard.type('/link');
    await page.keyboard.press('Enter');
    const linkDialog = page.getByRole('dialog');
    await expect(linkDialog).toBeVisible();
    await linkDialog.getByLabel('URL').fill('https://tiptap.dev/docs');
    await linkDialog.getByLabel('Link Text (optional)').fill('Slash Docs');
    await linkDialog.getByRole('button', { name: 'Apply Link' }).click();
    await expect(
      editor.locator('a[href="https://tiptap.dev/docs"]'),
    ).toContainText('Slash Docs');

    // Ctrl+K while slash menu is open dismisses slash menu, rejects backslash URLs, and restores editor focus on Escape
    await page.keyboard.press('Enter');
    await page.keyboard.type('/');
    await expect(slashMenu).toBeVisible();
    await page.keyboard.press('ControlOrMeta+k');
    await expect(slashMenu).toBeHidden();
    await expect(linkDialog).toBeVisible();
    await linkDialog.getByLabel('URL').fill('\\\\evil.com');
    await linkDialog.getByRole('button', { name: 'Apply Link' }).click();
    await expect(linkDialog.getByRole('alert')).toContainText(
      'Enter a valid http(s), mailto, or relative URL.',
    );
    await page.keyboard.press('Escape');
    await expect(linkDialog).toBeHidden();
    await expect(slashMenu).toBeHidden();
    await expect(editor).toBeFocused();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
