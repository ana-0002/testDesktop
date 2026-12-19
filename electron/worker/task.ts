const TOTAL_BATCHES = 40;

const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 12));

const runTask = async (): Promise<void> => {
  const parentPort = process.parentPort;
  if (!parentPort) throw new Error('قناة العامل مش متاحة.');
  let sum = 0;
  for (let batch = 1; batch <= TOTAL_BATCHES; batch += 1) {
    for (let item = 1; item <= 12000; item += 1) sum = (sum + batch * item) % 1000000007;
    parentPort.postMessage({ kind: 'progress', done: batch, total: TOTAL_BATCHES });
    await pause();
  }
  parentPort.postMessage({ kind: 'done', sum });
};

void runTask().catch(() => {
  process.exitCode = 1;
});
