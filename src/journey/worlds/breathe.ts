let since = 0;

/** Building a portrait takes a while. Calling this often lets the page scroll and respond in between. */
export async function breathe() {
  if (performance.now() - since < 8) return;
  await new Promise<void>((go) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); go(); }; port2.postMessage(0); });
  since = performance.now();
}
