import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// jsdom には scrollIntoView がない
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function scrollIntoView() {};
