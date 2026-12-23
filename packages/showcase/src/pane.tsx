import { createRoot } from 'react-dom/client';

import { readView } from './address';
import { makeExample } from './Example';
import { KITS } from './kits';

const root = document.getElementById('root');
const view = readView(window.location.search);
const entry = KITS.find(({ key }) => view.kits.includes(key));
if (root && entry) createRoot(root).render(makeExample(entry, view));
