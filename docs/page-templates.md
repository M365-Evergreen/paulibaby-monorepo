The shared UI package already exports builders through `packages/ui/src/builders/index.ts` and the package root; the Table component provides the file-organization pattern to follow.

\### Proposed structure

\`\`\`text

packages/ui/src/builders/page-template-builder/

├── components/

│   ├── PageTemplateBuilder.tsx

│   ├── TemplateCanvas/

│   ├── ComponentPalette/

│   └── PropertiesPanel/

├── context/

├── hooks/

├── styles/

├── types/

├── utils/

└── index.ts

\`\`\`

Use the Table convention for each reusable component: a component file, a colocated CSS module, a types file where needed, and an `index.ts` exporting the component and its public types.

\### Implementation sequence

1\. Define a serializable template schema for pages, sections, and registered components, including stable IDs and component properties.

2\. Create the builder shell with a component palette, editable canvas, and properties panel; make component registration extensible for consuming apps.

3\. Add state/context and hooks for adding, selecting, moving, configuring, and removing items, plus JSON import/export.

4\. Style the builder with CSS modules based on `packages/ui/src/styles/tokens.css`, `reset.css`, and `layout.css`. Use existing CSS variables and keep styles scoped to avoid imposing global styles on importing apps.

5\. Export the builder and public types from its `index.ts`, then re-export it from `packages/ui/src/builders/index.ts` so apps can import it through `@paulibaby/ui`.

\### Verification

Add tests for schema/state actions and the main builder interactions. Run the shared UI package typecheck/build, then verify an importing app can render the builder and round-trip a template through JSON.

Let me know if you have any questions!