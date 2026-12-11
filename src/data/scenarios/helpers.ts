import type {
  CommandRecord,
  SimulatedEnvironmentState,
} from '../../types/interview';

export function createBaseState(
  overrides: Partial<SimulatedEnvironmentState> = {}
): SimulatedEnvironmentState {
  return {
    hostname: 'infra-node-01',
    cwd: '/infra',
    interfaces: [
      {
        name: 'lo',
        ip: '127.0.0.1',
        cidr: '127.0.0.1/8',
        state: 'UP',
        mac: '00:00:00:00:00:00',
      },
      {
        name: 'eth0',
        ip: '10.20.1.15',
        cidr: '10.20.1.15/24',
        state: 'UP',
        mac: '02:42:ac:14:01:0f',
      },
    ],
    routes: [
      { destination: 'default', gateway: '10.20.1.1', dev: 'eth0', status: 'active' },
      { destination: '10.20.1.0/24', gateway: '0.0.0.0', dev: 'eth0', scope: 'link', status: 'active' },
    ],
    dnsServers: ['10.20.0.2', '1.1.1.1'],
    dnsRecords: {
      'api.internal.local': '10.20.4.20',
      'db.internal.local': '10.20.8.40',
      'payments.internal.local': '10.20.4.25',
    },
    listeningPorts: [
      'tcp   LISTEN 0 128 0.0.0.0:22    0.0.0.0:*   users:(("sshd",pid=412))',
      'tcp   LISTEN 0 511 0.0.0.0:80    0.0.0.0:*   users:(("nginx",pid=908))',
      'tcp   LISTEN 0 128 127.0.0.1:8080 0.0.0.0:*  users:(("node",pid=1142))',
    ],
    firewallRules: [
      { chain: 'INPUT', protocol: 'tcp', port: '22', source: '10.20.0.0/16', target: 'ACCEPT', comment: 'Admin SSH' },
      { chain: 'INPUT', protocol: 'tcp', port: '443', source: '0.0.0.0/0', target: 'ACCEPT', comment: 'HTTPS ingress' },
    ],
    containers: [],
    pods: [],
    k8sServices: [],
    systemdServices: {
      nginx: { active: 'active (running)', mainPid: '908', summary: 'A high performance web server and reverse proxy' },
      sshd: { active: 'active (running)', mainPid: '412', summary: 'OpenBSD Secure Shell server' },
    },
    curlResponses: {
      'http://127.0.0.1:8080/healthz': 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status":"ok","service":"api"}',
    },
    pingResponses: {
      '10.20.1.1': '64 bytes from 10.20.1.1: icmp_seq=1 ttl=64 time=0.62 ms\n--- 10.20.1.1 ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss',
    },
    customFlags: {},
    ...overrides,
  };
}

export function ranCommand(
  history: CommandRecord[],
  pattern: RegExp
): boolean {
  return history.some((entry) => pattern.test(entry.command.trim()));
}

export function parseJsonSafe(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
