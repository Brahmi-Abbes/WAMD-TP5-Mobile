/**
 * Request Timeout & Cancellation Guard
 * Provides deterministic JS-level timeout + AbortController enforcement on top of Axios/XHR,
 * ensuring requests on React Native (Android/iOS) never hang indefinitely.
 */

export const REQUEST_TIMEOUT_MS = 10000;

export const isRequestCanceled = (error) => {
  if (!error) return false;
  return (
    error.code === 'ERR_CANCELED' ||
    error.name === 'CanceledError' ||
    error.name === 'AbortError' ||
    Boolean(error.__CANCEL__)
  );
};

export const createCanceledError = (message = 'Request canceled') => {
  const err = new Error(message);
  err.code = 'ERR_CANCELED';
  err.name = 'CanceledError';
  return err;
};

export const createTimeoutError = (timeoutMs, message) => {
  const err = new Error(message || `timeout of ${timeoutMs}ms exceeded`);
  err.code = 'ECONNABORTED';
  err.isTimeout = true;
  return err;
};

/**
 * Execute an async request factory with:
 * 1. Forwarded external AbortSignal support.
 * 2. Scheduled JS AbortController abort at timeoutMs.
 * 3. Hard Promise.race rejection guard at timeoutMs + 250ms in case native XHR ignores abort().
 */
export const executeWithTimeout = async (
  executor,
  { timeoutMs = REQUEST_TIMEOUT_MS, signal, timeoutMessage } = {}
) => {
  if (signal?.aborted) {
    throw createCanceledError();
  }

  const controller = new AbortController();
  let abortTimer = null;
  let hardRaceTimer = null;
  let cancelRaceTimer = null;
  let onExternalAbort = null;

  try {
    const guardPromise = new Promise((_, reject) => {
      onExternalAbort = () => {
        controller.abort();
        cancelRaceTimer = setTimeout(() => {
          reject(createCanceledError());
        }, 25);
      };

      if (signal && typeof signal.addEventListener === 'function') {
        signal.addEventListener('abort', onExternalAbort, { once: true });
      }

      abortTimer = setTimeout(() => {
        controller.abort();
      }, timeoutMs);

      hardRaceTimer = setTimeout(() => {
        reject(createTimeoutError(timeoutMs, timeoutMessage));
      }, timeoutMs + 250);
    });

    return await Promise.race([Promise.resolve(executor(controller.signal)), guardPromise]);
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted && !err?.isTimeout) {
      throw createTimeoutError(timeoutMs, timeoutMessage);
    }
    throw err;
  } finally {
    if (abortTimer) clearTimeout(abortTimer);
    if (hardRaceTimer) clearTimeout(hardRaceTimer);
    if (cancelRaceTimer) clearTimeout(cancelRaceTimer);
    if (signal && onExternalAbort && typeof signal.removeEventListener === 'function') {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
};
