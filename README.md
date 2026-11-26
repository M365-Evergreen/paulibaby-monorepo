# Paulibaby monorepo

Monorepo for unified Cloudflare Workers and Pages experience across disparate apps

!\[License\]([https://img.shields.io/badge/license-MIT-blue.svg](https://img.shields.io/badge/license-MIT-blue.svg)) !\[Version\]([https://img.shields.io/badge/version-1.0.0-green.svg](https://img.shields.io/badge/version-1.0.0-green.svg)) !\[Node\]([https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg))

## Table of Contents

- \[Features\](#features)
- \[Installation\](#installation)
- \[Usage\](#usage)
- \[Contributing\](#contributing)
- \[License\](#license)

## Features

- Frontdoor website
- Browser tools site
- Publisher
- Secur eWorker

\### Tech Stack

\- **JavaScript**

\- **Node.js**

\- **React**

\## Installation

\`\`\`bash

git clone [https://github.com/365evergreen/paulibaby-monorepo.git](https://github.com/365evergreen/paulibaby-monorepo.git)

## Repo structure

```
paulibaby-monorepo/
├── pnpm-workspace.yaml
├── package.json
├── apps/
│   ├── router/                 # Entry Worker on paulibaby.com/* (Service Bindings)
│   │   ├── src/index.ts
│   │   └── wrangler.jsonc
│   ├── public/                 # React + Vite + CSS Modules (paulibaby.com/)
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   └── wrangler.jsonc
│   ├── tools/                  # React + Vite + CSS Modules (paulibaby.com/tools)
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   └── wrangler.jsonc
│   ├── publisher/              # Tiptap Editor SPA (paulibaby.com/publish)
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   └── wrangler.jsonc
│   └── agent/                  # Cloudflare Container + Worker (paulibaby.com/agent)
│       ├── container/          # Dockerfile & Python/Node agent runtime
│       ├── src/worker/         # Worker + Durable Object container controller
│       ├── src/ui/             # React frontend for the agent
│       └── wrangler.jsonc
└── packages/
    ├── ui/                     # Shared AppShell, TopNav, Fluent UI wrappers, CSS tokens
    │   ├── src/
    │   └── package.json
    └── tsconfig/               # Strict base TypeScript configs

```


## Install and run

```bash
pnpm install 
```

```bash
git worktree add ../wt-tools feat/tools-extraction
git worktree add ../wt-publisher feat/publisher-tiptap
git worktree add ../wt-agent feat/agent-container
```

## Usage

```bash
pnpm start
```

\`\`\`

Describe how to use the project here.

\## Contributing

Contributions are welcome! Please follow these steps:

1\. Fork the repository

2\. Create your feature branch (`git checkout -b feature/amazing-feature`)

3\. Commit your changes (`git commit -m 'Add amazing feature'`)

4\. Push to the branch (`git push origin feature/amazing-feature`)

5\. Open a Pull Request

\## License

This project is licensed under the MIT License - see the \[LICENSE\](LICENSE) file for details.

\---

Made with ❤ by \[365evergreen\]([https://github.com/365evergreen](https://github.com/365evergreen))