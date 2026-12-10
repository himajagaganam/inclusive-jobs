import { interfaceRows } from './interface.js';
import { contentRows } from './content.js';
import { marketplaceRows } from './marketplace.js';
import { dashboardRows } from './dashboard.js';
import { recruitmentRows } from './recruitment.js';

import { assistantRows } from './assistant.js';

import { matchingRows } from './matching.js';

import { whatsappRows } from '../../../shared/whatsapp-messages.mjs';

import { resumeRows } from './resume.js';
import { whatsappNotificationRows } from './whatsappNotifications.js';

const rows = [interfaceRows, contentRows, marketplaceRows, dashboardRows, recruitmentRows, assistantRows, matchingRows, resumeRows, whatsappNotificationRows].flatMap(text =>
  text.trim().split('\n').map(row => row.split('|')));

const knownKeys = new Set(rows.map(row => row[0]));
rows.push(...whatsappRows.trim().split('\n').map(row => row.split('|')).filter(row => !knownKeys.has(row[0])));

export const resources = Object.fromEntries(['en', 'te', 'hi'].map((code, index) => [
  code,
  { translation: Object.fromEntries(rows.map(row => [row[0], row[index]])) },
]));
