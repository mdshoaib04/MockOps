import type { LabScenario } from '../../types/interview';
import { createBaseState, parseJsonSafe, ranCommand } from './helpers';

export const BEGINNER_SCENARIOS: LabScenario[] = [
  {
    id: 'beg-net-ip-dns',
    title: 'IP Addresses & DNS Basics ("House Address & Phonebook")',
    topicTag: 'Networking Basics',
    domain: 'networking',
    cloudProvider: 'none',
    difficulty: 'beginner',
    summary:
      'Learn what an IP address and DNS do in plain English, run `ping` and `cat`, and add one simple entry to `/etc/hosts` so `shop.local` points to `10.0.0.10`.',
    simpleConceptNote: {
      title: 'IP = House Address · DNS = Phonebook',
      analogy:
        'Think of every computer on a network like a house with a unique street number (its IP address, like 10.0.0.10). Because humans forget numbers, DNS (and your local /etc/hosts file) acts like a phonebook that translates an easy name like "shop.local" into its IP address.',
      keyTakeaway:
        'When a website name cannot be found, check the phonebook (/etc/hosts or DNS) and test reachability with ping.',
    },
    acceptanceCriteria: [
      'Run `ping 10.0.0.10` or `cat /etc/hosts` in the terminal',
      'Add one line `10.0.0.10 shop.local` in `/etc/hosts` using the Config Editor',
    ],
    promptQuestion:
      'Welcome! Read the Simple Concept Note on the right first. In your own everyday words, how would you explain the difference between an IP address and DNS to a friend? Then check `/etc/hosts` and map `shop.local` to `10.0.0.10`.',
    followUpQuestions: {
      beginner: [
        'If `ping 10.0.0.10` works but typing `shop.local` fails, which part is broken—the network wire or the phonebook (DNS)?',
        'Why do we prefer typing website names instead of memorizing IP numbers?',
      ],
      easy: [
        'What does the `ping` command verify?',
        'What is the role of `/etc/hosts` compared to a DNS server?',
      ],
      medium: [
        'How does a browser resolve a domain name step by step?',
      ],
      hard: [
        'Explain DNS caching and TTL propagation.',
      ],
    },
    keyConcepts: [
      'ip address',
      'dns',
      'phonebook',
      'name',
      'address',
      'ping',
      'hosts',
      'translate',
      'server',
    ],
    hints: [
      'Step 1: In the Terminal tab, click or type `cat /etc/hosts` and `ping 10.0.0.10` to see the current file.',
      'Step 2: Switch to the Config Editor tab—you will see `/etc/hosts` with only `127.0.0.1 localhost`.',
      'Step 3: Add a new line at the bottom: `10.0.0.10 shop.local`, then click Run Lab Checks!',
    ],
    referenceApproach: [
      'Run `cat /etc/hosts` and `ping 10.0.0.10` in the terminal.',
      'Open the Config Editor tab and add `10.0.0.10 shop.local` on a new line.',
      'Click "Run Lab Checks" to see 2/2 checks turn green.',
    ],
    configFilePath: '/etc/hosts',
    configLanguage: 'conf',
    initialConfig: `# Local phonebook mapping names to IP addresses
127.0.0.1 localhost
# Add shop.local below:
`,
    virtualFilesystem: {
      '/etc/hosts': `127.0.0.1 localhost\n`,
    },
    initialState: createBaseState({
      hostname: 'beginner-pc',
      pingResponses: {
        '10.0.0.10':
          '64 bytes from 10.0.0.10: icmp_seq=1 ttl=64 time=0.51 ms\nGreat! The server at 10.0.0.10 is alive and reachable.',
      },
    }),
    labChecks: [
      {
        id: 'beg-net-cmd',
        label: 'Ran ping or cat /etc/hosts in the terminal',
        failureHint: 'Type `cat /etc/hosts` or `ping 10.0.0.10` in the Terminal tab.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ping|cat|ls|pwd)/i),
      },
      {
        id: 'beg-net-hosts',
        label: 'Mapped 10.0.0.10 to shop.local in /etc/hosts',
        failureHint: 'Add the line `10.0.0.10 shop.local` in the Config Editor tab.',
        verify: ({ configContent }) =>
          /10\.0\.0\.10\s+shop\.local\b/i.test(configContent),
      },
    ],
  },
  {
    id: 'beg-aws-sg-guard',
    title: 'AWS Security Group Basics ("The Building Security Guard")',
    topicTag: 'AWS Basics',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'beginner',
    summary:
      'Learn how an AWS Security Group acts like a front-door security guard for your cloud server, inspect the file with `ls` / `cat`, and flip one setting to let website visitors enter on port 443.',
    simpleConceptNote: {
      title: 'Firewall / Security Group = Building Security Guard',
      analogy:
        'Imagine your AWS server is an office inside a building. A Security Group is the security guard at the entrance holding a guest list: visitors on approved doors (like HTTPS port 443) are allowed in, while everyone else is politely blocked by default.',
      keyTakeaway:
        'Only open the specific doors (ports) your website actually needs—never leave every door unlocked.',
    },
    acceptanceCriteria: [
      'Run `ls` or `cat /infra/aws-guard.json` in the terminal',
      'Change `"allowHttpsPort443": false` to `true` while keeping `"allowAllPorts": false`',
    ],
    promptQuestion:
      'Read the Simple Concept Note first. In simple words, why does a cloud server need a Security Group (firewall), and why shouldn’t we open every port to everyone? Then update `/infra/aws-guard.json` to allow HTTPS port 443 safely.',
    followUpQuestions: {
      beginner: [
        'Which port number is normally used for secure HTTPS websites—80 or 443?',
        'Why is keeping `allowAllPorts` set to `false` safer for a company website?',
      ],
      easy: [
        'What is the default inbound behavior of a brand-new AWS Security Group?',
      ],
      medium: [
        'Compare stateful Security Groups with stateless NACLs.',
      ],
      hard: [
        'How would you scope database Security Groups across tiers?',
      ],
    },
    keyConcepts: [
      'security guard',
      'firewall',
      'security group',
      'port',
      '443',
      'https',
      'block',
      'allow',
      'safe',
    ],
    hints: [
      'Step 1: Type `ls` or `cat /infra/aws-guard.json` in the Terminal tab to inspect the guest list.',
      'Step 2: Open the Config Editor tab and look for `"allowHttpsPort443": false`.',
      'Step 3: Change `false` to `true` on `allowHttpsPort443`, keep `allowAllPorts` as `false`, and click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `cat /infra/aws-guard.json` in the terminal.',
      'In Config Editor, set `"allowHttpsPort443": true` and keep `"allowAllPorts": false`.',
      'Click "Run Lab Checks" to verify.',
    ],
    configFilePath: '/infra/aws-guard.json',
    configLanguage: 'json',
    initialConfig: `{
  "serverName": "my-first-aws-website",
  "allowHttpsPort443": false,
  "allowAllPorts": false
}
`,
    virtualFilesystem: {
      '/infra/aws-guard.json': `{"serverName":"my-first-aws-website","allowHttpsPort443":false,"allowAllPorts":false}\n`,
    },
    initialState: createBaseState({
      hostname: 'aws-beginner',
      cloud: {
        awsSecurityGroups:
          'Security Group: sg-my-first-site\n  HTTPS Port 443: BLOCKED (needs allowHttpsPort443: true)\n  All Other Ports: BLOCKED (safe!)',
      },
    }),
    labChecks: [
      {
        id: 'beg-aws-cmd',
        label: 'Checked files or AWS status in the terminal',
        failureHint: 'Type `ls`, `cat /infra/aws-guard.json`, or `aws ec2 describe-security-groups` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ls|cat|pwd|aws)/i),
      },
      {
        id: 'beg-aws-443',
        label: 'Allowed HTTPS port 443 while keeping allowAllPorts false',
        failureHint: 'Set `"allowHttpsPort443": true` and keep `"allowAllPorts": false` in `/infra/aws-guard.json`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return (
            parsed?.allowHttpsPort443 === true && parsed?.allowAllPorts === false
          );
        },
      },
    ],
  },
  {
    id: 'beg-azure-vnet-rooms',
    title: 'Azure VNet & Subnets ("Private Rooms in a Building")',
    topicTag: 'Azure Basics',
    domain: 'cloud',
    cloudProvider: 'azure',
    difficulty: 'beginner',
    summary:
      'Understand Virtual Networks (VNets) and Public vs Private Subnets with a simple building analogy, inspect `/infra/azure-rooms.json`, and move the database into a private room.',
    simpleConceptNote: {
      title: 'VNet / VPC = Office Building · Subnets = Public Lobby vs Private Vault',
      analogy:
        'A Cloud Virtual Network (Azure VNet or AWS VPC) is your private office building in the cloud. A Public Subnet is the reception lobby where visitors can walk in, while a Private Subnet is the locked back room where sensitive databases stay hidden from the public internet.',
      keyTakeaway:
        'Websites can sit in public-facing zones, but customer databases should always stay in a Private Subnet.',
    },
    acceptanceCriteria: [
      'Run `pwd` or `cat /infra/azure-rooms.json` in the terminal',
      'Move database subnet to `"private"` and set `"databasePublicIp": false`',
    ],
    promptQuestion:
      'Read the Simple Concept Note first. Why should a company put its website reception in a public subnet, but keep its customer database in a private subnet? Then fix `/infra/azure-rooms.json`.',
    followUpQuestions: {
      beginner: [
        'In our building analogy, which room should hold customer passwords and orders—the lobby or the locked back room?',
        'What is the name of Microsoft Azure’s private cloud network?',
      ],
      easy: [
        'How does a web server talk to a database inside the same VNet without exposing the database publicly?',
      ],
      medium: [
        'Explain Azure Private Endpoints vs Service Endpoints.',
      ],
      hard: [
        'Design hub-and-spoke VNet segmentation across environments.',
      ],
    },
    keyConcepts: [
      'vnet',
      'vpc',
      'subnet',
      'public',
      'private',
      'database',
      'hidden',
      'lobby',
      'security',
    ],
    hints: [
      'Step 1: Type `cat /infra/azure-rooms.json` in the Terminal tab to inspect where the database currently lives.',
      'Step 2: Open Config Editor—currently `"databaseSubnet"` is `"public"` and `"databasePublicIp"` is `true`.',
      'Step 3: Change `"databaseSubnet"` to `"private"` and `"databasePublicIp"` to `false`, then click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `cat /infra/azure-rooms.json` in the terminal.',
      'Set `"databaseSubnet": "private"` and `"databasePublicIp": false`.',
      'Click "Run Lab Checks" to confirm.',
    ],
    configFilePath: '/infra/azure-rooms.json',
    configLanguage: 'json',
    initialConfig: `{
  "vnetName": "company-building-vnet",
  "websiteSubnet": "public",
  "databaseSubnet": "public",
  "databasePublicIp": true
}
`,
    virtualFilesystem: {
      '/infra/azure-rooms.json': `{"vnetName":"company-building-vnet","databaseSubnet":"public","databasePublicIp":true}\n`,
    },
    initialState: createBaseState({ hostname: 'azure-beginner' }),
    labChecks: [
      {
        id: 'beg-az-cmd',
        label: 'Explored workspace with pwd, ls, or cat in terminal',
        failureHint: 'Type `pwd` or `cat /infra/azure-rooms.json` in the Terminal tab.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(pwd|ls|cat|az)/i),
      },
      {
        id: 'beg-az-private-db',
        label: 'Placed database in private subnet with databasePublicIp: false',
        failureHint: 'Set `"databaseSubnet": "private"` and `"databasePublicIp": false`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return (
            parsed?.databaseSubnet === 'private' &&
            parsed?.databasePublicIp === false
          );
        },
      },
    ],
  },
  {
    id: 'beg-gcp-storage-lock',
    title: 'GCP Cloud Storage Basics ("Locking Your Digital Locker")',
    topicTag: 'GCP Basics',
    domain: 'cloud',
    cloudProvider: 'gcp',
    difficulty: 'beginner',
    summary:
      'Learn what Cloud Storage buckets are and why private customer files should never be left public. Inspect `/infra/gcp-bucket.json` and lock public read access in 1 line.',
    simpleConceptNote: {
      title: 'Cloud Storage Bucket = A Digital Locker Room',
      analogy:
        'Cloud Storage (like Google Cloud Storage or AWS S3) is like a giant locker for files—images, invoices, and backups. Marking a locker "public" means anyone on the internet can peek inside; locking it private ensures only authorized people and apps can read those files.',
      keyTakeaway:
        'Only make buckets public for public website images—never for private bills, IDs, or backups.',
    },
    acceptanceCriteria: [
      'Run `ls` or `cat /infra/gcp-bucket.json` in the terminal',
      'Change `"publicRead": true` to `false` to lock the customer invoice bucket',
    ],
    promptQuestion:
      'Read the Simple Concept Note first. Explain in plain English when a Cloud Storage bucket should be private versus public, and fix `/infra/gcp-bucket.json` so customer invoices stay private.',
    followUpQuestions: {
      beginner: [
        'Give one example of a file that is fine to be public, and one file that must always stay private.',
        'What is a simple way to protect stored files even further (like turning on encryption)?',
      ],
      easy: [
        'How does IAM control who can download objects from a private GCS bucket?',
      ],
      medium: [
        'How do Signed URLs grant temporary access to a private object?',
      ],
      hard: [
        'Compare Uniform Bucket-Level Access with legacy object ACLs.',
      ],
    },
    keyConcepts: [
      'bucket',
      'storage',
      'private',
      'public',
      'locker',
      'invoices',
      'encryption',
      'access',
    ],
    hints: [
      'Step 1: Run `cat /infra/gcp-bucket.json` in the Terminal tab.',
      'Step 2: Open Config Editor and spot `"publicRead": true`.',
      'Step 3: Change `"publicRead": true` to `"publicRead": false` and click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `cat /infra/gcp-bucket.json` in the terminal.',
      'Change `"publicRead"` from `true` to `false`.',
      'Click "Run Lab Checks" to verify.',
    ],
    configFilePath: '/infra/gcp-bucket.json',
    configLanguage: 'json',
    initialConfig: `{
  "bucketName": "customer-invoices-bucket",
  "provider": "gcp",
  "publicRead": true,
  "encryptionEnabled": true
}
`,
    virtualFilesystem: {
      '/infra/gcp-bucket.json': `{"bucketName":"customer-invoices-bucket","publicRead":true}\n`,
    },
    initialState: createBaseState({ hostname: 'gcp-beginner' }),
    labChecks: [
      {
        id: 'beg-gcp-cmd',
        label: 'Inspected bucket file in terminal',
        failureHint: 'Type `ls` or `cat /infra/gcp-bucket.json` in the Terminal tab.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ls|cat|pwd|gcloud)/i),
      },
      {
        id: 'beg-gcp-lock',
        label: 'Disabled publicRead on customer invoices bucket',
        failureHint: 'Change `"publicRead": true` to `"publicRead": false`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return parsed?.publicRead === false;
        },
      },
    ],
  },
  {
    id: 'beg-gen-cloud-backup',
    title: 'Cloud Backups & Availability ("Spare Key in Another City")',
    topicTag: 'Cloud Fundamentals',
    domain: 'cloud',
    cloudProvider: 'general',
    difficulty: 'beginner',
    summary:
      'Learn why cloud teams keep backups and run more than one server copy so a single hardware failure never takes a business offline. Enable daily backups and 2 server copies in `/infra/backup-plan.yaml`.',
    simpleConceptNote: {
      title: 'Redundancy & Backups = Carrying a Spare Key',
      analogy:
        'If you only have one laptop and it spills coffee, all your photos are gone. Cloud High Availability means running at least 2 servers in separate rooms (Availability Zones) and saving automatic daily backups so your app stays online even if one machine breaks.',
      keyTakeaway:
        'Never rely on 1 server or 0 backups for an important app.',
    },
    acceptanceCriteria: [
      'Run `cat /infra/backup-plan.yaml` in the terminal',
      'Set `serverCopies: 2` (or higher) and `dailyBackup: true`',
    ],
    promptQuestion:
      'Read the Simple Concept Note first. In simple words, why do companies pay for the Cloud instead of running everything on one single computer in their office? Then fix `/infra/backup-plan.yaml`.',
    followUpQuestions: {
      beginner: [
        'If one server crashes while 2 copies are running, what happens to customers visiting the site?',
        'Why is having automatic daily backups helpful if someone accidentally deletes data?',
      ],
      easy: [
        'What is the difference between a Cloud Region and an Availability Zone?',
      ],
      medium: [
        'Define RPO and RTO in simple terms.',
      ],
      hard: [
        'Compare active-active vs pilot-light disaster recovery.',
      ],
    },
    keyConcepts: [
      'cloud',
      'backup',
      'availability',
      'spare',
      'two servers',
      'copies',
      'crash',
      'region',
      'zone',
    ],
    hints: [
      'Step 1: Type `cat /infra/backup-plan.yaml` in the Terminal tab.',
      'Step 2: Switch to Config Editor and check `serverCopies` and `dailyBackup`.',
      'Step 3: Change `serverCopies: 1` to `serverCopies: 2` and `dailyBackup: false` to `dailyBackup: true`.',
    ],
    referenceApproach: [
      'Inspect `/infra/backup-plan.yaml` via `cat`.',
      'Update `serverCopies: 2` and `dailyBackup: true`.',
      'Click "Run Lab Checks".',
    ],
    configFilePath: '/infra/backup-plan.yaml',
    configLanguage: 'yaml',
    initialConfig: `appName: beginner-store
serverCopies: 1
dailyBackup: false
`,
    virtualFilesystem: {
      '/infra/backup-plan.yaml': `appName: beginner-store\nserverCopies: 1\ndailyBackup: false\n`,
    },
    initialState: createBaseState({ hostname: 'cloud-beginner' }),
    labChecks: [
      {
        id: 'beg-gen-cmd',
        label: 'Viewed /infra/backup-plan.yaml in terminal',
        failureHint: 'Type `cat /infra/backup-plan.yaml` or `ls` in the Terminal tab.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(cat|ls|pwd)/i),
      },
      {
        id: 'beg-gen-ha',
        label: 'Enabled at least 2 serverCopies and dailyBackup: true',
        failureHint: 'Set `serverCopies: 2` (or more) and `dailyBackup: true`.',
        verify: ({ configContent }) => {
          const copies = configContent.match(/serverCopies:\s*(\d+)/);
          return (
            (copies ? Number(copies[1]) >= 2 : false) &&
            /dailyBackup:\s*true/i.test(configContent)
          );
        },
      },
    ],
  },
  {
    id: 'beg-devops-docker-lunchbox',
    title: 'Linux & Docker Basics ("The Packed Lunchbox")',
    topicTag: 'DevOps Basics',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'beginner',
    summary:
      'Try your first Linux commands (`pwd`, `ls`, `curl`), learn why Docker containers work like a sealed packed lunchbox, and fix one line (`PORT=8080`) in `/app/app.env`.',
    simpleConceptNote: {
      title: 'Docker Container = A Packed Lunchbox',
      analogy:
        'Ever hear a developer say "it worked on my laptop, why did it break on the server?" A Docker container is like a sealed lunchbox that packs the app together with its exact ingredients and utensils so it runs the exact same way on every computer.',
      keyTakeaway:
        'Containers make software predictable across laptops, test servers, and the cloud.',
    },
    acceptanceCriteria: [
      'Run `pwd`, `ls`, or `curl http://127.0.0.1:8080/healthz` in the terminal',
      'Update `PORT=3000` to `PORT=8080` in `/app/app.env`',
    ],
    promptQuestion:
      'Read the Simple Concept Note first. How would you explain what a Docker container solves in plain English? Then test the terminal with `pwd` and `curl`, and fix `PORT=8080` in `/app/app.env`.',
    followUpQuestions: {
      beginner: [
        'What does the Linux command `pwd` tell you, and what does `ls` show?',
        'Why do DevOps teams love containers when moving an app from a developer’s laptop to production?',
      ],
      easy: [
        'What is the difference between a Docker Image (recipe) and a Docker Container (running meal)?',
      ],
      medium: [
        'Why do containers start much faster than traditional Virtual Machines?',
      ],
      hard: [
        'Explain Linux namespaces and cgroups.',
      ],
    },
    keyConcepts: [
      'docker',
      'container',
      'lunchbox',
      'laptop',
      'same way',
      'linux',
      'pwd',
      'ls',
      'port',
      '8080',
    ],
    hints: [
      'Step 1: In Terminal, try `pwd`, `ls`, and `curl http://127.0.0.1:8080/healthz` to see the app respond!',
      'Step 2: Open Config Editor—`/app/app.env` currently says `PORT=3000`.',
      'Step 3: Change `PORT=3000` to `PORT=8080` and click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `pwd`, `ls`, and `curl http://127.0.0.1:8080/healthz` in the terminal.',
      'Open `/app/app.env` in the Config Editor and change `PORT=3000` to `PORT=8080`.',
      'Click "Run Lab Checks" to finish your first DevOps lab!',
    ],
    configFilePath: '/app/app.env',
    configLanguage: 'conf',
    initialConfig: `# App settings inside our Docker container
APP_NAME=hello-mockops
PORT=3000
`,
    virtualFilesystem: {
      '/app/app.env': `APP_NAME=hello-mockops\nPORT=3000\n`,
    },
    initialState: createBaseState({
      hostname: 'linux-beginner',
      cwd: '/app',
      curlResponses: {
        'http://127.0.0.1:8080/healthz':
          'HTTP/1.1 200 OK\n\n{"status":"ok","message":"Hello from your first Linux + Docker lab!"}',
      },
    }),
    labChecks: [
      {
        id: 'beg-devops-cmd',
        label: 'Tried basic Linux command (pwd, ls, cat, or curl) in terminal',
        failureHint: 'Type `pwd`, `ls`, or `curl http://127.0.0.1:8080/healthz` in Terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(pwd|ls|cat|curl|docker)/i),
      },
      {
        id: 'beg-devops-port',
        label: 'Updated PORT to 8080 in /app/app.env',
        failureHint: 'Change `PORT=3000` to `PORT=8080` in the Config Editor.',
        verify: ({ configContent }) => /^PORT=8080\b/m.test(configContent),
      },
    ],
  },
];
