import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.GLPI_API_BASE_URL || 'http://127.0.0.1:8080/api.php/v2.1';
const TOKEN = __ENV.GLPI_ACCESS_TOKEN || '';

export const options = {
  scenarios: {
    steady_load: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 1),
      duration: __ENV.DURATION || '60s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const payload = JSON.stringify({
    name: `[SQE-TEST] k6 load ${__VU}-${__ITER}`,
    content: 'Synthetic k6 performance test ticket',
    urgency: 3,
  });
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
    },
    timeout: '30s',
  };
  const res = http.post(`${BASE_URL}/Assistance/Ticket`, payload, params);
  check(res, {
    'status is 201': (r) => r.status === 201,
  });
}
