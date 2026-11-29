import { useState } from 'react'
import { FormBuilder } from '@paulibaby/ui'
import type { FormSchema } from '@paulibaby/ui'

const initialSchema: FormSchema = {
  id: 'demo-form',
  title: 'Demo Form',
  description: 'Drag fields from the palette to build your form.',
  steps: [
    {
      id: 'step-1',
      title: 'Getting started',
      fields: [
        {
          id: 'field-name',
          type: 'text',
          label: 'Name',
          name: 'name',
          required: true,
          disabled: false,
          hidden: false,
          placeholder: 'Your name',
        },
      ],
    },
  ],
  settings: {
    submitButtonText: 'Submit',
    showProgressBar: true,
    allowDraftSave: false,
  },
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

function App() {
  const [schema, setSchema] = useState<FormSchema>(initialSchema)

  return (
    <main style={{ height: '100vh' }}>
      <FormBuilder initialSchema={schema} onChange={setSchema} onSave={setSchema} />
    </main>
  )
}

export default App
