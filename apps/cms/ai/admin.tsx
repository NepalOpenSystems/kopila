import * as React from 'react';
import type { ContentEditorPanelContext, ContentEditorPanelExtension } from '@emdash-cms/admin';
import { apiFetch, parseApiResponse } from 'emdash/plugin-utils';
import { messages, recording, tasks, workersModels } from './config.ts';

const api = '/_emdash/api/plugins/studio-ai/';
type Model = { id: string; label: string };
type Suggestion = { revision: string; field: string; text: string; prompt?: string };
const control: React.CSSProperties = {
  width: '100%', border: '1px solid var(--color-kumo-line, #98a4b6)', borderRadius: 6, padding: 7,
  fontSize: 13, background: 'var(--color-kumo-base, Canvas)', color: 'inherit',
};
const button = { ...control, cursor: 'pointer', fontWeight: 600 };

function Studio({ editorDraft }: ContentEditorPanelContext) {
  const [canTranscribe, setCanTranscribe] = React.useState(false);
  const [audio, setAudio] = React.useState<File>();
  const [models, setModels] = React.useState<Model[]>([]);
  const [model, setModel] = React.useState<string>();
  const [task, setTask] = React.useState(tasks[0].id);
  const [field, setField] = React.useState('');
  const [instructions, setInstructions] = React.useState('');
  const [suggestion, setSuggestion] = React.useState<Suggestion>();
  const [status, setStatus] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    const abort = new AbortController();
    apiFetch(api + 'models', { signal: abort.signal })
      .then(r => parseApiResponse<{ models: Model[]; canTranscribe: boolean }>(r))
      .then(data => {
        if (abort.signal.aborted) return;
        setModels(data.models);
        setCanTranscribe(data.canTranscribe);
        const cloud = workersModels.find(m => data.models.some(option => option.id === m.id));
        setModel(current => current ?? cloud?.id ?? '');
      })
      .catch(() => { if (!abort.signal.aborted) setStatus('Model list unavailable. Manual prompts still work.'); });
    return () => abort.abort();
  }, []);

  if (!editorDraft) return null;
  const fields = editorDraft.get().fieldDefinitions.filter(
    f => (f.type === 'text' || f.type === 'string') && !f.slug.startsWith('seo.'),
  );
  const selected = field || fields.find(f => f.type === 'text')?.slug || fields[0]?.slug;
  if (!selected) return <p>This entry has no plain text fields.</p>;

  async function suggest() {
    const snapshot = editorDraft!.get();
    if (snapshot.readOnly) return setStatus('This entry is read only.');
    const source = String(snapshot.fields[selected] ?? '');
    const input = { task, model: model ?? '', source, instructions };
    const target = { revision: snapshot.revision, field: selected };
    setStatus('');
    setBusy(true);
    try {
      if (task === 'audio') {
        if (!audio?.size || audio.size > recording.maxBytes) return setStatus('Select a recording up to 2 MiB.');
        const response = await apiFetch(api + 'transcribe', { method: 'POST', body: audio });
        const { text } = await parseApiResponse<{ text: string }>(response, 'Transcription failed.');
        setSuggestion({ ...target, text });
        setAudio(undefined);
        return;
      }
      const prompt = messages(input).map(m => m.content).join('\n\n');
      if (!model) {
        setSuggestion({ ...target, prompt, text: '' });
        return;
      }
      const response = await apiFetch(api + 'suggest', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      const { text } = await parseApiResponse<{ text: string }>(response, 'Check model settings and try again.');
      setSuggestion({ ...target, text });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Generation failed.');
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    if (!suggestion) return;
    const result = editorDraft!.patch(
      [{ op: 'set', field: suggestion.field, value: suggestion.text }],
      { expectedRevision: suggestion.revision },
    );
    if (!result.ok) return setStatus('This draft changed or is locked. Copy your suggestion before refreshing.');
    setSuggestion(undefined);
    setStatus('Applied to the draft. Review before publishing.');
  }

  return <div style={{ display: 'grid', gap: 9, fontSize: 13 }}>
    {!suggestion ? <>
      <label>Field<select style={control} value={selected} onChange={e => setField(e.target.value)} disabled={busy}>
        {fields.map(f => <option key={f.slug} value={f.slug}>{f.label}</option>)}
      </select></label>
      <label>Task<select style={control} value={task} onChange={e => { setTask(e.target.value); setAudio(undefined); }} disabled={busy}>
        {canTranscribe && <option value="audio">Transcribe audio</option>}
        {tasks.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
      </select></label>
      {task === 'audio' ? <>
        <label>Recording (up to 2 MiB)<input type="file" accept="audio/*" disabled={busy}
          style={control} onChange={e => setAudio(e.target.files?.[0])} /></label>
        <p>Transcribe sends just the chosen recording to Cloudflare Workers AI (Whisper).</p>
        <button type="button" style={button} disabled={busy || !audio} onClick={suggest}>
          {busy ? 'Transcribing…' : 'Transcribe'}
        </button>
      </> : <>
      <label>Brief<textarea style={control} rows={3} maxLength={1500} value={instructions} disabled={busy}
        placeholder="Audience, language, length or changes…" onChange={e => setInstructions(e.target.value)} /></label>
      <label>Model<select style={control} value={model ?? ''} onChange={e => setModel(e.target.value)} disabled={busy}>
        <option value="">Manual prompt</option>
        {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select></label>
      <p>{model ? 'Generate sends only this field and brief to the selected provider.' : 'Copy a prompt to your AI tool. No automatic requests.'}</p>
      <button style={button} type="button" disabled={busy} onClick={suggest}>{busy ? 'Generating…' : model ? 'Generate suggestion' : 'Prepare prompt'}</button>
      </>}
    </> : <>
      {suggestion.prompt && <label>Copy this prompt<textarea style={control} rows={5} readOnly
        onFocus={e => e.target.select()} value={suggestion.prompt} /></label>}
      <label>Review · {fields.find(f => f.slug === suggestion.field)?.label}
        <textarea style={control} rows={8} value={suggestion.text} placeholder="Paste your AI response"
          onChange={e => setSuggestion({ ...suggestion, text: e.target.value })} />
      </label>
      <button type="button" disabled={!suggestion.text.trim()} style={button} onClick={apply}>Apply to draft</button>
      <button type="button" onClick={() => { setSuggestion(undefined); setStatus(''); }}>Discard</button>
    </>}
    <p role="status">{status}</p>
  </div>;
}

export const contentEditorPanels = [
  { id: 'studio', title: 'AI studio', component: Studio, order: 1 },
] satisfies readonly ContentEditorPanelExtension[];
