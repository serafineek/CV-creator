// Osobny proces z modelem Qwen. Dzięki temu kłopot z pamięcią modelu nie wyłącza strony.
import { getLlama, LlamaCompletion } from 'node-llama-cpp';
const { path, threads, gpu } = JSON.parse(process.argv[2]);
const llama = await getLlama({ gpu: gpu ? 'auto' : false, build: 'never', logLevel: 'error' });
const model = await llama.loadModel({ modelPath: path });
const context = await model.createContext({ contextSize: 8192, ...(threads && { threads }) }), seq = context.getSequence(), engine = new LlamaCompletion({ contextSequence: seq });
const grammars = new Map(); let head = null, stop = null;
async function ask({ parts, schema, max }) {
  const key = JSON.stringify(schema), [a, b] = parts.map(p => model.tokenize(p, true));
  if (!grammars.has(key)) grammars.set(key, await llama.createGrammarForJsonSchema(schema));
  // Wspólny początek, czyli CV, model czyta raz i wraca do niego przy każdym wymaganiu.
  if (head !== parts[0]) { await seq.clearHistory(); await seq.evaluateWithoutGeneratingNewTokens(a); await seq.takeCheckpoint(); head = parts[0]; }
  stop = new AbortController();
  return engine.generateCompletion([...a, ...b], { maxTokens: max, temperature: 0, grammar: grammars.get(key), signal: stop.signal });
}
process.on('message', async m => {
  if (m.stop) return stop?.abort();
  if (m.forget) { head = null; await seq.clearHistory(); return; }
  try { process.send({ id: m.id, text: await ask(m) }); } catch (e) { head = null; process.send({ id: m.id, error: e?.name || 'błąd' }); }
});
process.on('disconnect', () => process.exit());
process.send({ ready: true });
