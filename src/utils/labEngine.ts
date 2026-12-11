import type {
  LabCheckResult,
  LabScenario,
  LabVerificationContext,
  SimulatedEnvironmentState,
} from '../types/interview';

export interface CommandExecutionResult {
  output: string;
  clear?: boolean;
  nextState: SimulatedEnvironmentState;
}

const KNOWN_COMMANDS = [
  'help',
  'clear',
  'ls',
  'pwd',
  'cat',
  'ps',
  'df -h',
  'systemctl status',
  'ip a',
  'ip route',
  'ping',
  'traceroute',
  'dig',
  'nslookup',
  'ss -tulpn',
  'netstat -tulpn',
  'curl -i',
  'iptables -L -n',
  'ufw status',
  'docker ps',
  'docker logs',
  'docker inspect',
  'kubectl get pods',
  'kubectl describe pod',
  'kubectl logs',
  'kubectl get svc',
  'terraform init',
  'terraform validate',
  'terraform plan',
  'aws ec2 describe-security-groups',
  'aws ec2 describe-route-tables',
  'aws iam list-role-policies',
  'aws s3api get-bucket-policy',
  'az network nsg list',
  'az network vnet peering list',
  'gcloud compute firewall-rules list',
  'gcloud compute networks subnets list',
];

export function getTabCompletion(
  partial: string,
  scenario: LabScenario
): string | null {
  const trimmed = partial.trimStart();
  if (!trimmed) return null;

  const allCandidates = [
    ...KNOWN_COMMANDS,
    `cat ${scenario.configFilePath}`,
    ...Object.keys(scenario.virtualFilesystem).map((p) => `cat ${p}`),
  ];

  const match = allCandidates.find((cmd) =>
    cmd.toLowerCase().startsWith(trimmed.toLowerCase())
  );
  return match ?? null;
}

function buildFilesMap(
  scenario: LabScenario,
  currentConfig: string
): Record<string, string> {
  return {
    ...scenario.virtualFilesystem,
    [scenario.configFilePath]: currentConfig,
  };
}

export function executeSimulatedCommand(
  rawInput: string,
  scenario: LabScenario,
  state: SimulatedEnvironmentState,
  currentConfig: string
): CommandExecutionResult {
  const cmd = rawInput.trim();
  if (!cmd) {
    return { output: '', nextState: state };
  }

  const files = buildFilesMap(scenario, currentConfig);
  const parts = cmd.split(/\s+/);
  const bin = parts[0].toLowerCase();

  if (bin === 'clear') {
    return { output: '', clear: true, nextState: state };
  }

  if (bin === 'help') {
    return {
      nextState: state,
      output: [
        'Available Simulated Infrastructure CLI Commands:',
        '  Linux / Network : ls, pwd, cat <file>, ps, df -h, systemctl status <svc>',
        '                    ip a, ip route, ping <host>, traceroute <host>, dig <host>,',
        '                    nslookup <host>, ss -tulpn, netstat -tulpn, curl <url>,',
        '                    iptables -L -n, ufw status',
        '  DevOps / IaC    : docker ps, docker logs <name>, docker inspect <name>,',
        '                    kubectl get pods, kubectl describe pod <name>,',
        '                    kubectl logs <name>, kubectl get svc,',
        '                    terraform init, terraform validate, terraform plan',
        '  Cloud CLIs      : aws ec2 describe-security-groups | describe-route-tables',
        '                    aws iam list-role-policies | aws s3api get-bucket-policy',
        '                    az network nsg list | az network vnet peering list',
        '                    gcloud compute firewall-rules list | networks subnets list',
        '',
        `Active scenario config file: ${scenario.configFilePath}`,
      ].join('\r\n'),
    };
  }

  if (bin === 'pwd') {
    return { output: state.cwd, nextState: state };
  }

  if (bin === 'ls') {
    const targetDir = parts[1];
    const allPaths = Object.keys(files).sort();
    const filtered = targetDir
      ? allPaths.filter((p) => p.startsWith(targetDir))
      : allPaths;
    if (filtered.length === 0) {
      return {
        output: `ls: cannot access '${targetDir}': No such file or directory`,
        nextState: state,
      };
    }
    return {
      output: filtered.join('\r\n'),
      nextState: state,
    };
  }

  if (bin === 'cat') {
    const filePath = parts[1];
    if (!filePath) {
      return {
        output: `Usage: cat <path>  (try: cat ${scenario.configFilePath})`,
        nextState: state,
      };
    }
    const content = files[filePath];
    if (content === undefined) {
      return {
        output: `cat: ${filePath}: No such file or directory\r\nAvailable files:\r\n  ${Object.keys(files).join('\r\n  ')}`,
        nextState: state,
      };
    }
    return {
      output: content.replace(/\r?\n/g, '\r\n'),
      nextState: state,
    };
  }

  if (bin === 'ps') {
    return {
      nextState: state,
      output: [
        'USER       PID %CPU %MEM COMMAND',
        'root         1  0.0  0.2 /sbin/init',
        'root       412  0.0  0.3 sshd: /usr/sbin/sshd -D',
        'www-data   908  0.2  0.6 nginx: worker process',
        'node      1142  1.1  3.4 node /app/server.js --port 8080',
      ].join('\r\n'),
    };
  }

  if (bin === 'df') {
    return {
      nextState: state,
      output: [
        'Filesystem      Size  Used Avail Use% Mounted on',
        '/dev/nvme0n1p1   50G   19G   31G  38% /',
        'tmpfs           3.9G  1.2M  3.9G   1% /run',
        '/dev/nvme1n1    100G   42G   58G  42% /var/lib/data',
      ].join('\r\n'),
    };
  }

  if (bin === 'systemctl') {
    const action = parts[1]?.toLowerCase() ?? 'status';
    const svcRaw = (parts[2] ?? Object.keys(state.systemdServices)[0] ?? 'nginx').replace(
      /\.service$/,
      ''
    );
    const svc = state.systemdServices[svcRaw];
    if (action === 'daemon-reload') {
      return {
        output: 'Reloaded systemd manager configuration.',
        nextState: state,
      };
    }
    if (!svc) {
      return {
        output: `Unit ${svcRaw}.service could not be found. Known units: ${Object.keys(
          state.systemdServices
        ).join(', ')}`,
        nextState: state,
      };
    }
    if (action === 'reload' || action === 'restart') {
      return {
        output: `Executed systemctl ${action} ${svcRaw}.service (verify fixes with Run Lab Checks).`,
        nextState: state,
      };
    }
    return {
      nextState: state,
      output: [
        `● ${svcRaw}.service - ${svc.summary}`,
        `     Loaded: loaded (/etc/systemd/system/${svcRaw}.service; enabled)`,
        `     Active: ${svc.active}`,
        `   Main PID: ${svc.mainPid}`,
      ].join('\r\n'),
    };
  }

  if (bin === 'ip') {
    const sub = parts[1]?.toLowerCase() ?? 'a';
    if (sub === 'a' || sub === 'addr' || sub === 'address') {
      const lines = state.interfaces.map(
        (iface, idx) =>
          `${idx + 1}: ${iface.name}: <${iface.state}> mtu 1500\r\n    link/ether ${iface.mac}\r\n    inet ${iface.cidr} scope global ${iface.name}`
      );
      return { output: lines.join('\r\n'), nextState: state };
    }
    if (sub === 'r' || sub === 'route') {
      const lines = state.routes.map((r) => {
        const viaPart = r.gateway !== '0.0.0.0' ? `via ${r.gateway} ` : '';
        const scopePart = r.scope ? `scope ${r.scope} ` : '';
        const statusPart = r.status === 'blackhole' ? ' [BLACKHOLE]' : '';
        return `${r.destination} ${viaPart}dev ${r.dev} ${scopePart}${statusPart}`.trim();
      });
      return { output: lines.join('\r\n'), nextState: state };
    }
    return { output: 'Usage: ip a | ip route', nextState: state };
  }

  if (bin === 'ping') {
    const target = parts.find((p) => !p.startsWith('-') && p !== 'ping') ?? '10.20.1.1';
    const response =
      state.pingResponses[target] ??
      `PING ${target} (${target}) 56(84) bytes of data.\r\n64 bytes from ${target}: icmp_seq=1 ttl=63 time=1.42 ms\r\n--- ${target} ping statistics ---\r\n1 packets transmitted, 1 received, 0% packet loss`;
    return { output: response.replace(/\r?\n/g, '\r\n'), nextState: state };
  }

  if (bin === 'traceroute') {
    const target = parts[1] ?? '172.16.40.10';
    const gw = state.routes.find((r) => r.destination === 'default')?.gateway ?? '10.20.1.1';
    return {
      nextState: state,
      output: [
        `traceroute to ${target}, 30 hops max, 60 byte packets`,
        ` 1  ${gw} (${gw})  0.71 ms  0.68 ms  0.65 ms`,
        ` 2  * * *  (upstream hop did not reply — check specific subnet routes)`,
      ].join('\r\n'),
    };
  }

  if (bin === 'dig' || bin === 'nslookup') {
    const queryParts = parts.slice(1).filter((p) => !p.startsWith('+'));
    const serverArg = queryParts.find((p) => p.startsWith('@'));
    const host = queryParts.find((p) => !p.startsWith('@')) ?? 'api.internal.local';
    const keyedLookup = serverArg ? `${serverArg} ${host}` : host;
    const answer =
      state.dnsRecords[keyedLookup] ??
      state.dnsRecords[host] ??
      '10.20.4.20';
    const resolver = serverArg ? serverArg.slice(1) : state.dnsServers[0] ?? '10.20.0.2';
    return {
      nextState: state,
      output: [
        `; <<>> ${bin} <<>> ${host} (resolver ${resolver})`,
        `;; ANSWER SECTION:`,
        `${host}.   60   IN   A   ${answer}`,
      ].join('\r\n'),
    };
  }

  if (bin === 'ss' || bin === 'netstat') {
    return {
      nextState: state,
      output: [
        'Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
        ...state.listeningPorts,
      ].join('\r\n'),
    };
  }

  if (bin === 'curl') {
    const url = parts.find((p) => p.startsWith('http')) ?? 'http://localhost';
    const matched =
      state.curlResponses[url] ??
      Object.entries(state.curlResponses).find(([k]) => url.includes(k))?.[1] ??
      `HTTP/1.1 200 OK\nServer: infra-sandbox\n\n{"url":"${url}","status":"reachable"}`;
    return { output: matched.replace(/\r?\n/g, '\r\n'), nextState: state };
  }

  if (bin === 'iptables' || bin === 'ufw') {
    const header =
      bin === 'ufw'
        ? 'Status: active\r\nTo                         Action      From'
        : 'Chain INPUT (policy DROP)\r\ntarget     prot opt source               dport';
    const rows = state.firewallRules.map((r) =>
      bin === 'ufw'
        ? `${r.port}/${r.protocol.padEnd(20)} ${r.target.padEnd(11)} ${r.source}`
        : `${r.target.padEnd(10)} ${r.protocol.padEnd(4)} --  ${r.source.padEnd(20)} dpt:${r.port}${r.comment ? `  /* ${r.comment} */` : ''}`
    );
    return { output: [header, ...rows].join('\r\n'), nextState: state };
  }

  if (bin === 'docker') {
    const sub = parts[1]?.toLowerCase() ?? 'ps';
    if (sub === 'ps') {
      if (state.containers.length === 0) {
        return {
          output: 'CONTAINER ID   IMAGE   STATUS   PORTS   NAMES\r\n(no running containers on this node)',
          nextState: state,
        };
      }
      const rows = state.containers.map(
        (c) => `${c.id.slice(0, 12)}   ${c.image.padEnd(18)} ${c.status}   ${c.ports}   ${c.name}`
      );
      return {
        output: ['CONTAINER ID   IMAGE              STATUS   PORTS   NAMES', ...rows].join('\r\n'),
        nextState: state,
      };
    }
    const targetName = parts[2] ?? state.containers[0]?.name;
    const ctr = state.containers.find((c) => c.name === targetName || c.id.startsWith(targetName ?? ''));
    if (!ctr) {
      return { output: `Error: No such container: ${targetName ?? '(none)'}`, nextState: state };
    }
    if (sub === 'logs') {
      return { output: ctr.logs.join('\r\n'), nextState: state };
    }
    if (sub === 'inspect') {
      return {
        output: JSON.stringify(
          { Id: ctr.id, Name: ctr.name, Image: ctr.image, Status: ctr.status, Ports: ctr.ports },
          null,
          2
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    return { output: 'Usage: docker ps | docker logs <name> | docker inspect <name>', nextState: state };
  }

  if (bin === 'kubectl') {
    const sub = parts[1]?.toLowerCase();
    const res = parts[2]?.toLowerCase();
    if (sub === 'get' && (res === 'pods' || res === 'pod' || res === 'po')) {
      if (state.pods.length === 0) {
        return { output: 'No pods found in active namespace.', nextState: state };
      }
      const rows = state.pods.map(
        (p) =>
          `${p.name.padEnd(28)} ${p.ready.padEnd(7)} ${p.status.padEnd(18)} ${String(p.restarts).padEnd(9)} ${p.age}`
      );
      return {
        output: ['NAME                         READY   STATUS             RESTARTS  AGE', ...rows].join('\r\n'),
        nextState: state,
      };
    }
    if (sub === 'get' && (res === 'svc' || res === 'service' || res === 'services')) {
      if (state.k8sServices.length === 0) {
        return { output: 'NAME         TYPE        CLUSTER-IP   PORT(S)\r\nkubernetes   ClusterIP   10.96.0.1    443/TCP', nextState: state };
      }
      const rows = state.k8sServices.map(
        (s) => `${s.name.padEnd(16)} ${s.type.padEnd(11)} ${s.clusterIp.padEnd(14)} ${s.ports.padEnd(16)} selector=${s.selector}`
      );
      return {
        output: ['NAME             TYPE        CLUSTER-IP     PORT(S)          SELECTOR', ...rows].join('\r\n'),
        nextState: state,
      };
    }
    if (sub === 'describe') {
      const pod = state.pods[0];
      if (!pod) {
        return { output: 'No pod events available on this node.', nextState: state };
      }
      return {
        nextState: state,
        output: [
          `Name:         ${pod.name}`,
          `Namespace:    ${pod.namespace}`,
          `Status:       ${pod.status} (Restarts: ${pod.restarts})`,
          'Events:',
          ...pod.events.map((e) => `  ${e}`),
        ].join('\r\n'),
      };
    }
    if (sub === 'logs') {
      const pod = state.pods[0];
      if (!pod) return { output: 'No pod logs available.', nextState: state };
      return { output: pod.logs.join('\r\n'), nextState: state };
    }
    return {
      output: 'Usage: kubectl get pods | kubectl describe pod <name> | kubectl logs <name> | kubectl get svc',
      nextState: state,
    };
  }

  if (bin === 'terraform') {
    const sub = parts[1]?.toLowerCase() ?? 'plan';
    if (sub === 'init') {
      return {
        output: 'Initializing the backend...\r\nTerraform has been successfully initialized!',
        nextState: state,
      };
    }
    if (sub === 'validate') {
      const openBrackets = (currentConfig.match(/\{/g) ?? []).length;
      const closeBrackets = (currentConfig.match(/\}/g) ?? []).length;
      if (openBrackets !== closeBrackets) {
        return {
          output: 'Error: Unbalanced braces `{}` detected in Terraform configuration.',
          nextState: state,
        };
      }
      return {
        output: 'Success! The configuration syntax is valid.',
        nextState: state,
      };
    }
    if (sub === 'plan') {
      const warnings: string[] = [];
      if (/0\.0\.0\.0\/0/.test(currentConfig)) {
        warnings.push('[POLICY WARN] 0.0.0.0/0 ingress detected on security group!');
      }
      if (/encrypt\s*=\s*false/i.test(currentConfig)) {
        warnings.push('[POLICY WARN] Remote state backend encrypt = false!');
      }
      if (/storage_encrypted\s*=\s*false/i.test(currentConfig)) {
        warnings.push('[POLICY WARN] RDS storage_encrypted = false!');
      }
      return {
        nextState: state,
        output: [
          'Terraform plan preview (local dry-run):',
          ...(warnings.length > 0
            ? warnings
            : ['[POLICY OK] Zero open-world SSH rules or unencrypted storage detected.']),
          'Plan: 0 to destroy. Click "Run Lab Checks" to verify all acceptance criteria.',
        ].join('\r\n'),
      };
    }
    return { output: 'Usage: terraform init | terraform validate | terraform plan', nextState: state };
  }

  if (bin === 'aws') {
    const joined = cmd.toLowerCase();
    if (joined.includes('describe-security-groups')) {
      return {
        output: (
          state.cloud?.awsSecurityGroups ??
          'GroupId: sg-default | Ingress: tcp/443 from 0.0.0.0/0'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('describe-route-tables')) {
      return {
        output: (
          state.cloud?.awsRouteTables ??
          'RouteTable: rtb-main | 10.20.0.0/16 -> local | 0.0.0.0/0 -> nat-01'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('list-role-policies')) {
      return {
        output: (
          state.cloud?.awsIamPolicies ??
          'Role: app-role | AttachedPolicies: ReadOnlyScoped'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('get-bucket-policy')) {
      return {
        output: (
          state.cloud?.awsBucketPolicy ??
          'Bucket policy inspection: no public principals found.'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    return {
      output:
        'Supported AWS CLI commands:\r\n  aws ec2 describe-security-groups\r\n  aws ec2 describe-route-tables\r\n  aws iam list-role-policies\r\n  aws s3api get-bucket-policy',
      nextState: state,
    };
  }

  if (bin === 'az') {
    const joined = cmd.toLowerCase();
    if (joined.includes('nsg')) {
      return {
        output: (
          state.cloud?.azureNsgList ?? 'NSG: default-nsg | Priority 100 Allow 443'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('peering')) {
      return {
        output: (
          state.cloud?.azureVnetPeerings ?? 'Peering: hub-spoke | State: Connected'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('role')) {
      return {
        output: (
          state.cloud?.azureRbacAssignments ?? 'No elevated subscription Owner roles found.'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    return {
      output:
        'Supported Azure CLI commands:\r\n  az network nsg list\r\n  az network vnet peering list\r\n  az role assignment list',
      nextState: state,
    };
  }

  if (bin === 'gcloud') {
    const joined = cmd.toLowerCase();
    if (joined.includes('firewall-rules')) {
      return {
        output: (
          state.cloud?.gcpFirewallRules ?? 'No misconfigured GCP firewall rules found.'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('subnets')) {
      return {
        output: (
          state.cloud?.gcpSubnets ?? 'subnet-default | us-central1 | 10.128.0.0/20'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    if (joined.includes('iam') || joined.includes('projects')) {
      return {
        output: (
          state.cloud?.gcpIamBindings ?? 'No primitive roles detected.'
        ).replace(/\n/g, '\r\n'),
        nextState: state,
      };
    }
    return {
      output:
        'Supported GCP CLI commands:\r\n  gcloud compute firewall-rules list\r\n  gcloud compute networks subnets list\r\n  gcloud projects get-iam-policy',
      nextState: state,
    };
  }

  return {
    output: `bash: ${bin}: command not recognized in this lab sandbox. Type 'help' to see supported Linux, Networking, DevOps, and Cloud CLI commands.`,
    nextState: state,
  };
}

export function runScenarioLabChecks(
  scenario: LabScenario,
  ctx: LabVerificationContext
): LabCheckResult[] {
  return scenario.labChecks.map((check) => {
    let passed = false;
    try {
      passed = check.verify(ctx);
    } catch {
      passed = false;
    }
    return {
      id: check.id,
      label: check.label,
      passed,
      message: passed ? 'Verified' : check.failureHint,
    };
  });
}
