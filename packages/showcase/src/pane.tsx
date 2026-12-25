import { createRoot } from 'react-dom/client';

import { isAppAddress, readView } from './address';
import { makeSampleApp } from './app/makeSampleApp';
import { makeExample } from './Example';
import { KITS } from './kits';

const root = document.getElementById('root');
const { search } = window.location;
const view = readView(search);
const entry = KITS.find(({ key }) => view.kits.includes(key));
const make = isAppAddress(search) ? makeSampleApp : makeExample;
if (root && entry) createRoot(root).render(make(entry, view));
