/** Copies what is selected on the page. An old way, for a page that may not use the clipboard. */
function copySelection(): boolean {
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

/** Copies the text, and says what to do when the browser refuses. */
async function copy(text: HTMLElement): Promise<string> {
  try {
    // Without HTTPS there is no `clipboard`, and the browser can refuse it.
    await navigator.clipboard.writeText(text.textContent ?? '');
    return 'Copied';
  } catch {
    const selection = getSelection();
    selection?.selectAllChildren(text);
    if (!copySelection()) return 'The text is selected. Press Ctrl+C, or Cmd+C on a Mac';
    selection?.removeAllRanges();
    return 'Copied';
  }
}

for (const card of document.querySelectorAll<HTMLElement>('.prompt')) {
  const button = card.querySelector('button')!;
  const status = card.querySelector<HTMLElement>('.status')!;
  let timer = 0;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    status.textContent = '';
    status.textContent = await copy(card.querySelector<HTMLElement>('.text')!);
    if (status.textContent === 'Copied') timer = window.setTimeout(() => (status.textContent = ''), 4000);
  });
}
