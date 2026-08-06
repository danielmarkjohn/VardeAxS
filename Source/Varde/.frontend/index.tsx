import 'reflect-metadata';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Order matters: the token layer and the host stylesheet must be parsed before
// anything renders, so the first paint is already in the right palette.
import './index.css';

import App from './App';

const container = document.getElementById('root');

if (!container) {
    throw new Error('No #root element — index.html is not the document being served.');
}

createRoot(container).render(
    <StrictMode>
        <App />
    </StrictMode>
);
