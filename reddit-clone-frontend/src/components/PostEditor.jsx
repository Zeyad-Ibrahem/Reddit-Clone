import { useState } from 'react';

export default function PostEditor({ initial, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial);

  const update = (field) => (event) => setDraft({ ...draft, [field]: event.target.value });

  const submit = (event) => {
    event.preventDefault();
    onSave(draft);
  };

  return (
    <form className="stack-form" onSubmit={submit}>
      <input value={draft.title} onChange={update('title')} maxLength={300} required />
      <textarea value={draft.content} onChange={update('content')} rows={5} />
      <div className="button-row">
        <button type="submit" className="btn-primary">Save</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
