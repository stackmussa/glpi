// The distinct key screens used by UC-01..UC-06. `ticket` is the seeded ticket id.
import { SELF, TECH } from '../e2e/helpers.mjs';

export const SCREENS = [
  { key: 'wf1-portal', role: SELF, useCases: 'UC-01, UC-02', path: () => '/Helpdesk', ready: 'main' },
  { key: 'wf1', role: SELF, useCases: 'UC-01, UC-02, UC-05', path: () => '/Form/Render/1', ready: 'input[name="answers_6"]' },
  { key: 'wf1-ticket', role: SELF, useCases: 'UC-02, UC-05, UC-06', path: (ticket) => `/front/ticket.form.php?id=${ticket}`, ready: 'main' },
  { key: 'wf2', role: TECH, useCases: 'UC-03, UC-05, UC-06', path: () => '/front/ticket.php', ready: 'main' },
  { key: 'wf2-ticket', role: TECH, useCases: 'UC-03, UC-04, UC-05', path: (ticket) => `/front/ticket.form.php?id=${ticket}`, ready: 'select[name="status"]' },
];
