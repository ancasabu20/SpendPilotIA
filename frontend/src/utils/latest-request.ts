export interface LatestRequestRunner {
  run<T>(
    task: (signal: AbortSignal) => Promise<T>,
  ): Promise<{ isLatest: true; data: T } | { isLatest: false }>;
  cancel(): void;
}

export function createLatestRequestRunner(): LatestRequestRunner {
  let latestId = 0;
  let activeController: AbortController | null = null;

  return {
    async run<T>(task: (signal: AbortSignal) => Promise<T>) {
      const requestId = ++latestId;
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      const data = await task(controller.signal);

      if (requestId !== latestId || controller.signal.aborted) {
        return { isLatest: false as const };
      }

      return { isLatest: true as const, data };
    },
    cancel() {
      latestId++;
      activeController?.abort();
      activeController = null;
    },
  };
}
