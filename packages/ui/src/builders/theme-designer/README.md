# @paulibaby/theme-designer

Reusable React component and headless helpers for generating the 23-slot
Microsoft Fluent v8 palette from three seed colors.

The package is self-contained: it does not depend on `@fluentui/react`, and its
styles consume the shared `@paulibaby/ui` token contract when the host app
imports it.

## Install

Add the workspace package to the consuming app:

```json
{
  "dependencies": {
    "@paulibaby/theme-designer": "workspace:*"
  }
}
```

## Usage

```tsx
import "@paulibaby/ui/tokens.css";
import "@paulibaby/ui/styles/reset.css";
import { ThemeDesigner } from "@paulibaby/theme-designer";

export function ToolsPage() {
  return <ThemeDesigner />;
}
```

The token imports are optional. The component stylesheet uses the shared custom
properties with fallbacks, so it remains usable without them.

### Controlled usage

```tsx
import {
  ThemeDesigner,
  type ThemeSeed,
} from "@paulibaby/theme-designer";

const seed: ThemeSeed = {
  primary: "#0078d4",
  text: "#323130",
  background: "#ffffff",
};

<ThemeDesigner
  value={seed}
  onChange={(nextSeed, theme) => {
    // `theme` is null while a seed value is invalid.
  }}
/>;
```

### Headless palette generation

```ts
import {
  exportPalette,
  generatePalette,
} from "@paulibaby/theme-designer/logic";

const { palette, inverted } = generatePalette({
  primary: "#0078d4",
  text: "#323130",
  background: "#ffffff",
});

const css = exportPalette(palette, "css", inverted);
```

## Props

| Prop             | Type                                                   | Default                    |
| ---------------- | ------------------------------------------------------ | -------------------------- |
| `value`          | `ThemeSeed`                                            | —                          |
| `defaultValue`   | `ThemeSeed`                                            | First preset               |
| `onChange`       | `(seed, theme \| null) => void`                        | —                          |
| `onExport`       | `(output, format) => void`                             | —                          |
| `presets`        | `readonly ThemePreset[]`                               | Built-in presets           |
| `formats`        | `readonly ExportFormat[]`                              | `json`, `css`, `powershell` |
| `title`          | `string`                                               | `Fluent Theme Designer`    |
| `description`    | `string`                                               | Built-in description       |
| `exportFilename` | `string`                                               | `fluent-theme`             |
| `showPreview`    | `boolean`                                              | `true`                     |
| `showSwatches`   | `boolean`                                              | `true`                     |
| `showExport`     | `boolean`                                              | `true`                     |
| `disabled`       | `boolean`                                              | `false`                    |
| `className`      | `string`                                               | —                          |

## Exports

- `ThemeDesigner` (named and default)
- `useThemePalette`
- `generatePalette`, `exportPalette`, `validatePalette`, `normalizeColor`
- `paletteSlots`, `presets`, `seedKeys`
- Types: `Palette`, `PaletteSlot`, `ThemeSeed`, `ThemePreset`,
  `GeneratedTheme`, `ExportFormat`, `SeedKey`, `Color`, `Shade`,
  `ThemeDesignerProps`, `ThemePaletteResult`

## Development

```sh
pnpm --filter @paulibaby/theme-designer typecheck
pnpm --filter @paulibaby/theme-designer test
```

## Attribution

The Fluent v8 shade algorithm is derived from Microsoft Fluent UI. See
[NOTICE.md](./NOTICE.md).
