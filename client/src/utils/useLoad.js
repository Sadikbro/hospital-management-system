/**
 * Small hook that loads data from an API call and can reload it.
 * @module utils/useLoad
 */
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';

/**
 * @param {Function} loader - Returns a promise with the data.
 * @param {Array} deps - Reload when these change.
 * @returns {{data: *, error: string, loading: boolean, reload: Function}} State.
 */
export default function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    return loader()
      .then((result) => setState({ data: result, error: '', loading: false }))
      .catch((err) => setState({ data: null, error: errorMessage(err), loading: false }));
    // The caller lists the values the loader depends on, like useEffect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
