import type { LabScenario } from '../../types/interview';
import { createBaseState, ranCommand } from './helpers';

export const NETWORKING_SCENARIOS: LabScenario[] = [
  {
    id: 'net-cidr-mask',
    title: 'Subnetting & Wrong Interface CIDR Mask',
    topicTag: 'Subnetting & CIDR',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'easy',
    summary:
      'Application node app-01 cannot reach the database subnet 10.40.2.0/24 because eth0 was configured with an overly wide /16 mask, causing the kernel to treat 10.40.2.15 as local L2 instead of routing via gateway 10.40.1.1.',
    acceptanceCriteria: [
      'Inspect interface addressing and routes using ip a / ip route',
      'Fix eth0 CIDR mask in /etc/netplan/01-netcfg.yaml to 10.40.1.15/24',
      'Ensure gateway4 / default route points to 10.40.1.1 without overlapping 10.40.2.0/24',
    ],
    promptQuestion:
      'An engineer provisioned app-01 in subnet 10.40.1.0/24, yet packets destined for 10.40.2.15 fail with ARP unreachable instead of traversing the router. Walk me through why a wrong subnet mask breaks inter-subnet routing, then inspect and fix the interface config.',
    followUpQuestions: {
      easy: [
        'How many usable host IPs exist in a /24 subnet compared to a /26 subnet?',
        'Why did ARP broadcast fail when the node thought 10.40.2.15 was on the same link?',
      ],
      medium: [
        'How would you divide 10.40.0.0/22 into four equal non-overlapping subnets for public, app, data, and ops tiers?',
        'What happens during a live netplan apply over SSH if you make a typo in the gateway address?',
      ],
      hard: [
        'If a router has both a /16 summary route and a /24 specific route, explain longest prefix match and how asymmetric return paths occur if one host has the wrong mask.',
        'How do you prevent overlapping CIDRs when peering multiple VPCs or on-prem data centers?',
      ],
    },
    keyConcepts: [
      'cidr',
      'subnet mask',
      '/24',
      '/16',
      'arp',
      'gateway',
      'routing table',
      'broadcast',
      'overlap',
      'longest prefix',
    ],
    hints: [
      'Run `ip a` and `ip route` in the terminal to see the active mask on eth0 and why 10.40.2.15 matches the local link route.',
      'Open `/etc/netplan/01-netcfg.yaml` in the Config Editor and check the CIDR suffix on `10.40.1.15/16`.',
      'Change `10.40.1.15/16` to `10.40.1.15/24`, keep the default gateway `10.40.1.1`, and click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `ip a` and `ip route` to confirm eth0 is bound to `10.40.1.15/16` (treating all of `10.40.0.0/16` as local L2).',
      'Update `/etc/netplan/01-netcfg.yaml` so `addresses` uses `10.40.1.15/24` and default route uses `10.40.1.1`.',
      'Use the Subnet Helper tab to confirm `10.40.1.0/24` ends at `10.40.1.255`, leaving `10.40.2.0/24` routed via the gateway.',
    ],
    configFilePath: '/etc/netplan/01-netcfg.yaml',
    configLanguage: 'yaml',
    initialConfig: `network:
  version: 2
  ethernets:
    eth0:
      addresses:
        - 10.40.1.15/16
      routes:
        - to: default
          via: 10.40.1.1
      nameservers:
        addresses: [10.40.0.2]
`,
    virtualFilesystem: {
      '/etc/netplan/01-netcfg.yaml': `network:\n  version: 2\n  ethernets:\n    eth0:\n      addresses:\n        - 10.40.1.15/16\n      routes:\n        - to: default\n          via: 10.40.1.1\n`,
      '/var/log/syslog': `Dec 11 10:12:04 app-01 kernel: [1421.11] arp: no reply for 10.40.2.15 on dev eth0\nDec 11 10:12:09 app-01 app[882]: ERROR connect EHOSTUNREACH 10.40.2.15:5432\n`,
    },
    initialState: createBaseState({
      hostname: 'app-01',
      interfaces: [
        { name: 'lo', ip: '127.0.0.1', cidr: '127.0.0.1/8', state: 'UP', mac: '00:00:00:00:00:00' },
        { name: 'eth0', ip: '10.40.1.15', cidr: '10.40.1.15/16', state: 'UP', mac: '02:42:0a:28:01:0f' },
      ],
      routes: [
        { destination: 'default', gateway: '10.40.1.1', dev: 'eth0', status: 'active' },
        { destination: '10.40.0.0/16', gateway: '0.0.0.0', dev: 'eth0', scope: 'link', status: 'active' },
      ],
      pingResponses: {
        '10.40.2.15': 'From 10.40.1.15 icmp_seq=1 Destination Host Unreachable (ARP failed on eth0)',
        '10.40.1.1': '64 bytes from 10.40.1.1: icmp_seq=1 ttl=64 time=0.44 ms',
      },
    }),
    labChecks: [
      {
        id: 'inspect-ip',
        label: 'Inspected interface or routing table in terminal',
        failureHint: 'Run `ip a` or `ip route` in the terminal to inspect the interface mask.',
        verify: ({ commandHistory }) => ranCommand(commandHistory, /^ip\s+(a|addr|address|r|route)/i),
      },
      {
        id: 'fix-cidr-24',
        label: 'Updated eth0 address CIDR to 10.40.1.15/24',
        failureHint: 'Replace `10.40.1.15/16` with `10.40.1.15/24` in the Config Editor.',
        verify: ({ configContent }) =>
          /10\.40\.1\.15\/24/.test(configContent) && !/10\.40\.1\.15\/16/.test(configContent),
      },
      {
        id: 'keep-gateway',
        label: 'Preserved valid default route via 10.40.1.1',
        failureHint: 'Keep `via: 10.40.1.1` for the default route.',
        verify: ({ configContent }) => /via:\s*10\.40\.1\.1/.test(configContent),
      },
    ],
  },
  {
    id: 'net-dns-nxdomain',
    title: 'Internal DNS Resolution & Stale Resolver Fix',
    topicTag: 'DNS Troubleshooting',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'easy',
    summary:
      'Microservice requests to `payments.corp.internal` return NXDOMAIN because `/etc/resolv.conf` points exclusively to a public resolver (`8.8.8.8`) instead of the internal VPC DNS forwarder `10.20.0.2` with search domain `corp.internal`.',
    acceptanceCriteria: [
      'Test DNS resolution using `dig` or `nslookup` and inspect `/etc/resolv.conf`',
      'Configure internal resolver `nameserver 10.20.0.2` as primary',
      'Add `search corp.internal` so short internal hostnames resolve properly',
    ],
    promptQuestion:
      'Our checkout service suddenly gets NXDOMAIN when calling `payments.corp.internal`, even though pinging the IP `10.20.4.25` works fine. Explain how Linux resolves hostnames end-to-end, then diagnose and fix `/etc/resolv.conf`.',
    followUpQuestions: {
      easy: [
        'What is the difference between an A record, a CNAME record, and a PTR record?',
        'Why do DNS queries typically use UDP port 53, and when do they fall back to TCP port 53?',
      ],
      medium: [
        'How does DNS TTL affect a blue-green cutover, and what risks exist with overly long TTLs?',
        'What role does `/etc/nsswitch.conf` play alongside `/etc/hosts` and `/etc/resolv.conf`?',
      ],
      hard: [
        'Explain split-horizon DNS and how DNSSEC or ndots:5 in Kubernetes can cause unexpected query amplification.',
        'If `dig @10.20.0.2 payments.corp.internal` returns SERVFAIL instead of NXDOMAIN, what distinguishes those two failures?',
      ],
    },
    keyConcepts: [
      'dns',
      'resolv.conf',
      'nxdomain',
      'nameserver',
      'udp 53',
      'ttl',
      'search domain',
      'a record',
      'cname',
      'resolver',
    ],
    hints: [
      'Run `cat /etc/resolv.conf` and `dig payments.corp.internal` to see which DNS server answered NXDOMAIN.',
      'Check `dig @10.20.0.2 payments.corp.internal` to confirm the internal VPC resolver has the record.',
      'Set `nameserver 10.20.0.2` first and include `search corp.internal` in `/etc/resolv.conf`.',
    ],
    referenceApproach: [
      'Inspect `/etc/resolv.conf` and run `dig payments.corp.internal` to verify public resolver `8.8.8.8` cannot resolve private zones.',
      'Verify internal VPC DNS `10.20.0.2` resolves `payments.corp.internal -> 10.20.4.25`.',
      'Update `/etc/resolv.conf` to put `nameserver 10.20.0.2` first and add `search corp.internal`.',
    ],
    configFilePath: '/etc/resolv.conf',
    configLanguage: 'conf',
    initialConfig: `# Generated during emergency maintenance
nameserver 8.8.8.8
options timeout:2 attempts:2
`,
    virtualFilesystem: {
      '/etc/resolv.conf': `# Generated during emergency maintenance\nnameserver 8.8.8.8\noptions timeout:2 attempts:2\n`,
      '/etc/nsswitch.conf': `hosts: files dns\n`,
      '/var/log/syslog': `Dec 11 10:21:14 checkout-01 app: getaddrinfo ENOTFOUND payments.corp.internal (NXDOMAIN from 8.8.8.8)\n`,
    },
    initialState: createBaseState({
      hostname: 'checkout-01',
      dnsServers: ['8.8.8.8'],
      dnsRecords: {
        'payments.corp.internal': 'NXDOMAIN (queried public resolver 8.8.8.8; internal 10.20.0.2 holds 10.20.4.25)',
        '@10.20.0.2 payments.corp.internal': '10.20.4.25',
      },
    }),
    labChecks: [
      {
        id: 'ran-dns-check',
        label: 'Queried DNS or inspected /etc/resolv.conf in terminal',
        failureHint: 'Run `dig payments.corp.internal`, `nslookup`, or `cat /etc/resolv.conf`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(dig|nslookup|cat\s+\/etc\/resolv\.conf)/i),
      },
      {
        id: 'primary-nameserver',
        label: 'Configured internal VPC resolver 10.20.0.2 as primary nameserver',
        failureHint: 'Place `nameserver 10.20.0.2` before any public fallback resolver.',
        verify: ({ configContent }) => {
          const lines = configContent
            .split('\n')
            .map((l) => l.trim())
            .filter((l) => l.startsWith('nameserver '));
          return lines.length > 0 && lines[0] === 'nameserver 10.20.0.2';
        },
      },
      {
        id: 'search-domain',
        label: 'Configured internal search domain corp.internal',
        failureHint: 'Add `search corp.internal` to `/etc/resolv.conf`.',
        verify: ({ configContent }) => /^search\s+.*corp\.internal/m.test(configContent),
      },
    ],
  },
  {
    id: 'net-route-gateway',
    title: 'Missing Static Route to Internal Subnet',
    topicTag: 'Routing & Gateways',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'medium',
    summary:
      'Traffic to the partner VPN subnet `172.16.40.0/24` is being sent out the internet default gateway instead of the IPSec transit gateway `10.20.1.254`.',
    acceptanceCriteria: [
      'Inspect the active routing table with `ip route` or `traceroute`',
      'Add a specific route for `172.16.40.0/24` via `10.20.1.254` in `/etc/network/routes.conf`',
      'Preserve the default route via `10.20.1.1` so public egress stays intact',
    ],
    promptQuestion:
      'Packets to our partner data center `172.16.40.10` time out after hitting our internet gateway instead of traversing the VPN router at `10.20.1.254`. Walk me through how the kernel picks a next hop and fix the static route configuration.',
    followUpQuestions: {
      easy: [
        'What does the `default` or `0.0.0.0/0` route mean in a Linux routing table?',
        'How does `traceroute` help confirm which hop is dropping or misrouting packets?',
      ],
      medium: [
        'Explain why adding a `/24` static route overrides `0.0.0.0/0` even when metrics differ.',
        'What happens if the VPN router `10.20.1.254` lacks a return route back to `10.20.1.0/24`?',
      ],
      hard: [
        'How do BGP MED, Local Preference, and AS-Path prepending control inbound vs outbound traffic across dual VPN tunnels?',
        'What is reverse path filtering (`rp_filter`) in Linux, and how can strict mode drop legitimate asymmetric packets?',
      ],
    },
    keyConcepts: [
      'routing table',
      'longest prefix match',
      'default gateway',
      'static route',
      'next hop',
      'asymmetric routing',
      'traceroute',
      'bgp',
      'vpn',
    ],
    hints: [
      'Run `ip route` and `traceroute 172.16.40.10` to confirm traffic is leaving through `10.20.1.1`.',
      'Inspect `/etc/network/routes.conf` — notice there is no entry for `172.16.40.0/24`.',
      'Add `172.16.40.0/24 via 10.20.1.254 dev eth0` while keeping `default via 10.20.1.1 dev eth0`.',
    ],
    referenceApproach: [
      'Run `ip route` to verify only `default via 10.20.1.1` and `10.20.1.0/24` exist.',
      'Add the more specific route `172.16.40.0/24 via 10.20.1.254 dev eth0` in `/etc/network/routes.conf`.',
      'Keep the default route intact and verify no blackhole route was introduced.',
    ],
    configFilePath: '/etc/network/routes.conf',
    configLanguage: 'conf',
    initialConfig: `# Static routing table for edge-app-01
default via 10.20.1.1 dev eth0
10.20.1.0/24 dev eth0 scope link
# TODO: Add partner VPN subnet route via 10.20.1.254
`,
    virtualFilesystem: {
      '/etc/network/routes.conf': `default via 10.20.1.1 dev eth0\n10.20.1.0/24 dev eth0 scope link\n`,
      '/var/log/syslog': `Dec 11 10:35:00 edge-app-01 vpn-monitor: 172.16.40.10 routed via public gw 10.20.1.1 instead of VPN gw 10.20.1.254\n`,
    },
    initialState: createBaseState({
      hostname: 'edge-app-01',
      routes: [
        { destination: 'default', gateway: '10.20.1.1', dev: 'eth0', status: 'active' },
        { destination: '10.20.1.0/24', gateway: '0.0.0.0', dev: 'eth0', scope: 'link', status: 'active' },
      ],
      pingResponses: {
        '172.16.40.10': 'Request timeout (routed to internet gateway 10.20.1.1; RFC1918 dropped upstream)',
        '10.20.1.254': '64 bytes from 10.20.1.254: icmp_seq=1 ttl=64 time=0.81 ms',
      },
    }),
    labChecks: [
      {
        id: 'check-ip-route',
        label: 'Inspected routes or traceroute in terminal',
        failureHint: 'Run `ip route` or `traceroute 172.16.40.10`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ip\s+r|traceroute|ping\s+172\.16\.40)/i),
      },
      {
        id: 'add-vpn-route',
        label: 'Added route for 172.16.40.0/24 via 10.20.1.254',
        failureHint: 'Add `172.16.40.0/24 via 10.20.1.254 dev eth0` in `/etc/network/routes.conf`.',
        verify: ({ configContent }) =>
          /172\.16\.40\.0\/24\s+via\s+10\.20\.1\.254/.test(configContent),
      },
      {
        id: 'preserve-default',
        label: 'Preserved default route via 10.20.1.1',
        failureHint: 'Do not delete `default via 10.20.1.1 dev eth0`.',
        verify: ({ configContent }) =>
          /default\s+via\s+10\.20\.1\.1/.test(configContent),
      },
    ],
  },
  {
    id: 'net-firewall-iptables',
    title: 'Host Firewall (iptables) Blocking Service & Return Traffic',
    topicTag: 'Firewalls & iptables',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'medium',
    summary:
      'An API service listening on TCP 8443 is unreachable from the internal load balancer subnet `10.20.2.0/24` because `iptables` drops port 8443 and lacks a stateful `ESTABLISHED,RELATED` rule.',
    acceptanceCriteria: [
      'Inspect listening sockets (`ss -tulpn`) and active firewall rules (`iptables -L -n`)',
      'Allow TCP 8443 strictly from load balancer subnet `10.20.2.0/24` (not `0.0.0.0/0`)',
      'Include stateful `ESTABLISHED,RELATED` ACCEPT rule before default DROP',
    ],
    promptQuestion:
      'Our internal API is listening on port 8443, but health checks from the load balancer subnet `10.20.2.0/24` time out—and outbound package downloads fail too. Explain stateful vs stateless packet filtering, then fix `/etc/iptables/rules.v4`.',
    followUpQuestions: {
      easy: [
        'What is the difference between `DROP` and `REJECT` in iptables?',
        'Why do we check `ss -tulpn` before assuming a firewall is the culprit?',
      ],
      medium: [
        'Why is the `conntrack --ctstate ESTABLISHED,RELATED` rule essential for return ephemeral ports?',
        'Why should internal API port 8443 be scoped to `10.20.2.0/24` rather than `0.0.0.0/0`?',
      ],
      hard: [
        'Walk through Netfilter hooks (PREROUTING, INPUT, FORWARD, OUTPUT, POSTROUTING) and how Docker manipulates the FORWARD chain.',
        'What happens if a firewall rule table fills up its `nf_conntrack` table under a SYN flood or high connection churn?',
      ],
    },
    keyConcepts: [
      'iptables',
      'stateful',
      'conntrack',
      'established',
      'related',
      'drop',
      'reject',
      'ephemeral port',
      'least privilege',
      'ss',
    ],
    hints: [
      'Run `ss -tulpn` and `iptables -L -n` to confirm port 8443 is listening locally but blocked by INPUT DROP.',
      'Look at `/etc/iptables/rules.v4`: there is no `-m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT` rule and port 8443 is set to `DROP`.',
      'Allow `-s 10.20.2.0/24 -p tcp --dport 8443 -j ACCEPT` and add the `ESTABLISHED,RELATED` ACCEPT rule before the final DROP.',
    ],
    referenceApproach: [
      'Run `ss -tulpn` and `iptables -L -n` to isolate the firewall drop on port 8443.',
      'Add `-A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT` for stateful return traffic.',
      'Replace the 8443 DROP with `-A INPUT -s 10.20.2.0/24 -p tcp --dport 8443 -j ACCEPT`.',
    ],
    configFilePath: '/etc/iptables/rules.v4',
    configLanguage: 'conf',
    initialConfig: `*filter
:INPUT DROP [0:0]
:FORWARD DROP [0:0]
:OUTPUT ACCEPT [0:0]
-A INPUT -i lo -j ACCEPT
-A INPUT -s 10.20.0.0/16 -p tcp --dport 22 -j ACCEPT
-A INPUT -p tcp --dport 8443 -j DROP
COMMIT
`,
    virtualFilesystem: {
      '/etc/iptables/rules.v4': `*filter\n:INPUT DROP [0:0]\n-A INPUT -i lo -j ACCEPT\n-A INPUT -s 10.20.0.0/16 -p tcp --dport 22 -j ACCEPT\n-A INPUT -p tcp --dport 8443 -j DROP\nCOMMIT\n`,
      '/var/log/syslog': `Dec 11 10:40:12 api-01 kernel: [IPTABLES-DROP] IN=eth0 SRC=10.20.2.14 DST=10.20.1.15 PROTO=TCP DPT=8443\n`,
    },
    initialState: createBaseState({
      hostname: 'api-01',
      listeningPorts: [
        'tcp   LISTEN 0 128 0.0.0.0:22    0.0.0.0:*   users:(("sshd",pid=412))',
        'tcp   LISTEN 0 511 0.0.0.0:8443  0.0.0.0:*   users:(("api-server",pid=1305))',
      ],
      firewallRules: [
        { chain: 'INPUT', protocol: 'tcp', port: '22', source: '10.20.0.0/16', target: 'ACCEPT' },
        { chain: 'INPUT', protocol: 'tcp', port: '8443', source: '0.0.0.0/0', target: 'DROP', comment: 'Blocks LB health checks' },
      ],
    }),
    labChecks: [
      {
        id: 'inspect-fw',
        label: 'Inspected iptables/ufw rules or listening sockets',
        failureHint: 'Run `iptables -L -n` or `ss -tulpn` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(iptables|ufw|ss|netstat)/i),
      },
      {
        id: 'stateful-return',
        label: 'Added stateful ESTABLISHED,RELATED ACCEPT rule',
        failureHint: 'Add `-A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT` (or `-m state --state ESTABLISHED,RELATED`).',
        verify: ({ configContent }) =>
          /ESTABLISHED,RELATED[\s\S]*ACCEPT/i.test(configContent),
      },
      {
        id: 'allow-8443-scoped',
        label: 'Allowed TCP 8443 scoped to 10.20.2.0/24',
        failureHint: 'Allow `-s 10.20.2.0/24 -p tcp --dport 8443 -j ACCEPT` and remove the 8443 DROP.',
        verify: ({ configContent }) =>
          /10\.20\.2\.0\/24.*--dport\s+8443.*ACCEPT/i.test(configContent) &&
          !/--dport\s+8443.*DROP/i.test(configContent),
      },
    ],
  },
  {
    id: 'net-tls-cert',
    title: 'TLS/HTTPS Port 443 & Certificate Chain Misconfiguration',
    topicTag: 'TLS & HTTPS Handshake',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'hard',
    summary:
      'HTTPS clients receive `SSL_ERROR_RX_RECORD_TOO_LONG` and untrusted chain warnings because Nginx listens on port 443 without `ssl`, serves a leaf-only cert instead of `fullchain.pem`, and allows deprecated TLSv1.0/1.1.',
    acceptanceCriteria: [
      'Inspect TLS errors using `curl -vk https://localhost` or logs',
      'Enable `listen 443 ssl;` and reference `/etc/ssl/certs/fullchain.pem`',
      'Restrict `ssl_protocols` strictly to `TLSv1.2 TLSv1.3`',
    ],
    promptQuestion:
      'Users hitting `https://portal.example.com` get an SSL record error and mobile clients complain about an incomplete certificate chain. Walk me through the TLS 1.3 handshake, explain intermediate chains, and harden `/etc/nginx/conf.d/tls.conf`.',
    followUpQuestions: {
      easy: [
        'Why does a browser need an intermediate certificate chain in addition to the server leaf certificate?',
        'What is SNI (Server Name Indication) and why does it matter when hosting multiple domains on one IP?',
      ],
      medium: [
        'Explain the difference between asymmetric key exchange during handshake and symmetric encryption for bulk HTTP data.',
        'How does HSTS protect users from SSL-stripping downgrade attacks?',
      ],
      hard: [
        'What is the difference between TLS 1.2 (2-RTT) and TLS 1.3 (1-RTT + Forward Secrecy mandatory), and how do you handle mTLS rotation without downtime?',
        'How would you diagnose a TLS handshake failure where `curl` works on Linux but fails on older Java or iOS clients?',
      ],
    },
    keyConcepts: [
      'tls 1.3',
      'tls 1.2',
      'handshake',
      'sni',
      'fullchain',
      'intermediate certificate',
      'private key',
      'forward secrecy',
      'hsts',
      'cipher',
    ],
    hints: [
      'Run `curl -vk https://localhost` and `cat /var/log/nginx/error.log` to see the plaintext-on-443 and chain errors.',
      'Check `/etc/nginx/conf.d/tls.conf`: `listen 443;` is missing `ssl`, `ssl_certificate` uses `leaf-only.pem`, and `TLSv1 TLSv1.1` are enabled.',
      'Update to `listen 443 ssl;`, `ssl_certificate /etc/ssl/certs/fullchain.pem;`, and `ssl_protocols TLSv1.2 TLSv1.3;`.',
    ],
    referenceApproach: [
      'Run `curl -vk https://localhost` and inspect `/var/log/nginx/error.log`.',
      'Fix `listen 443 ssl;` so Nginx speaks TLS instead of HTTP on port 443.',
      'Switch to `/etc/ssl/certs/fullchain.pem` and disable TLSv1 / TLSv1.1 leaving only `TLSv1.2 TLSv1.3`.',
    ],
    configFilePath: '/etc/nginx/conf.d/tls.conf',
    configLanguage: 'nginx',
    initialConfig: `server {
    listen 443;
    server_name portal.example.com;

    ssl_certificate     /etc/ssl/certs/leaf-only.pem;
    ssl_certificate_key /etc/ssl/private/portal.key;
    ssl_protocols       TLSv1 TLSv1.1 TLSv1.2;

    location / {
        proxy_pass http://127.0.0.1:8080;
    }
}
`,
    virtualFilesystem: {
      '/etc/nginx/conf.d/tls.conf': `server {\n    listen 443;\n    ssl_certificate /etc/ssl/certs/leaf-only.pem;\n    ssl_protocols TLSv1 TLSv1.1 TLSv1.2;\n}\n`,
      '/etc/ssl/certs/fullchain.pem': `-----BEGIN CERTIFICATE-----\n(Leaf + Intermediate CA Bundle)\n-----END CERTIFICATE-----\n`,
      '/var/log/nginx/error.log': `2026/12/11 10:48:12 [warn] plain HTTP listener on port 443 detected\n2026/12/11 10:48:19 [error] SSL_CTX_use_certificate_chain_file: incomplete chain in leaf-only.pem\n`,
    },
    initialState: createBaseState({
      hostname: 'edge-tls-01',
      curlResponses: {
        'https://localhost': 'curl: (35) error:0A00010B:SSL routines::wrong version number (HTTP spoken on port 443)',
      },
    }),
    labChecks: [
      {
        id: 'inspect-tls',
        label: 'Tested HTTPS or inspected Nginx error logs',
        failureHint: 'Run `curl -vk https://localhost` or `cat /var/log/nginx/error.log`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(curl|cat\s+\/var\/log\/nginx)/i),
      },
      {
        id: 'enable-ssl-443',
        label: 'Enabled SSL on port 443 (`listen 443 ssl`)',
        failureHint: 'Update `listen 443;` to `listen 443 ssl;`.',
        verify: ({ configContent }) => /listen\s+443\s+ssl\b/i.test(configContent),
      },
      {
        id: 'use-fullchain',
        label: 'Configured fullchain.pem certificate bundle',
        failureHint: 'Point `ssl_certificate` to `/etc/ssl/certs/fullchain.pem;`.',
        verify: ({ configContent }) =>
          /ssl_certificate\s+\/etc\/ssl\/certs\/fullchain\.pem/i.test(configContent),
      },
      {
        id: 'modern-tls-only',
        label: 'Restricted ssl_protocols to TLSv1.2 and TLSv1.3 only',
        failureHint: 'Set `ssl_protocols TLSv1.2 TLSv1.3;` and remove TLSv1 / TLSv1.1.',
        verify: ({ configContent }) =>
          /ssl_protocols\s+TLSv1\.2\s+TLSv1\.3/i.test(configContent) &&
          !/TLSv1(?:\.0|\.1)?\b(?!\.2|\.3)/.test(
            (configContent.match(/ssl_protocols[^;]+/i)?.[0] ?? '')
          ),
      },
    ],
  },
  {
    id: 'net-lb-502',
    title: 'L7 Load Balancer Health Check 503 / 502 Outage',
    topicTag: 'Load Balancers',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'hard',
    summary:
      'HAProxy marks both backend API servers DOWN, serving `503 Service Unavailable`, because its HTTP health check probes `/status` (returns 404) instead of `/healthz` and sends traffic to port `8000` instead of `8080`.',
    acceptanceCriteria: [
      'Check active backend ports (`ss -tulpn`) and test backend health endpoint (`curl`)',
      'Fix HAProxy `option httpchk GET /healthz`',
      'Correct backend server ports to `8080` so targets pass health checks',
    ],
    promptQuestion:
      'All users are hitting `503 Service Unavailable` at the L7 load balancer even though both backend Node processes are healthy locally. Explain L4 vs L7 load balancing and passive vs active health checks, then fix `/etc/haproxy/haproxy.cfg`.',
    followUpQuestions: {
      easy: [
        'What is the difference between a 502 Bad Gateway and a 503 Service Unavailable from a load balancer?',
        'Why should a health check endpoint verify lightweight readiness rather than running heavy DB migrations?',
      ],
      medium: [
        'Compare Round Robin, Least Connections, and Consistent Hashing for stateful vs stateless workloads.',
        'Why must an L7 load balancer set `X-Forwarded-For` and `X-Forwarded-Proto` headers?',
      ],
      hard: [
        'Explain how a flapping health check with aggressive `fall 1` thresholds can trigger a cascading outage under high CPU load.',
        'When would you choose an L4 NLB with DSR (Direct Server Return) over an L7 proxy?',
      ],
    },
    keyConcepts: [
      'l4',
      'l7',
      'health check',
      '502',
      '503',
      'least connections',
      'x-forwarded-for',
      'connection draining',
      'upstream',
      'readiness',
    ],
    hints: [
      'Run `ss -tulpn` and `curl -i http://127.0.0.1:8080/healthz` to discover the real backend port and health path.',
      'Inspect `/etc/haproxy/haproxy.cfg` — look at `option httpchk` and the `server app1/app2` ports.',
      'Update health check to `GET /healthz` and change backend ports from `8000` to `8080`.',
    ],
    referenceApproach: [
      'Run `ss -tulpn` to confirm backend APIs listen on port `8080`, not `8000`.',
      'Test `curl http://127.0.0.1:8080/healthz` to verify 200 OK.',
      'Fix `/etc/haproxy/haproxy.cfg` with `option httpchk GET /healthz` and server ports `8080`.',
    ],
    configFilePath: '/etc/haproxy/haproxy.cfg',
    configLanguage: 'conf',
    initialConfig: `frontend http_front
    bind *:80
    default_backend api_pool

backend api_pool
    balance leastconn
    option httpchk GET /status
    http-check expect status 200
    server api1 10.20.4.11:8000 check fall 3 rise 2
    server api2 10.20.4.12:8000 check fall 3 rise 2
`,
    virtualFilesystem: {
      '/etc/haproxy/haproxy.cfg': `backend api_pool\n  option httpchk GET /status\n  server api1 10.20.4.11:8000 check\n`,
      '/var/log/haproxy.log': `Dec 11 10:55:02 lb-01 haproxy[602]: Server api_pool/api1 is DOWN, reason: Layer4 connection problem (Connection refused on :8000)\nDec 11 10:55:04 lb-01 haproxy[602]: backend api_pool has no server available! Returning 503.\n`,
    },
    initialState: createBaseState({
      hostname: 'lb-01',
      curlResponses: {
        'http://127.0.0.1:8080/healthz': 'HTTP/1.1 200 OK\n\n{"status":"healthy"}',
        'http://127.0.0.1:8080/status': 'HTTP/1.1 404 Not Found\n\nRoute /status not found',
        'http://localhost': 'HTTP/1.1 503 Service Unavailable\n\nNo server is available to handle this request.',
      },
    }),
    labChecks: [
      {
        id: 'inspect-lb',
        label: 'Verified backend port or health endpoint in terminal',
        failureHint: 'Run `ss -tulpn`, `curl http://127.0.0.1:8080/healthz`, or `cat /var/log/haproxy.log`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ss|curl|cat\s+\/var\/log\/haproxy)/i),
      },
      {
        id: 'fix-health-path',
        label: 'Updated health check path to /healthz',
        failureHint: 'Change `option httpchk GET /status` to `option httpchk GET /healthz`.',
        verify: ({ configContent }) => /httpchk\s+GET\s+\/healthz/i.test(configContent),
      },
      {
        id: 'fix-backend-ports',
        label: 'Corrected both backend server ports to 8080',
        failureHint: 'Change `10.20.4.11:8000` and `10.20.4.12:8000` to port `8080`.',
        verify: ({ configContent }) =>
          /10\.20\.4\.11:8080/.test(configContent) &&
          /10\.20\.4\.12:8080/.test(configContent) &&
          !/:8000\b/.test(configContent),
      },
    ],
  },
];
