import type { Browser } from 'playwright';
import { ToolError } from './output.js';

const CHOICES = [
  { name: 'Chromium', channel: undefined },
  { name: 'Edge', channel: 'msedge' },
  { name: 'Chrome', channel: 'chrome' },
];

export async function launchBrowser(): Promise<{ name: string; browser: Browser }> {
  // Loaded only here, so that commands without a browser start fast.
  const { chromium } = await import('playwright');
  for (const { name, channel } of CHOICES) {
    try {
      return { name, browser: await chromium.launch({ channel }) };
    } catch {
      /* not installed: try the next one */
    }
  }
  throw new ToolError('No browser was found. Install Edge or Chrome.');
}
