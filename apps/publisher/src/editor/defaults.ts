import type { JSONContent } from '@tiptap/core';

export const DEFAULT_DOCUMENT_TITLE = 'Editorial Publishing Guide';

export const BLANK_DOCUMENT_TITLE = 'Untitled Document';

export const EMPTY_PUBLISHER_DOC: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

export const DEFAULT_PUBLISHER_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Document & Web Authoring Studio' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Write structured content once and preview it seamlessly in ',
        },
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: 'Document (page-style)',
        },
        { type: 'text', text: ' or ' },
        {
          type: 'text',
          marks: [{ type: 'italic' }],
          text: 'Web (responsive)',
        },
        {
          type: 'text',
          text: ' layouts. Your edits are automatically saved in local browser storage and can be exported to HTML, Markdown, or JSON.',
        },
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Tip: Select text for quick formatting, or place your cursor on an empty line to insert headings, lists, tables, images, or code blocks.',
            },
          ],
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Pre-Publish Checklist' }],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Structure sections with clear headings' }],
            },
          ],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Verify links, tables, and responsive web preview' },
              ],
            },
          ],
        },
      ],
    },
  ],
};
