import type { LabScenario } from '../../types/interview';
import { createBaseState, ranCommand } from './helpers';

export const DEVOPS_SCENARIOS: LabScenario[] = [
  {
    id: 'devops-nginx-502',
    title: 'Nginx Reverse Proxy 502 Bad Gateway Fix',
    topicTag: 'Nginx Reverse Proxy',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'easy',
    summary:
      'Nginx returns `502 Bad Gateway` for all API requests because `proxy_pass` points to `127.0.0.1:3000` while the Node backend actually listens on `127.0.0.1:8080`, and forwarded client headers are missing.',
    acceptanceCriteria: [
      'Inspect listening ports (`ss -tulpn`) and Nginx error logs',
      'Update `proxy_pass` to `http://127.0.0.1:8080`',
      'Forward `Host` and `X-Forwarded-For` proxy headers',
    ],
    promptQuestion:
      'Users are seeing `502 Bad Gateway` from Nginx right after a backend release. Walk me through your systematic Linux debugging checklist for a 502 error, then inspect and fix `/etc/nginx/conf.d/app.conf`.',
    followUpQuestions: {
      easy: [
        'Which command lets you validate Nginx config syntax before reloading without dropping connections?',
        'What is the difference between `systemctl reload nginx` and `systemctl restart nginx`?',
      ],
      medium: [
        'Why do upstream apps need `X-Forwarded-For` and `X-Forwarded-Proto` behind Nginx?',
        'What causes `504 Gateway Timeout` in Nginx and which directive controls upstream read timeouts?',
      ],
      hard: [
        'Explain Nginx worker_processes, worker_connections, epoll event loop, and file descriptor limits (`ulimit -n`).',
        'How do you configure upstream keepalive connections to prevent ephemeral port exhaustion between Nginx and backend pods?',
      ],
    },
    keyConcepts: [
      '502 bad gateway',
      'proxy_pass',
      'ss -tulpn',
      'nginx -t',
      'reload',
      'x-forwarded-for',
      'host header',
      'upstream',
      '504 timeout',
      'keepalive',
    ],
    hints: [
      'Run `ss -tulpn` and `cat /var/log/nginx/error.log` to see which port the backend actually binds to.',
      'In `/etc/nginx/conf.d/app.conf`, update `proxy_pass http://127.0.0.1:3000;` to port `8080`.',
      'Add `proxy_set_header Host $host;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.',
    ],
    referenceApproach: [
      'Run `ss -tulpn` to confirm Node listens on `127.0.0.1:8080`.',
      'Update `proxy_pass http://127.0.0.1:8080;`.',
      'Add `proxy_set_header Host $host;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.',
    ],
    configFilePath: '/etc/nginx/conf.d/app.conf',
    configLanguage: 'nginx',
    initialConfig: `server {
    listen 80;
    server_name api.internal.local;

    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
`,
    virtualFilesystem: {
      '/etc/nginx/conf.d/app.conf': `server {\n    listen 80;\n    location / {\n        proxy_pass http://127.0.0.1:3000;\n    }\n}\n`,
      '/var/log/nginx/error.log': `2026/12/11 11:02:14 [error] connect() failed (111: Connection refused) while connecting to upstream, upstream: "http://127.0.0.1:3000/"\n`,
    },
    initialState: createBaseState({
      hostname: 'web-proxy-01',
      curlResponses: {
        'http://localhost': 'HTTP/1.1 502 Bad Gateway\nServer: nginx/1.24.0',
        'http://127.0.0.1:8080/healthz': 'HTTP/1.1 200 OK\n\n{"status":"ok","port":8080}',
      },
    }),
    labChecks: [
      {
        id: 'nginx-debug',
        label: 'Checked listening ports or Nginx error log in terminal',
        failureHint: 'Run `ss -tulpn` or `cat /var/log/nginx/error.log`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(ss|netstat|cat\s+\/var\/log\/nginx|curl)/i),
      },
      {
        id: 'nginx-proxy-port',
        label: 'Fixed proxy_pass upstream to http://127.0.0.1:8080',
        failureHint: 'Update `proxy_pass` from port `3000` to `8080`.',
        verify: ({ configContent }) =>
          /proxy_pass\s+http:\/\/127\.0\.0\.1:8080/i.test(configContent),
      },
      {
        id: 'nginx-headers',
        label: 'Added Host and X-Forwarded-For proxy headers',
        failureHint: 'Add `proxy_set_header Host $host;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.',
        verify: ({ configContent }) =>
          /proxy_set_header\s+Host\s+/i.test(configContent) &&
          /proxy_set_header\s+X-Forwarded-For\s+/i.test(configContent),
      },
    ],
  },
  {
    id: 'devops-dockerfile-sec',
    title: 'Dockerfile Security, Pinning & Layer Optimization',
    topicTag: 'Docker & Containers',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'easy',
    summary:
      'Production container image fails security scanning: it uses unpinned `node:latest`, runs as `root`, copies `node_modules` inefficiently before `npm ci`, and lacks an `EXPOSE 8080` + exec-form `CMD`.',
    acceptanceCriteria: [
      'Pin base image to a specific minor/LTS tag (e.g., `node:22-alpine`), never `:latest`',
      'Copy `package*.json` and install before copying full app source for layer caching',
      'Drop privileges with a non-root `USER` (e.g., `USER node`) and use exec-form `CMD ["node", "server.js"]`',
    ],
    promptQuestion:
      'Our container scanner rejected this Dockerfile for high CVEs and root execution, and CI builds take 9 minutes every commit. Explain Docker layer caching, multi-stage builds, and container hardening, then fix `/app/Dockerfile`.',
    followUpQuestions: {
      easy: [
        'Why is `node:latest` dangerous in reproducible CI/CD pipelines?',
        'Why should `COPY package*.json ./` come before `COPY . .`?',
      ],
      medium: [
        'Why is exec-form `CMD ["node", "server.js"]` preferred over shell-form `CMD node server.js` for SIGTERM handling?',
        'How do multi-stage builds shrink image size and attack surface?',
      ],
      hard: [
        'Explain Linux namespaces (PID, NET, MNT) and cgroups that isolate containers under the hood.',
        'What additional hardening does a read-only root filesystem (`readOnlyRootFilesystem`) and dropping `ALL` Linux capabilities provide?',
      ],
    },
    keyConcepts: [
      'pin tag',
      'alpine',
      'layer cache',
      'non-root',
      'user',
      'exec form',
      'sigterm',
      'pid 1',
      'multi-stage',
      'namespaces',
      'cgroups',
    ],
    hints: [
      'Run `docker ps` or `cat /app/Dockerfile` to inspect the image and container warnings.',
      'Pin `FROM node:22-alpine`, copy `package*.json` before `COPY . .`, and add `EXPOSE 8080`.',
      'Switch to `USER node` and use JSON exec-form `CMD ["node", "server.js"]`.',
    ],
    referenceApproach: [
      'Replace `FROM node:latest` with `FROM node:22-alpine` (or `node:20-alpine`).',
      'Copy `package*.json`, run `npm ci --omit=dev`, then `COPY . .`.',
      'Add `USER node`, `EXPOSE 8080`, and `CMD ["node", "server.js"]`.',
    ],
    configFilePath: '/app/Dockerfile',
    configLanguage: 'dockerfile',
    initialConfig: `FROM node:latest
WORKDIR /app
COPY . .
RUN npm install
CMD node server.js
`,
    virtualFilesystem: {
      '/app/Dockerfile': `FROM node:latest\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD node server.js\n`,
    },
    initialState: createBaseState({
      hostname: 'ci-runner-01',
      containers: [
        {
          id: 'c8f21a904e11',
          name: 'api-prod',
          image: 'acme/api:latest',
          status: 'Up 4 minutes (WARNING: running as UID 0 root)',
          ports: '0.0.0.0:8080->8080/tcp',
          logs: ['[WARN] Container process running as root (UID 0)', '[INFO] Server listening on :8080'],
        },
      ],
    }),
    labChecks: [
      {
        id: 'docker-inspect-cli',
        label: 'Inspected container or Dockerfile in terminal',
        failureHint: 'Run `docker ps`, `docker logs api-prod`, or `cat /app/Dockerfile`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(docker|cat\s+\/app\/Dockerfile)/i),
      },
      {
        id: 'pinned-image',
        label: 'Pinned base image away from :latest',
        failureHint: 'Replace `FROM node:latest` with a pinned tag like `FROM node:22-alpine`.',
        verify: ({ configContent }) =>
          /^FROM\s+node:[0-9]/im.test(configContent) && !/:latest\b/i.test(configContent),
      },
      {
        id: 'non-root-user',
        label: 'Configured non-root USER instruction',
        failureHint: 'Add `USER node` (or another non-root user) before `CMD`.',
        verify: ({ configContent }) =>
          /^USER\s+(?!root\b|0\b)\S+/im.test(configContent),
      },
      {
        id: 'exec-cmd-and-expose',
        label: 'Used exec-form CMD and EXPOSE 8080',
        failureHint: 'Add `EXPOSE 8080` and `CMD ["node", "server.js"]`.',
        verify: ({ configContent }) =>
          /^EXPOSE\s+8080/im.test(configContent) &&
          /^CMD\s+\["node",\s*"server\.js"\]/im.test(configContent),
      },
    ],
  },
  {
    id: 'devops-k8s-deployment',
    title: 'Kubernetes CrashLoopBackOff, Probes & Resource Limits',
    topicTag: 'Kubernetes Workloads',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'medium',
    summary:
      'Pod `checkout-api` is stuck in `CrashLoopBackOff` / `OOMKilled`: it uses `:latest`, defines no memory/CPU requests & limits, probes the wrong port `9000` instead of `8080`, and runs with `replicas: 1`.',
    acceptanceCriteria: [
      'Inspect pod status/events with `kubectl get pods` and `kubectl describe pod`',
      'Pin image tag (no `:latest`), set `containerPort: 8080`, and fix `readinessProbe` / `livenessProbe` port to `8080`',
      'Define `resources.requests` and `resources.limits` (CPU & memory)',
    ],
    promptQuestion:
      'Production pods for `checkout-api` are cycling in CrashLoopBackOff and being killed by kubelet. Walk me through debugging CrashLoopBackOff vs OOMKilled in Kubernetes, then fix `/infra/k8s-deployment.yaml`.',
    followUpQuestions: {
      easy: [
        'Which two `kubectl` commands do you run first when a pod enters `CrashLoopBackOff`?',
        'What happens when a container exceeds its memory `limits` vs its CPU `limits`?',
      ],
      medium: [
        'Explain Kubernetes QoS classes (`Guaranteed`, `Burstable`, `BestEffort`) and eviction order under node memory pressure.',
        'Why can an overly aggressive `livenessProbe` make a slow startup outage worse?',
      ],
      hard: [
        'Walk through what happens inside kube-apiserver, etcd, kube-scheduler, and kubelet from `kubectl apply` to a Running container.',
        'How do `startupProbe`, `topologySpreadConstraints`, and HPA metrics prevent cascading restarts during traffic bursts?',
      ],
    },
    keyConcepts: [
      'crashloopbackoff',
      'oomkilled',
      'kubectl describe',
      'kubectl logs',
      'readinessprobe',
      'livenessprobe',
      'requests',
      'limits',
      'qos',
      'kubelet',
    ],
    hints: [
      'Run `kubectl get pods` and `kubectl describe pod checkout-api` to inspect the probe failure and OOMKilled reason.',
      'In `/infra/k8s-deployment.yaml`, pin the image (e.g., `acme/checkout:1.4.2`), fix probe port to `8080`, and raise `replicas: 2`.',
      'Add `resources:` with both `requests:` and `limits:` for `cpu` and `memory`.',
    ],
    referenceApproach: [
      'Run `kubectl get pods` and `kubectl describe pod checkout-api` to spot probe port 9000 mismatch.',
      'Pin image away from `:latest`, set probe ports to `8080`, and set `replicas: 2`.',
      'Add `resources.requests` and `resources.limits` (CPU and memory).',
    ],
    configFilePath: '/infra/k8s-deployment.yaml',
    configLanguage: 'yaml',
    initialConfig: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: checkout-api
  template:
    metadata:
      labels:
        app: checkout-api
    spec:
      containers:
        - name: api
          image: acme/checkout:latest
          ports:
            - containerPort: 8080
          readinessProbe:
            httpGet:
              path: /healthz
              port: 9000
          livenessProbe:
            httpGet:
              path: /healthz
              port: 9000
`,
    virtualFilesystem: {
      '/infra/k8s-deployment.yaml': `kind: Deployment\nmetadata:\n  name: checkout-api\nspec:\n  replicas: 1\n`,
    },
    initialState: createBaseState({
      hostname: 'k8s-control-01',
      pods: [
        {
          name: 'checkout-api-7f8d9-q4x1m',
          namespace: 'default',
          ready: '0/1',
          status: 'CrashLoopBackOff',
          restarts: 6,
          age: '9m',
          events: [
            'Warning Unhealthy: Liveness probe failed: dial tcp 10.244.1.18:9000: connect: connection refused',
            'Warning Unhealthy: Readiness probe failed: dial tcp 10.244.1.18:9000: connect: connection refused',
            'Warning OOMKilled: Container api has no memory limits/requests (BestEffort QoS evicted)',
          ],
          logs: ['[INFO] Server listening on 0.0.0.0:8080', '[WARN] Received SIGTERM from kubelet'],
        },
      ],
    }),
    labChecks: [
      {
        id: 'k8s-inspect',
        label: 'Inspected pod status/events via kubectl',
        failureHint: 'Run `kubectl get pods`, `kubectl describe pod checkout-api`, or `kubectl logs checkout-api`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^kubectl\s+(get|describe|logs)/i),
      },
      {
        id: 'k8s-image-and-replicas',
        label: 'Pinned image tag (no :latest) and set replicas >= 2',
        failureHint: 'Replace `acme/checkout:latest` with a versioned tag (e.g., `acme/checkout:1.4.2`) and set `replicas: 2`.',
        verify: ({ configContent }) => {
          const rep = configContent.match(/replicas:\s*(\d+)/);
          return (
            !/image:\s*\S+:latest\b/i.test(configContent) &&
            /image:\s*\S+:[a-zA-Z0-9._-]+/i.test(configContent) &&
            (rep ? Number(rep[1]) >= 2 : false)
          );
        },
      },
      {
        id: 'k8s-probes-8080',
        label: 'Fixed readinessProbe and livenessProbe port to 8080',
        failureHint: 'Change probe `port: 9000` to `port: 8080`.',
        verify: ({ configContent }) =>
          !/port:\s*9000\b/.test(configContent) &&
          (configContent.match(/port:\s*8080\b/g)?.length ?? 0) >= 2,
      },
      {
        id: 'k8s-resources',
        label: 'Defined CPU & memory resources.requests and resources.limits',
        failureHint: 'Add `resources:` containing `requests:` and `limits:` with `cpu:` and `memory:`.',
        verify: ({ configContent }) =>
          /resources:/i.test(configContent) &&
          /requests:/i.test(configContent) &&
          /limits:/i.test(configContent) &&
          /memory:/i.test(configContent) &&
          /cpu:/i.test(configContent),
      },
    ],
  },
  {
    id: 'devops-systemd-unit',
    title: 'Linux systemd Service Unit Crash & Hardening Fix',
    topicTag: 'Linux & systemd',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'medium',
    summary:
      'Custom service `metrics-agent.service` fails on reboot because `After=network-online.target` is missing, `ExecStart` points to a wrong binary path `/usr/bin/metrics-old`, `Restart=no` stops auto-recovery, and it runs as `root`.',
    acceptanceCriteria: [
      'Check service status with `systemctl status metrics-agent` and inspect logs',
      'Fix `ExecStart=/usr/local/bin/metrics-agent --port 9100`',
      'Configure `After=network-online.target`, `Restart=on-failure` (or `always`), and non-root `User=metrics`',
    ],
    promptQuestion:
      'After patching and rebooting a Linux host, `metrics-agent.service` stays failed and never restarts automatically. Explain how systemd unit ordering, restart policies, and journald logging work, then fix `/etc/systemd/system/metrics-agent.service`.',
    followUpQuestions: {
      easy: [
        'Which command must you run after editing a `.service` file so systemd picks up your changes?',
        'How do you view the last 50 log lines for a single unit using `journalctl`?',
      ],
      medium: [
        'What is the difference between `Restart=on-failure` and `Restart=always`, and why add `RestartSec=5`?',
        'How do you diagnose a Linux server with high load average when CPU usage is low (disk I/O wait vs zombie processes)?',
      ],
      hard: [
        'Explain systemd sandboxing directives like `ProtectSystem=strict`, `NoNewPrivileges=true`, and `LimitNOFILE`.',
        'How do you troubleshoot a host where `df -h` shows 40% free disk space yet writes fail with "No space left on device" (inode exhaustion / deleted open file descriptors)?',
      ],
    },
    keyConcepts: [
      'systemctl',
      'daemon-reload',
      'journalctl',
      'restart=on-failure',
      'network-online.target',
      'non-root',
      'iowait',
      'inodes',
      'file descriptors',
      'execstart',
    ],
    hints: [
      'Run `systemctl status metrics-agent` and `ls /usr/local/bin` to confirm the real binary path.',
      'In `/etc/systemd/system/metrics-agent.service`, fix `ExecStart` to `/usr/local/bin/metrics-agent --port 9100`.',
      'Add `After=network-online.target`, `User=metrics`, and `Restart=on-failure` (or `Restart=always`).',
    ],
    referenceApproach: [
      'Run `systemctl status metrics-agent` to inspect the exit code 203/EXEC failure.',
      'Fix `ExecStart=/usr/local/bin/metrics-agent --port 9100` and add `After=network-online.target`.',
      'Set `User=metrics` and `Restart=on-failure` with `RestartSec=5`.',
    ],
    configFilePath: '/etc/systemd/system/metrics-agent.service',
    configLanguage: 'ini',
    initialConfig: `[Unit]
Description=Internal Metrics Agent

[Service]
User=root
ExecStart=/usr/bin/metrics-old --port 9100
Restart=no

[Install]
WantedBy=multi-user.target
`,
    virtualFilesystem: {
      '/etc/systemd/system/metrics-agent.service': `[Service]\nUser=root\nExecStart=/usr/bin/metrics-old --port 9100\nRestart=no\n`,
      '/usr/local/bin/metrics-agent': `(ELF 64-bit executable metrics-agent v2.1.0)\n`,
      '/var/log/syslog': `Dec 11 11:15:02 linux-01 systemd[1]: metrics-agent.service: Failed at step EXEC spawning /usr/bin/metrics-old: No such file or directory (203/EXEC)\n`,
    },
    initialState: createBaseState({
      hostname: 'linux-01',
      systemdServices: {
        'metrics-agent': {
          active: 'failed (Result: exit-code 203/EXEC)',
          mainPid: '0',
          summary: 'Internal Metrics Agent — /usr/bin/metrics-old not found (binary is at /usr/local/bin/metrics-agent)',
        },
        nginx: { active: 'active (running)', mainPid: '908', summary: 'Nginx web server' },
      },
    }),
    labChecks: [
      {
        id: 'systemd-inspect',
        label: 'Checked systemd service status or syslog in terminal',
        failureHint: 'Run `systemctl status metrics-agent` or `cat /var/log/syslog`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(systemctl|cat\s+\/var\/log\/syslog|ls)/i),
      },
      {
        id: 'systemd-execstart',
        label: 'Fixed ExecStart to /usr/local/bin/metrics-agent',
        failureHint: 'Point `ExecStart=` to `/usr/local/bin/metrics-agent --port 9100`.',
        verify: ({ configContent }) =>
          /^ExecStart=\/usr\/local\/bin\/metrics-agent/im.test(configContent),
      },
      {
        id: 'systemd-resilience',
        label: 'Added After=network-online.target, Restart policy, and non-root User',
        failureHint: 'Include `After=network-online.target`, `Restart=on-failure` (or `always`), and `User=metrics` (not root).',
        verify: ({ configContent }) =>
          /^After=.*network-online\.target/im.test(configContent) &&
          /^Restart=(on-failure|always)/im.test(configContent) &&
          /^User=(?!root\b)\S+/im.test(configContent),
      },
    ],
  },
  {
    id: 'devops-terraform-sg',
    title: 'Terraform Security Group, Encryption & Remote State Locking',
    topicTag: 'Terraform & IaC',
    domain: 'devops',
    cloudProvider: 'none',
    difficulty: 'hard',
    summary:
      'A pull request introduces critical IaC risks in `/infra/main.tf`: SSH (`22`) is open to `0.0.0.0/0`, S3 state backend lacks encryption, and `prevent_destroy` / DB encryption are disabled.',
    acceptanceCriteria: [
      'Run `terraform validate` or `terraform plan` in the terminal',
      'Restrict SSH ingress `cidr_blocks` to corporate VPN `198.51.100.0/24` (zero `0.0.0.0/0` on port 22)',
      'Enable `encrypt = true` on remote backend and `storage_encrypted = true` on RDS',
    ],
    promptQuestion:
      'Before merging this Terraform PR, security review flagged open SSH, unencrypted state, and unencrypted database storage. Explain Terraform remote state locking, drift detection, and safe apply pipelines, then harden `/infra/main.tf`.',
    followUpQuestions: {
      easy: [
        'Why should `terraform.tfstate` never be committed to Git?',
        'What is the difference between `terraform plan` and `terraform apply`?',
      ],
      medium: [
        'How does remote state locking (DynamoDB / S3 native lockfile / GCS locks) prevent state corruption when two CI jobs run concurrently?',
        'What happens if someone manually modifies a Security Group in the cloud console (configuration drift)?',
      ],
      hard: [
        'How do you refactor a monolithic Terraform state into isolated modules (`moved` blocks vs `terraform state mv`) without recreating production databases?',
        'Explain how OPA / Checkov policy-as-code gates block insecure Terraform plans in CI before apply.',
      ],
    },
    keyConcepts: [
      'terraform state',
      'state locking',
      'drift',
      'encrypt',
      '0.0.0.0/0',
      'least privilege',
      'moved block',
      'policy as code',
      'plan',
      'immutable',
    ],
    hints: [
      'Run `terraform validate` and `terraform plan` to review the policy findings in `/infra/main.tf`.',
      'Replace `cidr_blocks = ["0.0.0.0/0"]` with `cidr_blocks = ["198.51.100.0/24"]` on the SSH ingress rule.',
      'Set `encrypt = true` inside the backend block and `storage_encrypted = true` on `aws_db_instance`.',
    ],
    referenceApproach: [
      'Run `terraform validate` and `terraform plan`.',
      'Scope SSH `cidr_blocks` to `["198.51.100.0/24"]` and remove `0.0.0.0/0`.',
      'Enable `encrypt = true` in backend S3 and `storage_encrypted = true` on the RDS resource.',
    ],
    configFilePath: '/infra/main.tf',
    configLanguage: 'hcl',
    initialConfig: `terraform {
  backend "s3" {
    bucket  = "acme-tf-state-prod"
    key     = "network/terraform.tfstate"
    region  = "us-east-1"
    encrypt = false
  }
}

resource "aws_security_group" "bastion" {
  name = "bastion-sg"
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "orders" {
  identifier        = "orders-prod-db"
  engine            = "postgres"
  storage_encrypted = false
}
`,
    virtualFilesystem: {
      '/infra/main.tf': `backend "s3" { encrypt = false }\nresource "aws_security_group" "bastion" { cidr_blocks = ["0.0.0.0/0"] }\n`,
    },
    initialState: createBaseState({ hostname: 'tf-ci-runner' }),
    labChecks: [
      {
        id: 'tf-cli',
        label: 'Executed terraform validate or terraform plan in terminal',
        failureHint: 'Run `terraform validate` or `terraform plan` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^terraform\s+(init|validate|plan)/i),
      },
      {
        id: 'tf-no-world-ssh',
        label: 'Restricted SSH ingress to 198.51.100.0/24 (removed 0.0.0.0/0)',
        failureHint: 'Replace `0.0.0.0/0` with `198.51.100.0/24` in `cidr_blocks`.',
        verify: ({ configContent }) =>
          /198\.51\.100\.0\/24/.test(configContent) && !/0\.0\.0\.0\/0/.test(configContent),
      },
      {
        id: 'tf-encryption',
        label: 'Enabled remote state encryption and RDS storage_encrypted',
        failureHint: 'Set both `encrypt = true` and `storage_encrypted = true`.',
        verify: ({ configContent }) =>
          /encrypt\s*=\s*true/i.test(configContent) &&
          /storage_encrypted\s*=\s*true/i.test(configContent),
      },
    ],
  },
];
