#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const name = process.argv[2];
if (!name) {
  console.error('Component name required');
  process.exit(1);
}

const componentDir = path.resolve(__dirname, '..', 'packages', 'ui', 'src', 'components', 'primitives', name);
fs.mkdirSync(componentDir, { recursive: true });

// Create component TSX file
fs.writeFileSync(
  path.join(componentDir, `${name}.tsx`),
  `import React from 'react';\nimport styles from './${name}.module.css';\nimport type { ${name}Props } from './component.types';\n\nconst ${name}: React.FC<${name}Props> = (props) => {\n  return (\n    <div className={styles.root}>\n      {/* TODO: implement ${name} */}\n    </div>\n  );\n};\n\nexport default ${name};\n`
);

// Create CSS module file
fs.writeFileSync(
  path.join(componentDir, `${name}.module.css`),
  `.root {\n  /* component base styles */\n}\n`
);

// Create index file
fs.writeFileSync(
  path.join(componentDir, `index.ts`),
  `export { default as ${name} } from './${name}';\nexport type { ${name}Props } from './component.types';\n`
);

// Create types file with basic props extending HTMLAttributes
fs.writeFileSync(
  path.join(componentDir, `component.types.ts`),
  `import React from 'react';\n\nexport interface ${name}Props extends React.HTMLAttributes<HTMLDivElement> {\n  // add custom props here\n}\n`
);

console.log(`Component ${name} scaffold created at ${componentDir}`);
