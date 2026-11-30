import { useTransformerContext } from '../context/TransformerContext.jsx';

/** Central app state: input text, settings, selections, progress, and the computed model. */
export function useTransformer() {
  return useTransformerContext();
}
