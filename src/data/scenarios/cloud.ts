import type { LabScenario } from '../../types/interview';
import { createBaseState, parseJsonSafe, ranCommand } from './helpers';

export const CLOUD_SCENARIOS: LabScenario[] = [
  // ================= AWS (4) =================
  {
    id: 'aws-sg-nacl',
    title: 'AWS Security Group vs Network ACL Blocking RDS',
    topicTag: 'AWS VPC Security',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'easy',
    summary:
      'EC2 app servers in `sg-app-prod` cannot connect to RDS PostgreSQL (`5432`) because the DB Security Group allows port `3306` instead of `5432`, and the stateless DB subnet NACL blocks ephemeral return traffic (`1024-65535`).',
    acceptanceCriteria: [
      'Inspect AWS security groups using `aws ec2 describe-security-groups`',
      'Update DB ingress rule to TCP port `5432` sourced only from `sg-app-prod`',
      'Allow stateless NACL outbound ephemeral return range `1024-65535`',
    ],
    promptQuestion:
      'Our ECS/EC2 app tier cannot connect to PostgreSQL RDS on port 5432 even though both are in the same VPC. Explain the key differences between AWS Security Groups and Network ACLs, then repair `/infra/aws-sg-nacl.json`.',
    followUpQuestions: {
      easy: [
        'Why do Security Groups not need explicit rules for return traffic while NACLs do?',
        'Why is referencing `sg-app-prod` better than hardcoding EC2 private IP addresses?',
      ],
      medium: [
        'How does rule evaluation order work in a Network ACL versus a Security Group?',
        'What happens if a NACL has a lower-numbered DENY rule at rule 90 and an ALLOW at rule 100?',
      ],
      hard: [
        'Design a defense-in-depth VPC segmentation model for a PCI workload combining Security Groups, NACLs, VPC Endpoints, and AWS Network Firewall.',
        'How would you use VPC Flow Logs (`REJECT` records) to differentiate a Security Group drop from a NACL drop?',
      ],
    },
    keyConcepts: [
      'security group',
      'stateful',
      'nacl',
      'stateless',
      'ephemeral ports',
      '5432',
      'deny rule',
      'rule number',
      'vpc flow logs',
      'source security group',
    ],
    hints: [
      'Run `aws ec2 describe-security-groups` in the terminal to inspect the current RDS port and source group.',
      'In `/infra/aws-sg-nacl.json`, check `dbSecurityGroupIngress.fromPort/toPort` and `naclOutboundEphemeral.action`.',
      'Change port `3306` to `5432`, keep `sourceSecurityGroupId: "sg-app-prod"`, and change NACL ephemeral outbound action from `deny` to `allow`.',
    ],
    referenceApproach: [
      'Run `aws ec2 describe-security-groups` to verify the RDS SG permits 3306 (MySQL) instead of 5432 (Postgres).',
      'Update `fromPort` and `toPort` to `5432` while keeping `sourceSecurityGroupId` scoped to `sg-app-prod`.',
      'Flip NACL outbound ephemeral range `1024-65535` to `allow` so stateless return packets pass.',
    ],
    configFilePath: '/infra/aws-sg-nacl.json',
    configLanguage: 'json',
    initialConfig: `{
  "dbSecurityGroupId": "sg-rds-prod",
  "dbSecurityGroupIngress": {
    "protocol": "tcp",
    "fromPort": 3306,
    "toPort": 3306,
    "sourceSecurityGroupId": "sg-app-prod"
  },
  "naclOutboundEphemeral": {
    "ruleNumber": 100,
    "protocol": "tcp",
    "portRange": "1024-65535",
    "cidrBlock": "10.20.1.0/24",
    "action": "deny"
  }
}
`,
    virtualFilesystem: {
      '/infra/aws-sg-nacl.json': `{"dbSecurityGroupId":"sg-rds-prod","fromPort":3306,"naclOutboundEphemeral":"deny"}\n`,
    },
    initialState: createBaseState({
      hostname: 'aws-ops-bastion',
      cloud: {
        awsSecurityGroups:
          'GroupId: sg-rds-prod (prod-postgres-sg)\n  Ingress: tcp/3306 from sg-app-prod  [MISMATCH: RDS listens on 5432]\n  NACL acl-09db22: Outbound Rule #100 tcp/1024-65535 -> DENY',
      },
    }),
    labChecks: [
      {
        id: 'aws-describe-sg',
        label: 'Inspected AWS security groups via CLI',
        failureHint: 'Run `aws ec2 describe-security-groups` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^aws\s+ec2\s+describe-security-groups/i),
      },
      {
        id: 'sg-port-5432',
        label: 'Scoped DB Security Group ingress to TCP 5432 from sg-app-prod',
        failureHint: 'Set `fromPort: 5432`, `toPort: 5432`, and keep `sourceSecurityGroupId: "sg-app-prod"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const ing = parsed?.dbSecurityGroupIngress as Record<string, unknown> | undefined;
          return (
            ing?.fromPort === 5432 &&
            ing?.toPort === 5432 &&
            ing?.sourceSecurityGroupId === 'sg-app-prod'
          );
        },
      },
      {
        id: 'nacl-ephemeral-allow',
        label: 'Allowed NACL stateless return traffic on ephemeral ports 1024-65535',
        failureHint: 'Set `naclOutboundEphemeral.action` to `"allow"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const nacl = parsed?.naclOutboundEphemeral as Record<string, unknown> | undefined;
          return nacl?.action === 'allow' && nacl?.portRange === '1024-65535';
        },
      },
    ],
  },
  {
    id: 'aws-iam-least-priv',
    title: 'AWS IAM Least-Privilege Policy Hardening',
    topicTag: 'AWS IAM Security',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'medium',
    summary:
      'A worker role policy grants `"Action": "*"` and `"Resource": "*"`. Audit flagged it as critical privilege escalation risk—scope it strictly to `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::acme-invoices-prod/*`.',
    acceptanceCriteria: [
      'Inspect the attached role policy with `aws iam list-role-policies`',
      'Remove wildcard `"Action": "*"` and `"Resource": "*"`',
      'Scope actions to `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::acme-invoices-prod/*`',
    ],
    promptQuestion:
      'Security flagged a production worker IAM role with full wildcard permissions. Explain AWS IAM policy evaluation logic (explicit deny vs allow, SCPs, permission boundaries) and lock down `/infra/iam-policy.json`.',
    followUpQuestions: {
      easy: [
        'Why should EC2/EKS workloads use IAM Roles with temporary STS credentials instead of static access keys?',
        'What is the difference between a bucket ARN (`arn:aws:s3:::bucket`) and an object ARN (`arn:aws:s3:::bucket/*`)?',
      ],
      medium: [
        'If an IAM identity policy allows `s3:GetObject` but an S3 bucket policy has an explicit Deny, what happens?',
        'How do IAM Permission Boundaries prevent a developer from creating an admin role?',
      ],
      hard: [
        'Explain cross-account IAM AssumeRole with `ExternalId` and `sts:TagSession` conditions for multi-tenant SaaS security.',
        'How do you detect unused IAM permissions safely in production without breaking batch jobs?',
      ],
    },
    keyConcepts: [
      'least privilege',
      'explicit deny',
      'implicit deny',
      'sts',
      'iam role',
      'resource arn',
      'permission boundary',
      'scp',
      's3:getobject',
      's3:putobject',
    ],
    hints: [
      'Run `aws iam list-role-policies` to view the current audit finding on `invoice-worker-role`.',
      'Replace `"Action": "*"` with `["s3:GetObject", "s3:PutObject"]` in `/infra/iam-policy.json`.',
      'Scope `"Resource"` to `"arn:aws:s3:::acme-invoices-prod/*"` and make sure JSON remains valid.',
    ],
    referenceApproach: [
      'Run `aws iam list-role-policies` to confirm wildcard admin access.',
      'Rewrite `Action` to `["s3:GetObject", "s3:PutObject"]`.',
      'Scope `Resource` strictly to `"arn:aws:s3:::acme-invoices-prod/*"` with zero `*` wildcards.',
    ],
    configFilePath: '/infra/iam-policy.json',
    configLanguage: 'json',
    initialConfig: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "InvoiceWorkerAccess",
      "Effect": "Allow",
      "Action": "*",
      "Resource": "*"
    }
  ]
}
`,
    virtualFilesystem: {
      '/infra/iam-policy.json': `{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"*","Resource":"*"}]}\n`,
    },
    initialState: createBaseState({
      hostname: 'aws-sec-audit',
      cloud: {
        awsIamPolicies:
          'Role: invoice-worker-role\n  InlinePolicy: InvoiceWorkerAccess -> [CRITICAL] Action: "*", Resource: "*"\n  Required access: s3:GetObject, s3:PutObject on arn:aws:s3:::acme-invoices-prod/*',
      },
    }),
    labChecks: [
      {
        id: 'inspect-iam',
        label: 'Audited role policies using AWS IAM CLI',
        failureHint: 'Run `aws iam list-role-policies` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^aws\s+iam\s+list-role-policies/i),
      },
      {
        id: 'no-wildcards',
        label: 'Removed wildcard Action "*" and Resource "*"',
        failureHint: 'Replace `"Action": "*"` and `"Resource": "*"` with explicit actions and bucket object ARN.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const stmt = (parsed?.Statement as Record<string, unknown>[] | undefined)?.[0];
          if (!stmt) return false;
          return stmt.Action !== '*' && stmt.Resource !== '*';
        },
      },
      {
        id: 'scoped-s3-access',
        label: 'Granted s3:GetObject & s3:PutObject on acme-invoices-prod/*',
        failureHint: 'Set `Action` to include `s3:GetObject` and `s3:PutObject` and `Resource` to `arn:aws:s3:::acme-invoices-prod/*`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const stmt = (parsed?.Statement as Record<string, unknown>[] | undefined)?.[0];
          if (!stmt || stmt.Effect !== 'Allow') return false;
          const actions = Array.isArray(stmt.Action) ? stmt.Action : [stmt.Action];
          const resources = Array.isArray(stmt.Resource) ? stmt.Resource : [stmt.Resource];
          return (
            actions.includes('s3:GetObject') &&
            actions.includes('s3:PutObject') &&
            resources.includes('arn:aws:s3:::acme-invoices-prod/*')
          );
        },
      },
    ],
  },
  {
    id: 'aws-alb-nat-route',
    title: 'AWS Private Subnet NAT Gateway Blackhole & ALB Health',
    topicTag: 'AWS VPC Routing & ALB',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'medium',
    summary:
      'Private subnet workloads in AZ-b cannot pull container images because route table `rtb-private-b` points `0.0.0.0/0` to an Internet Gateway (`igw-01a2b`) instead of NAT Gateway `nat-08b4c1`, and ALB target port is misconfigured.',
    acceptanceCriteria: [
      'Inspect route tables with `aws ec2 describe-route-tables`',
      'Route `0.0.0.0/0` in private subnet `rtb-private-b` through `nat-08b4c1`',
      'Set ALB target group health check path to `/healthz` and port `8080`',
    ],
    promptQuestion:
      'Instances in our private subnet `subnet-priv-b` have no outbound internet access and fail ALB registration. Explain how public vs private subnets route through IGW vs NAT Gateway, and fix `/infra/aws-vpc-alb.json`.',
    followUpQuestions: {
      easy: [
        'Why does a NAT Gateway live inside a public subnet rather than a private subnet?',
        'What makes an AWS subnet "public" vs "private"?',
      ],
      medium: [
        'Why should production workloads deploy one NAT Gateway per Availability Zone instead of sharing one across AZs?',
        'How can S3/DynamoDB Gateway VPC Endpoints cut NAT Gateway data processing bills?',
      ],
      hard: [
        'Walk through an end-to-end packet flow from an external HTTPS user through Route 53, ALB, private subnet EC2, and back.',
        'What causes ALB HTTP 504 Gateway Timeout vs 502 Bad Gateway, and how do idle timeout settings between ALB and Nginx interact?',
      ],
    },
    keyConcepts: [
      'nat gateway',
      'internet gateway',
      'private subnet',
      'route table',
      'availability zone',
      'alb',
      'target group',
      'vpc endpoint',
      'cross-az',
      'idle timeout',
    ],
    hints: [
      'Run `aws ec2 describe-route-tables` to see why `rtb-private-b` is blackholing outbound traffic.',
      'Check `/infra/aws-vpc-alb.json`: private instances have no public IP so routing `0.0.0.0/0` to `igw-01a2b` fails.',
      'Change `targetId` to `"nat-08b4c1"` and set `albTargetGroup.port` to `8080` and `healthCheckPath` to `"/healthz"`.',
    ],
    referenceApproach: [
      'Run `aws ec2 describe-route-tables` to spot `0.0.0.0/0 -> igw-01a2b` on a private subnet.',
      'Replace `igw-01a2b` with `nat-08b4c1` in `privateRouteTable`.',
      'Fix ALB Target Group port to `8080` and health check path to `/healthz`.',
    ],
    configFilePath: '/infra/aws-vpc-alb.json',
    configLanguage: 'json',
    initialConfig: `{
  "privateRouteTable": {
    "routeTableId": "rtb-private-b",
    "destinationCidrBlock": "0.0.0.0/0",
    "targetId": "igw-01a2b"
  },
  "albTargetGroup": {
    "protocol": "HTTP",
    "port": 80,
    "healthCheckPath": "/old-health"
  }
}
`,
    virtualFilesystem: {
      '/infra/aws-vpc-alb.json': `{"routeTableId":"rtb-private-b","targetId":"igw-01a2b","port":80}\n`,
    },
    initialState: createBaseState({
      hostname: 'aws-net-debug',
      cloud: {
        awsRouteTables:
          'RouteTable: rtb-private-b (subnet-priv-b, no public IPs)\n  10.20.0.0/16 -> local (active)\n  0.0.0.0/0    -> igw-01a2b (ERROR: private subnet requires nat-08b4c1)\n  Available NAT GW in AZ-b: nat-08b4c1 (available)',
      },
    }),
    labChecks: [
      {
        id: 'describe-routes',
        label: 'Inspected VPC route tables with AWS CLI',
        failureHint: 'Run `aws ec2 describe-route-tables` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^aws\s+ec2\s+describe-route-tables/i),
      },
      {
        id: 'fix-nat-target',
        label: 'Pointed private 0.0.0.0/0 route to NAT Gateway nat-08b4c1',
        failureHint: 'Change `privateRouteTable.targetId` to `"nat-08b4c1"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const rt = parsed?.privateRouteTable as Record<string, unknown> | undefined;
          return rt?.targetId === 'nat-08b4c1' && rt?.destinationCidrBlock === '0.0.0.0/0';
        },
      },
      {
        id: 'fix-alb-tg',
        label: 'Configured ALB target group port 8080 and /healthz check',
        failureHint: 'Set `albTargetGroup.port` to `8080` and `healthCheckPath` to `"/healthz"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const tg = parsed?.albTargetGroup as Record<string, unknown> | undefined;
          return tg?.port === 8080 && tg?.healthCheckPath === '/healthz';
        },
      },
    ],
  },
  {
    id: 'aws-s3-policy',
    title: 'AWS S3 Public Exposure, TLS Enforcement & KMS Encryption',
    topicTag: 'AWS S3 Security',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'hard',
    summary:
      'Compliance scan flagged `acme-customer-exports` for allowing public `Principal: "*"` reads, missing `aws:SecureTransport` HTTPS enforcement, and disabled KMS encryption.',
    acceptanceCriteria: [
      'Inspect bucket policy via `aws s3api get-bucket-policy`',
      'Enable `blockPublicAccess: true` and `sseAlgorithm: "aws:kms"`',
      'Enforce TLS-only access (`aws:SecureTransport: "false"` -> `Deny`) and remove public Allow',
    ],
    promptQuestion:
      'Our S3 bucket holding customer exports tripped a public-read security alert. Walk through S3 Block Public Access, bucket policies, and KMS envelope encryption, then remediate `/infra/s3-security.json`.',
    followUpQuestions: {
      easy: [
        'What is the difference between SSE-S3 and SSE-KMS?',
        'Why should S3 Block Public Access be enabled at both account and bucket levels?',
      ],
      medium: [
        'How does a bucket policy condition `"Bool": {"aws:SecureTransport": "false"}` enforce HTTPS-only traffic?',
        'If a bucket uses a customer-managed KMS key, what permissions does an IAM role need besides `s3:GetObject`?',
      ],
      hard: [
        'How do you share private S3 objects securely with external browsers without making the bucket public (Presigned URLs vs CloudFront OAC)?',
        'Explain S3 Object Lock (Governance vs Compliance mode) for ransomware-resilient backups.',
      ],
    },
    keyConcepts: [
      'block public access',
      'securetransport',
      'kms',
      'sse-kms',
      'explicit deny',
      'bucket policy',
      'presigned url',
      'oac',
      'encryption',
      'versioning',
    ],
    hints: [
      'Run `aws s3api get-bucket-policy` to review the compliance failures.',
      'In `/infra/s3-security.json`, set `blockPublicAccess: true`, `sseAlgorithm: "aws:kms"`, and remove the public Allow statement.',
      'Keep or add a `Deny` statement where `Condition.Bool["aws:SecureTransport"] === "false"`.',
    ],
    referenceApproach: [
      'Run `aws s3api get-bucket-policy` to inspect the exposed principal.',
      'Set `blockPublicAccess: true` and `sseAlgorithm: "aws:kms"`.',
      'Remove `"Principal": "*"` public Allow and enforce `Deny` on `aws:SecureTransport: "false"`.',
    ],
    configFilePath: '/infra/s3-security.json',
    configLanguage: 'json',
    initialConfig: `{
  "bucket": "acme-customer-exports",
  "blockPublicAccess": false,
  "sseAlgorithm": "NONE",
  "policyStatements": [
    {
      "Sid": "PublicRead",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::acme-customer-exports/*"
    },
    {
      "Sid": "EnforceTLS",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": "arn:aws:s3:::acme-customer-exports/*",
      "Condition": {
        "Bool": { "aws:SecureTransport": "false" }
      }
    }
  ]
}
`,
    virtualFilesystem: {
      '/infra/s3-security.json': `{"bucket":"acme-customer-exports","blockPublicAccess":false,"sseAlgorithm":"NONE"}\n`,
    },
    initialState: createBaseState({
      hostname: 'aws-sec-audit',
      cloud: {
        awsBucketPolicy:
          'Bucket: acme-customer-exports\n  [HIGH] BlockPublicAccess: DISABLED\n  [HIGH] PublicRead Allow Principal "*" active\n  [MED]  SSE Encryption: NONE (Expected aws:kms)\n  [MED]  EnforceTLS statement uses Effect=Allow instead of Effect=Deny!',
      },
    }),
    labChecks: [
      {
        id: 'inspect-s3',
        label: 'Inspected bucket policy via aws s3api CLI',
        failureHint: 'Run `aws s3api get-bucket-policy` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^aws\s+s3api\s+get-bucket-policy/i),
      },
      {
        id: 'block-public-and-kms',
        label: 'Enabled blockPublicAccess and aws:kms encryption',
        failureHint: 'Set `blockPublicAccess: true` and `sseAlgorithm: "aws:kms"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return parsed?.blockPublicAccess === true && parsed?.sseAlgorithm === 'aws:kms';
        },
      },
      {
        id: 'deny-insecure-no-public',
        label: 'Removed public Allow and enforced Deny when aws:SecureTransport is false',
        failureHint: 'Remove the `PublicRead` Allow statement and change `EnforceTLS` Effect to `"Deny"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const stmts = (parsed?.policyStatements as Record<string, unknown>[] | undefined) ?? [];
          const hasPublicAllow = stmts.some(
            (s) => s.Effect === 'Allow' && s.Principal === '*'
          );
          const hasTlsDeny = stmts.some((s) => {
            const cond = s.Condition as Record<string, Record<string, string>> | undefined;
            return s.Effect === 'Deny' && cond?.Bool?.['aws:SecureTransport'] === 'false';
          });
          return !hasPublicAllow && hasTlsDeny;
        },
      },
    ],
  },

  // ================= AZURE (4) =================
  {
    id: 'azure-nsg-priority',
    title: 'Azure NSG Rule Priority Blocking Port 443',
    topicTag: 'Azure NSG & Networking',
    domain: 'cloud',
    cloudProvider: 'azure',
    difficulty: 'easy',
    summary:
      'HTTPS traffic to Azure Application Gateway backend subnet is dropped because NSG rule `DenyAllInboundCustom` at priority `110` overrides `AllowHttpsInbound` at priority `250`.',
    acceptanceCriteria: [
      'Inspect NSG rules via `az network nsg list`',
      'Assign `AllowHttpsInbound` a lower priority number (higher precedence) than `DenyAllInboundCustom` (e.g., `100` vs `400`)',
      'Ensure destination port is `443` and access is `Allow`',
    ],
    promptQuestion:
      'Our web tier in Azure is unreachable on HTTPS 443 even though an Allow rule exists in the Network Security Group. Explain how Azure NSG rule priorities work and fix `/infra/nsg-rule.json`.',
    followUpQuestions: {
      easy: [
        'In Azure NSGs, does priority 100 take precedence over priority 200, or the other way around?',
        'Where can an Azure NSG be attached (subnet vs NIC), and what happens if both have NSGs?',
      ],
      medium: [
        'How do Application Security Groups (ASGs) simplify NSG management across multi-tier VNets?',
        'What are Azure Service Tags like `AzureLoadBalancer` and `VirtualNetwork`?',
      ],
      hard: [
        'Explain how User Defined Routes (UDRs) interact with Azure Firewall in a Hub-and-Spoke topology.',
        'How do you diagnose packet drops across overlapping Subnet NSG + NIC NSG using Azure Network Watcher IP Flow Verify?',
      ],
    },
    keyConcepts: [
      'nsg',
      'priority',
      'lower number',
      'subnet',
      'nic',
      'asg',
      'service tag',
      '443',
      'network watcher',
      'first match',
    ],
    hints: [
      'Run `az network nsg list` in the terminal to inspect rule priorities.',
      'Remember: in Azure NSGs, LOWER priority numbers are evaluated FIRST (100 beats 110).',
      'Set `AllowHttpsInbound.priority` to a number lower than `DenyAllInboundCustom.priority` (e.g., `100` and `400`) with `destinationPortRange: "443"`.',
    ],
    referenceApproach: [
      'Run `az network nsg list` to identify priority 110 Deny overshadowing priority 250 Allow.',
      'Move `AllowHttpsInbound` priority below `DenyAllInboundCustom` (e.g., 100 vs 400).',
      'Verify `access: "Allow"` and `destinationPortRange: "443"`.',
    ],
    configFilePath: '/infra/nsg-rule.json',
    configLanguage: 'json',
    initialConfig: `{
  "nsgName": "prod-web-nsg",
  "securityRules": [
    {
      "name": "DenyAllInboundCustom",
      "priority": 110,
      "direction": "Inbound",
      "access": "Deny",
      "protocol": "*",
      "destinationPortRange": "*"
    },
    {
      "name": "AllowHttpsInbound",
      "priority": 250,
      "direction": "Inbound",
      "access": "Allow",
      "protocol": "Tcp",
      "destinationPortRange": "443"
    }
  ]
}
`,
    virtualFilesystem: {
      '/infra/nsg-rule.json': `{"nsgName":"prod-web-nsg","DenyPriority":110,"AllowHttpsPriority":250}\n`,
    },
    initialState: createBaseState({
      hostname: 'az-cli-shell',
      cloud: {
        azureNsgList:
          'NSG: prod-web-nsg (rg-prod-net)\n  Priority 110 | Inbound | Deny  | *   -> *    (DenyAllInboundCustom)\n  Priority 250 | Inbound | Allow | Tcp -> 443  (AllowHttpsInbound) [SHADOWED BY 110]',
      },
    }),
    labChecks: [
      {
        id: 'az-nsg-cli',
        label: 'Inspected Azure NSG rules using az CLI',
        failureHint: 'Run `az network nsg list` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^az\s+network\s+nsg\s+list/i),
      },
      {
        id: 'priority-precedence',
        label: 'Placed AllowHttpsInbound at higher precedence (lower priority number) than Deny rule',
        failureHint: 'Set `AllowHttpsInbound.priority` lower than `DenyAllInboundCustom.priority` (both between 100 and 4096).',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const rules = (parsed?.securityRules as Record<string, unknown>[] | undefined) ?? [];
          const allow = rules.find((r) => r.name === 'AllowHttpsInbound');
          const deny = rules.find((r) => r.name === 'DenyAllInboundCustom');
          if (!allow || !deny) return false;
          const aP = Number(allow.priority);
          const dP = Number(deny.priority);
          return (
            aP >= 100 &&
            aP < dP &&
            allow.access === 'Allow' &&
            String(allow.destinationPortRange) === '443'
          );
        },
      },
    ],
  },
  {
    id: 'azure-vnet-peering',
    title: 'Azure VNet Peering & Gateway Transit Mismatch',
    topicTag: 'Azure VNet Peering',
    domain: 'cloud',
    cloudProvider: 'azure',
    difficulty: 'medium',
    summary:
      'Spoke VNet `vnet-spoke-app` cannot reach on-prem resources through the Hub VPN Gateway because `allowGatewayTransit` on the Hub and `useRemoteGateways` on the Spoke are disabled, and `allowForwardedTraffic` is false.',
    acceptanceCriteria: [
      'Inspect peering flags with `az network vnet peering list`',
      'Enable `allowGatewayTransit: true` on Hub peering',
      'Enable `useRemoteGateways: true` and `allowForwardedTraffic: true` on Spoke peering',
    ],
    promptQuestion:
      'We peered our Spoke VNet to our Hub VNet hosting the ExpressRoute/VPN gateway, yet spoke VMs cannot route to on-premises. Explain Azure VNet Peering non-transitivity and gateway transit flags, then fix `/infra/vnet-peering.json`.',
    followUpQuestions: {
      easy: [
        'If VNet A is peered to VNet B, and VNet B is peered to VNet C, can A talk directly to C by default?',
        'Can two peered Azure VNets have overlapping CIDR address spaces?',
      ],
      medium: [
        'What is the difference between `allowForwardedTraffic` and `allowGatewayTransit`?',
        'How does Global VNet Peering differ from regional peering in latency and egress pricing?',
      ],
      hard: [
        'How would you enable Spoke-to-Spoke communication securely through a central NVA/Azure Firewall using UDRs?',
        'What happens to active peering connections when you resize a VNet address space?',
      ],
    },
    keyConcepts: [
      'vnet peering',
      'non-transitive',
      'hub and spoke',
      'allowgatewaytransit',
      'useremotegateways',
      'allowforwardedtraffic',
      'udr',
      'non-overlapping cidr',
      'vpn gateway',
    ],
    hints: [
      'Run `az network vnet peering list` to see the current boolean flags on hub and spoke peerings.',
      'Hub needs `allowGatewayTransit: true`; Spoke needs `useRemoteGateways: true` and `allowForwardedTraffic: true`.',
      'Update `/infra/vnet-peering.json` and click Run Lab Checks.',
    ],
    referenceApproach: [
      'Run `az network vnet peering list` to inspect Hub and Spoke flags.',
      'Enable `allowGatewayTransit: true` on `hubToSpoke`.',
      'Enable `useRemoteGateways: true` and `allowForwardedTraffic: true` on `spokeToHub`.',
    ],
    configFilePath: '/infra/vnet-peering.json',
    configLanguage: 'json',
    initialConfig: `{
  "hubToSpoke": {
    "name": "hub-to-spoke-app",
    "allowVirtualNetworkAccess": true,
    "allowForwardedTraffic": true,
    "allowGatewayTransit": false
  },
  "spokeToHub": {
    "name": "spoke-app-to-hub",
    "allowVirtualNetworkAccess": true,
    "allowForwardedTraffic": false,
    "useRemoteGateways": false
  }
}
`,
    virtualFilesystem: {
      '/infra/vnet-peering.json': `{"hubToSpoke":{"allowGatewayTransit":false},"spokeToHub":{"useRemoteGateways":false}}\n`,
    },
    initialState: createBaseState({
      hostname: 'az-cli-shell',
      cloud: {
        azureVnetPeerings:
          'Peering: hub-to-spoke-app  | State: Connected | AllowGatewayTransit: False\nPeering: spoke-app-to-hub | State: Connected | AllowForwardedTraffic: False | UseRemoteGateways: False',
      },
    }),
    labChecks: [
      {
        id: 'az-peering-cli',
        label: 'Inspected VNet peering state via az CLI',
        failureHint: 'Run `az network vnet peering list`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^az\s+network\s+vnet\s+peering\s+list/i),
      },
      {
        id: 'hub-transit',
        label: 'Enabled allowGatewayTransit on hubToSpoke',
        failureHint: 'Set `hubToSpoke.allowGatewayTransit` to `true`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const hub = parsed?.hubToSpoke as Record<string, unknown> | undefined;
          return hub?.allowGatewayTransit === true;
        },
      },
      {
        id: 'spoke-remote-gw',
        label: 'Enabled useRemoteGateways and allowForwardedTraffic on spokeToHub',
        failureHint: 'Set both `useRemoteGateways: true` and `allowForwardedTraffic: true` on `spokeToHub`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const spoke = parsed?.spokeToHub as Record<string, unknown> | undefined;
          return spoke?.useRemoteGateways === true && spoke?.allowForwardedTraffic === true;
        },
      },
    ],
  },
  {
    id: 'azure-rbac-scope',
    title: 'Entra ID / Azure RBAC Least-Privilege Scope Fix',
    topicTag: 'Azure RBAC & Entra ID',
    domain: 'cloud',
    cloudProvider: 'azure',
    difficulty: 'medium',
    summary:
      'A CI/CD Managed Identity was assigned `Owner` at the entire Subscription scope instead of `Key Vault Secrets User` scoped only to `/resourceGroups/rg-prod-app/providers/Microsoft.KeyVault/vaults/kv-prod-01`.',
    acceptanceCriteria: [
      'Inspect RBAC assignment in `/infra/azure-rbac.json`',
      'Replace `Owner` with `Key Vault Secrets User`',
      'Narrow scope from subscription root to Key Vault `kv-prod-01`',
    ],
    promptQuestion:
      'A security review caught our deployment managed identity holding `Owner` across the entire Azure subscription just to read secrets from one Key Vault. Explain Azure RBAC scopes and Managed Identities, then remediate `/infra/azure-rbac.json`.',
    followUpQuestions: {
      easy: [
        'What is the difference between `Owner`, `Contributor`, and `Reader` in Azure RBAC?',
        'Why are User-Assigned or System-Assigned Managed Identities safer than Client Secrets?',
      ],
      medium: [
        'Explain Azure RBAC scope inheritance across Management Group → Subscription → Resource Group → Resource.',
        'How does Azure Key Vault RBAC authorization differ from legacy Vault Access Policies?',
      ],
      hard: [
        'How do Entra ID Privileged Identity Management (PIM) and Deny Assignments prevent standing admin privilege?',
        'Design a GitHub Actions OIDC federated identity flow into Azure with zero stored secrets.',
      ],
    },
    keyConcepts: [
      'rbac',
      'entra id',
      'managed identity',
      'least privilege',
      'scope',
      'subscription',
      'resource group',
      'key vault',
      'pim',
      'oidc',
    ],
    hints: [
      'Run `cat /infra/azure-rbac.json` or inspect the Config Editor to review the current `roleDefinitionName` and `scope`.',
      'Change `roleDefinitionName` from `"Owner"` to `"Key Vault Secrets User"`.',
      'Narrow `scope` to include `/resourceGroups/rg-prod-app/providers/Microsoft.KeyVault/vaults/kv-prod-01`.',
    ],
    referenceApproach: [
      'Inspect the over-privileged subscription-level Owner assignment.',
      'Replace `Owner` with `Key Vault Secrets User`.',
      'Scope strictly to the target Key Vault resource ID `kv-prod-01`.',
    ],
    configFilePath: '/infra/azure-rbac.json',
    configLanguage: 'json',
    initialConfig: `{
  "principalType": "ManagedIdentity",
  "principalName": "mi-checkout-deploy",
  "roleDefinitionName": "Owner",
  "scope": "/subscriptions/00000000-1111-2222-3333-444444444444"
}
`,
    virtualFilesystem: {
      '/infra/azure-rbac.json': `{"principalName":"mi-checkout-deploy","roleDefinitionName":"Owner","scope":"/subscriptions/00000000-1111-2222-3333-444444444444"}\n`,
    },
    initialState: createBaseState({
      hostname: 'az-sec-audit',
      cloud: {
        azureRbacAssignments:
          'Principal: mi-checkout-deploy | Role: Owner [EXCESSIVE] | Scope: /subscriptions/00000000-1111-2222-3333-444444444444',
      },
    }),
    labChecks: [
      {
        id: 'inspect-rbac',
        label: 'Reviewed RBAC config file or CLI output',
        failureHint: 'Run `cat /infra/azure-rbac.json` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(cat|az\s+role)/i),
      },
      {
        id: 'least-priv-role',
        label: 'Changed role from Owner to Key Vault Secrets User',
        failureHint: 'Set `roleDefinitionName` to `"Key Vault Secrets User"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return parsed?.roleDefinitionName === 'Key Vault Secrets User';
        },
      },
      {
        id: 'scoped-keyvault',
        label: 'Scoped assignment strictly to Key Vault kv-prod-01',
        failureHint: 'Include `/resourceGroups/rg-prod-app/providers/Microsoft.KeyVault/vaults/kv-prod-01` in `scope`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return String(parsed?.scope ?? '').includes(
            '/resourceGroups/rg-prod-app/providers/Microsoft.KeyVault/vaults/kv-prod-01'
          );
        },
      },
    ],
  },
  {
    id: 'azure-aks-ingress',
    title: 'Azure AKS Service & Ingress Routing Troubleshooting',
    topicTag: 'Azure AKS & Ingress',
    domain: 'cloud',
    cloudProvider: 'azure',
    difficulty: 'hard',
    summary:
      'AKS Ingress returns 404/502 because the Service selector targets `app: billing-v1` instead of running pod label `app: billing-api` and `targetPort` is `80` instead of container port `8080`.',
    acceptanceCriteria: [
      'Inspect AKS pods and services using `kubectl get pods` and `kubectl get svc`',
      'Fix Service selector to `app: billing-api`',
      'Fix Service `targetPort` to `8080`',
    ],
    promptQuestion:
      'Our AKS Ingress controller reports empty endpoints for `billing-svc` even though pods are Running. Explain how Azure CNI vs Kubenet networking works in AKS and fix `/infra/aks-service.yaml`.',
    followUpQuestions: {
      easy: [
        'How does a Kubernetes Service know which Pods should receive traffic?',
        'What is the difference between `port` and `targetPort` on a Service manifest?',
      ],
      medium: [
        'Compare Azure CNI Overlay vs traditional Azure CNI for VNet IP address exhaustion.',
        'How does CoreDNS resolve `billing-svc.prod.svc.cluster.local` inside AKS?',
      ],
      hard: [
        'Explain how Azure Application Gateway Ingress Controller (AGIC) updates backend pools when AKS pods scale rapidly.',
        'How do you troubleshoot intermittent CoreDNS timeouts in a high-QPS AKS cluster?',
      ],
    },
    keyConcepts: [
      'aks',
      'azure cni',
      'selector',
      'endpoints',
      'targetport',
      'coredns',
      'ingress',
      'agic',
      'clusterip',
      'ip exhaustion',
    ],
    hints: [
      'Run `kubectl get pods` and `kubectl get svc` to compare pod labels with the service selector.',
      'In `/infra/aks-service.yaml`, look at `selector.app` and `ports[0].targetPort`.',
      'Change `app: billing-v1` to `app: billing-api` and `targetPort: 80` to `targetPort: 8080`.',
    ],
    referenceApproach: [
      'Run `kubectl get pods` and `kubectl get svc` to find zero matching endpoints.',
      'Update selector to `app: billing-api`.',
      'Update `targetPort: 8080` to match the container listen port.',
    ],
    configFilePath: '/infra/aks-service.yaml',
    configLanguage: 'yaml',
    initialConfig: `apiVersion: v1
kind: Service
metadata:
  name: billing-svc
  namespace: prod
spec:
  type: ClusterIP
  selector:
    app: billing-v1
  ports:
    - name: http
      port: 80
      targetPort: 80
`,
    virtualFilesystem: {
      '/infra/aks-service.yaml': `kind: Service\nmetadata:\n  name: billing-svc\nspec:\n  selector:\n    app: billing-v1\n  ports:\n    - port: 80\n      targetPort: 80\n`,
    },
    initialState: createBaseState({
      hostname: 'aks-jumpbox',
      pods: [
        {
          name: 'billing-api-6f9c8b-x2k9p',
          namespace: 'prod',
          ready: '1/1',
          status: 'Running',
          restarts: 0,
          age: '18m',
          events: ['Normal Started: Container billing-api listening on :8080 (label app=billing-api)'],
          logs: ['[INFO] billing-api started on 0.0.0.0:8080', '[INFO] GET /healthz 200 OK'],
        },
      ],
      k8sServices: [
        {
          name: 'billing-svc',
          type: 'ClusterIP',
          clusterIp: '10.0.42.18',
          ports: '80/TCP -> 80',
          selector: 'app=billing-v1 (0 endpoints!)',
        },
      ],
    }),
    labChecks: [
      {
        id: 'aks-kubectl-check',
        label: 'Inspected AKS pods and services via kubectl',
        failureHint: 'Run `kubectl get pods` or `kubectl get svc`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^kubectl\s+(get|describe)/i),
      },
      {
        id: 'aks-selector',
        label: 'Fixed Service selector to app: billing-api',
        failureHint: 'Update `selector.app` from `billing-v1` to `billing-api`.',
        verify: ({ configContent }) => /app:\s*billing-api\b/.test(configContent),
      },
      {
        id: 'aks-targetport',
        label: 'Updated Service targetPort to 8080',
        failureHint: 'Set `targetPort: 8080`.',
        verify: ({ configContent }) => /targetPort:\s*8080\b/.test(configContent),
      },
    ],
  },

  // ================= GCP (4) =================
  {
    id: 'gcp-firewall-tags',
    title: 'GCP VPC Firewall Target Tag & Health Probe Mismatch',
    topicTag: 'GCP VPC Firewalls',
    domain: 'cloud',
    cloudProvider: 'gcp',
    difficulty: 'easy',
    summary:
      'Google Cloud HTTP(S) Load Balancer marks instances unhealthy because the firewall rule targets tag `web-legacy` instead of `web-prod` and omits GCP health-check probe ranges `35.191.0.0/16` and `130.211.0.0/22`.',
    acceptanceCriteria: [
      'Inspect GCP firewall rules with `gcloud compute firewall-rules list`',
      'Update `targetTags` to `["web-prod"]`',
      'Include GCP health check source ranges `35.191.0.0/16` and `130.211.0.0/22`',
    ],
    promptQuestion:
      'Our GCP Global HTTP(S) Load Balancer reports all backend instances UNHEALTHY even though port 8080 is healthy locally. Explain how GCP VPC Firewall target tags and health probe IP ranges work, then fix `/infra/gcp-firewall.json`.',
    followUpQuestions: {
      easy: [
        'Are GCP VPC networks regional or global, and what about subnets?',
        'Why do you have to explicitly allow Google Cloud health check ranges `35.191.0.0/16` and `130.211.0.0/22`?',
      ],
      medium: [
        'Why are Service Account-based firewall targets preferred over Network Tags for stronger security in GCP?',
        'What are GCP’s two implied VPC firewall rules and their priority (`65535`)?',
      ],
      hard: [
        'How does GCP Shared VPC allow central networking teams to control firewall policies across dozens of service projects?',
        'How do you SSH into private GCE VMs with no external IPs using IAP (`35.235.240.0/20`)?',
      ],
    },
    keyConcepts: [
      'global vpc',
      'regional subnet',
      'target tag',
      'service account',
      '35.191.0.0/16',
      '130.211.0.0/22',
      'implied deny',
      'iap',
      'health check',
    ],
    hints: [
      'Run `gcloud compute firewall-rules list` to inspect the mismatched target tag and missing probe ranges.',
      'In `/infra/gcp-firewall.json`, update `targetTags` to `["web-prod"]`.',
      'Add `"35.191.0.0/16"` and `"130.211.0.0/22"` to `sourceRanges` for port `8080`.',
    ],
    referenceApproach: [
      'Run `gcloud compute firewall-rules list` to confirm target tag mismatch.',
      'Update `targetTags` to `["web-prod"]`.',
      'Set `sourceRanges` to include `"35.191.0.0/16"` and `"130.211.0.0/22"`.',
    ],
    configFilePath: '/infra/gcp-firewall.json',
    configLanguage: 'json',
    initialConfig: `{
  "name": "allow-lb-health-checks",
  "network": "prod-global-vpc",
  "direction": "INGRESS",
  "priority": 1000,
  "targetTags": ["web-legacy"],
  "sourceRanges": ["10.0.0.0/8"],
  "allowed": [
    { "IPProtocol": "tcp", "ports": ["8080"] }
  ]
}
`,
    virtualFilesystem: {
      '/infra/gcp-firewall.json': `{"name":"allow-lb-health-checks","targetTags":["web-legacy"],"sourceRanges":["10.0.0.0/8"]}\n`,
    },
    initialState: createBaseState({
      hostname: 'gcp-cloudshell',
      cloud: {
        gcpFirewallRules:
          'NAME                   NETWORK          DIRECTION  SRC_RANGES   TARGET_TAGS\nallow-lb-health-checks prod-global-vpc  INGRESS    10.0.0.0/8   web-legacy\n[WARN] Active GCE backend instances use tag: web-prod\n[WARN] Missing GCP health probe ranges: 35.191.0.0/16, 130.211.0.0/22',
      },
    }),
    labChecks: [
      {
        id: 'gcloud-fw-list',
        label: 'Listed GCP firewall rules via gcloud CLI',
        failureHint: 'Run `gcloud compute firewall-rules list`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^gcloud\s+compute\s+firewall-rules\s+list/i),
      },
      {
        id: 'gcp-target-tag',
        label: 'Updated targetTags to include web-prod',
        failureHint: 'Replace `"web-legacy"` with `"web-prod"` in `targetTags`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const tags = (parsed?.targetTags as string[] | undefined) ?? [];
          return tags.includes('web-prod') && !tags.includes('web-legacy');
        },
      },
      {
        id: 'gcp-probe-ranges',
        label: 'Allowed GCP health probe ranges 35.191.0.0/16 and 130.211.0.0/22',
        failureHint: 'Include both `"35.191.0.0/16"` and `"130.211.0.0/22"` in `sourceRanges`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const ranges = (parsed?.sourceRanges as string[] | undefined) ?? [];
          return (
            ranges.includes('35.191.0.0/16') && ranges.includes('130.211.0.0/22')
          );
        },
      },
    ],
  },
  {
    id: 'gcp-iam-sa',
    title: 'GCP Cloud IAM Service Account Least-Privilege Fix',
    topicTag: 'GCP Cloud IAM',
    domain: 'cloud',
    cloudProvider: 'gcp',
    difficulty: 'medium',
    summary:
      'A Cloud Run / GKE worker service account holds the primitive `roles/editor` binding instead of the predefined least-privilege `roles/storage.objectViewer` role and uses an exported JSON key instead of Workload Identity.',
    acceptanceCriteria: [
      'Replace primitive `roles/editor` with `roles/storage.objectViewer`',
      'Enable `workloadIdentityFederation: true` and `exportedJsonKeyAllowed: false`',
    ],
    promptQuestion:
      'An audit found a GCP service account with `roles/editor` and a long-lived JSON key file checked into CI. Explain primitive vs predefined vs custom roles and Workload Identity, then fix `/infra/gcp-iam.json`.',
    followUpQuestions: {
      easy: [
        'Why does Google Cloud strongly discourage primitive roles (`roles/owner`, `roles/editor`) in production?',
        'What risks come from downloading static Service Account JSON keys?',
      ],
      medium: [
        'How does GKE Workload Identity Federation map a Kubernetes ServiceAccount to a GCP IAM ServiceAccount?',
        'Explain GCP IAM hierarchy: Organization → Folder → Project → Resource.',
      ],
      hard: [
        'How do IAM Conditions (`request.time`, `resource.name.startsWith(...)`) restrict access without proliferating custom roles?',
        'How would you revoke and rotate a leaked GCP service account key immediately while minimizing outage?',
      ],
    },
    keyConcepts: [
      'least privilege',
      'primitive role',
      'predefined role',
      'workload identity',
      'service account',
      'iam hierarchy',
      'storage.objectviewer',
      'json key',
      'iam conditions',
    ],
    hints: [
      'Inspect `/infra/gcp-iam.json` using `cat /infra/gcp-iam.json` or the Config Editor.',
      'Replace `"roles/editor"` with `"roles/storage.objectViewer"`.',
      'Set `workloadIdentityFederation: true` and `exportedJsonKeyAllowed: false`.',
    ],
    referenceApproach: [
      'Inspect the over-broad primitive `roles/editor` binding.',
      'Switch `role` to `roles/storage.objectViewer`.',
      'Enable `workloadIdentityFederation: true` and forbid exported JSON keys.',
    ],
    configFilePath: '/infra/gcp-iam.json',
    configLanguage: 'json',
    initialConfig: `{
  "member": "serviceAccount:report-reader@acme-prod.iam.gserviceaccount.com",
  "role": "roles/editor",
  "workloadIdentityFederation": false,
  "exportedJsonKeyAllowed": true
}
`,
    virtualFilesystem: {
      '/infra/gcp-iam.json': `{"member":"serviceAccount:report-reader@acme-prod.iam.gserviceaccount.com","role":"roles/editor"}\n`,
    },
    initialState: createBaseState({
      hostname: 'gcp-sec-audit',
      cloud: {
        gcpIamBindings:
          'SA: report-reader@acme-prod.iam.gserviceaccount.com | Role: roles/editor [CRITICAL] | KeyAuth: static JSON key',
      },
    }),
    labChecks: [
      {
        id: 'inspect-gcp-iam',
        label: 'Inspected GCP IAM configuration',
        failureHint: 'Run `cat /infra/gcp-iam.json` in the terminal.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^(cat|gcloud\s+iam|gcloud\s+projects)/i),
      },
      {
        id: 'predefined-role',
        label: 'Replaced roles/editor with roles/storage.objectViewer',
        failureHint: 'Set `"role": "roles/storage.objectViewer"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return parsed?.role === 'roles/storage.objectViewer';
        },
      },
      {
        id: 'workload-identity-only',
        label: 'Enabled Workload Identity Federation and disabled exported JSON keys',
        failureHint: 'Set `workloadIdentityFederation: true` and `exportedJsonKeyAllowed: false`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return (
            parsed?.workloadIdentityFederation === true &&
            parsed?.exportedJsonKeyAllowed === false
          );
        },
      },
    ],
  },
  {
    id: 'gcp-gke-selector',
    title: 'GCP GKE Service Selector & Container Port Mismatch',
    topicTag: 'GCP GKE Networking',
    domain: 'cloud',
    cloudProvider: 'gcp',
    difficulty: 'medium',
    summary:
      'GKE Service `orders-svc` has zero endpoints because its selector `tier: frontend` does not match the running pods (`app: orders-api`) and `targetPort` is `3000` instead of `8080`.',
    acceptanceCriteria: [
      'Inspect GKE pods and services using `kubectl get pods` and `kubectl get svc`',
      'Match Service selector to `app: orders-api`',
      'Update `targetPort` to `8080`',
    ],
    promptQuestion:
      'Traffic to our GKE internal service `orders-svc` fails with connection refused even though pods are healthy. Explain VPC-native GKE (alias IP ranges) and Network Endpoint Groups (NEGs), then repair `/infra/gke-service.yaml`.',
    followUpQuestions: {
      easy: [
        'How can you verify in `kubectl` whether a Service has discovered any Pod endpoints?',
        'What is the difference between `ClusterIP`, `NodePort`, and `LoadBalancer` services in GKE?',
      ],
      medium: [
        'Why do Container-Native Load Balancing NEGs avoid an extra kube-proxy network hop?',
        'How do GKE Secondary IP Ranges separate Pod CIDRs from Service CIDRs?',
      ],
      hard: [
        'Compare GKE Standard vs Autopilot security posture and node pool autoscaling behavior under traffic spikes.',
        'How does GKE Dataplane V2 (Cilium / eBPF) improve NetworkPolicy observability compared to iptables?',
      ],
    },
    keyConcepts: [
      'gke',
      'vpc-native',
      'alias ip',
      'neg',
      'selector',
      'endpoints',
      'targetport',
      'dataplane v2',
      'kube-proxy',
    ],
    hints: [
      'Run `kubectl get pods` and `kubectl get svc` to verify the pod label (`app=orders-api`) and listen port (`8080`).',
      'Look at `/infra/gke-service.yaml`: `selector` has `tier: frontend` and `targetPort: 3000`.',
      'Change selector to `app: orders-api` and `targetPort: 8080`.',
    ],
    referenceApproach: [
      'Run `kubectl get pods` and `kubectl get svc` to spot the mismatch.',
      'Fix selector to `app: orders-api`.',
      'Fix `targetPort: 8080`.',
    ],
    configFilePath: '/infra/gke-service.yaml',
    configLanguage: 'yaml',
    initialConfig: `apiVersion: v1
kind: Service
metadata:
  name: orders-svc
spec:
  type: ClusterIP
  selector:
    tier: frontend
  ports:
    - port: 80
      targetPort: 3000
`,
    virtualFilesystem: {
      '/infra/gke-service.yaml': `kind: Service\nmetadata:\n  name: orders-svc\nspec:\n  selector:\n    tier: frontend\n`,
    },
    initialState: createBaseState({
      hostname: 'gke-ops',
      pods: [
        {
          name: 'orders-api-55d8f-l9m2a',
          namespace: 'default',
          ready: '1/1',
          status: 'Running',
          restarts: 0,
          age: '42m',
          events: ['Normal Started: orders-api listening on :8080 (labels: app=orders-api)'],
          logs: ['Listening on 0.0.0.0:8080'],
        },
      ],
      k8sServices: [
        {
          name: 'orders-svc',
          type: 'ClusterIP',
          clusterIp: '10.64.12.9',
          ports: '80/TCP -> 3000',
          selector: 'tier=frontend (0 endpoints!)',
        },
      ],
    }),
    labChecks: [
      {
        id: 'gke-inspect',
        label: 'Inspected GKE pods/services with kubectl',
        failureHint: 'Run `kubectl get pods` or `kubectl get svc`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^kubectl\s+(get|describe)/i),
      },
      {
        id: 'gke-selector-fix',
        label: 'Matched selector to app: orders-api',
        failureHint: 'Replace `tier: frontend` with `app: orders-api`.',
        verify: ({ configContent }) => /app:\s*orders-api\b/.test(configContent),
      },
      {
        id: 'gke-port-fix',
        label: 'Updated targetPort to 8080',
        failureHint: 'Change `targetPort: 3000` to `targetPort: 8080`.',
        verify: ({ configContent }) => /targetPort:\s*8080\b/.test(configContent),
      },
    ],
  },
  {
    id: 'gcp-cloud-nat',
    title: 'GCP Private Subnet Cloud NAT & Private Google Access',
    topicTag: 'GCP Cloud NAT',
    domain: 'cloud',
    cloudProvider: 'gcp',
    difficulty: 'hard',
    summary:
      'Private GKE nodes in `subnet-us-central1-priv` cannot reach external registries or Google APIs because Cloud NAT covers `LIST_OF_SUBNETWORKS` with an empty list and `privateIpGoogleAccess` is disabled.',
    acceptanceCriteria: [
      'Inspect subnets using `gcloud compute networks subnets list`',
      'Enable `privateIpGoogleAccess: true` on `subnet-us-central1-priv`',
      'Include `subnet-us-central1-priv` in Cloud NAT subnetworks (or `ALL_SUBNETWORKS_ALL_IP_RANGES`)',
    ],
    promptQuestion:
      'Private GKE nodes without external IPs cannot pull external dependencies or reach GCS/Artifact Registry. Explain Cloud Router + Cloud NAT vs Private Google Access in GCP, and fix `/infra/cloud-nat.json`.',
    followUpQuestions: {
      easy: [
        'Does GCP Cloud NAT allow unsolicited inbound connections from the internet?',
        'Why is Private Google Access preferred for reaching GCS and BigQuery instead of hair-pinning through public NAT?',
      ],
      medium: [
        'What is Cloud NAT port exhaustion, and how does Dynamic Port Allocation solve it?',
        'Why must Cloud NAT cover secondary IP ranges when serving VPC-native GKE pods?',
      ],
      hard: [
        'Compare Private Google Access, Private Service Connect (PSC), and VPC Service Controls for exfiltration defense.',
        'How do you monitor NAT dropped packets and allocated ports in Cloud Monitoring before an outage hits?',
      ],
    },
    keyConcepts: [
      'cloud nat',
      'cloud router',
      'private google access',
      'secondary ip range',
      'port exhaustion',
      'dynamic port allocation',
      'private service connect',
      'egress',
    ],
    hints: [
      'Run `gcloud compute networks subnets list` to verify Private Google Access status.',
      'In `/infra/cloud-nat.json`, set `privateIpGoogleAccess: true`.',
      'Update `sourceSubnetworkIpRangesToNat` to `"ALL_SUBNETWORKS_ALL_IP_RANGES"` or add `"subnet-us-central1-priv"` to `subnetworks`.',
    ],
    referenceApproach: [
      'Run `gcloud compute networks subnets list` to check `PRIVATE_IPV6_GOOGLE_ACCESS` / `privateIpGoogleAccess`.',
      'Enable `privateIpGoogleAccess: true`.',
      'Attach `subnet-us-central1-priv` (including secondary pod ranges) to Cloud NAT.',
    ],
    configFilePath: '/infra/cloud-nat.json',
    configLanguage: 'json',
    initialConfig: `{
  "subnet": "subnet-us-central1-priv",
  "region": "us-central1",
  "privateIpGoogleAccess": false,
  "cloudNat": {
    "router": "prod-cloud-router",
    "sourceSubnetworkIpRangesToNat": "LIST_OF_SUBNETWORKS",
    "subnetworks": []
  }
}
`,
    virtualFilesystem: {
      '/infra/cloud-nat.json': `{"subnet":"subnet-us-central1-priv","privateIpGoogleAccess":false,"subnetworks":[]}\n`,
    },
    initialState: createBaseState({
      hostname: 'gcp-cloudshell',
      cloud: {
        gcpSubnets:
          'NAME                      REGION       RANGE          PRIVATE_GOOGLE_ACCESS\nsubnet-us-central1-priv   us-central1  10.30.1.0/24   False  [WARN]\nCloudNAT prod-nat: subnetworks=[] (0 subnets attached)',
      },
    }),
    labChecks: [
      {
        id: 'gcloud-subnets',
        label: 'Inspected GCP subnets using gcloud CLI',
        failureHint: 'Run `gcloud compute networks subnets list`.',
        verify: ({ commandHistory }) =>
          ranCommand(commandHistory, /^gcloud\s+compute\s+networks\s+subnets\s+list/i),
      },
      {
        id: 'enable-pga',
        label: 'Enabled privateIpGoogleAccess on private subnet',
        failureHint: 'Set `privateIpGoogleAccess: true`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          return parsed?.privateIpGoogleAccess === true;
        },
      },
      {
        id: 'attach-nat-subnet',
        label: 'Attached private subnet to Cloud NAT',
        failureHint: 'Add `"subnet-us-central1-priv"` to `cloudNat.subnetworks` or set `sourceSubnetworkIpRangesToNat` to `"ALL_SUBNETWORKS_ALL_IP_RANGES"`.',
        verify: ({ configContent }) => {
          const parsed = parseJsonSafe(configContent);
          const nat = parsed?.cloudNat as Record<string, unknown> | undefined;
          const list = (nat?.subnetworks as string[] | undefined) ?? [];
          return (
            nat?.sourceSubnetworkIpRangesToNat === 'ALL_SUBNETWORKS_ALL_IP_RANGES' ||
            list.includes('subnet-us-central1-priv')
          );
        },
      },
    ],
  },

  // ================= GENERAL / MULTI-CLOUD (2) =================
  {
    id: 'gen-multi-az-ha',
    title: 'Multi-AZ High Availability & SPOF Elimination',
    topicTag: 'Multi-AZ HA & DR',
    domain: 'cloud',
    cloudProvider: 'general',
    difficulty: 'medium',
    summary:
      'A production architecture spec has single points of failure: compute runs only in `az-1`, database `multiAz` is `false`, and backup RPO is unconfigured. Eliminate all single-AZ bottlenecks.',
    acceptanceCriteria: [
      'Spread compute across at least 2 Availability Zones (`minReplicas >= 2`)',
      'Enable `database.multiAz: true` with automated failover',
      'Set cross-zone load balancing and automated backup retention (`>= 7` days)',
    ],
    promptQuestion:
      'An entire Availability Zone goes dark during peak traffic and our app suffers a 40-minute outage. Explain RPO vs RTO, active-active vs active-passive failover, and eliminate every single point of failure in `/infra/ha-topology.yaml`.',
    followUpQuestions: {
      easy: [
        'What is the difference between RPO (Recovery Point Objective) and RTO (Recovery Time Objective)?',
        'Why is placing two instances in the same Availability Zone not true High Availability?',
      ],
      medium: [
        'Explain the trade-offs between synchronous Multi-AZ DB replication and asynchronous Cross-Region replication.',
        'How does zonal isolation (circuit breaking or zonal shift) prevent a grey failure in one AZ from degrading the whole fleet?',
      ],
      hard: [
        'How do you design an active-active multi-region system while avoiding split-brain writes and respecting CAP theorem constraints?',
        'Calculate your error budget for a 99.95% monthly SLO and decide when to freeze risky infra deployments.',
      ],
    },
    keyConcepts: [
      'multi-az',
      'spof',
      'rpo',
      'rto',
      'failover',
      'synchronous replication',
      'active-active',
      'load balancer',
      'slo',
      'split-brain',
    ],
    hints: [
      'Inspect `/infra/ha-topology.yaml` with `cat /infra/ha-topology.yaml` or in the Config Editor.',
      'Add at least a second zone (`az-2`) under `availabilityZones` and set `minReplicas: 2` (or higher).',
      'Set `database.multiAz: true`, `automatedFailover: true`, and `backupRetentionDays: 7` (or higher).',
    ],
    referenceApproach: [
      'Spread `availabilityZones` across `[az-1, az-2]` (or 3 AZs) with `minReplicas >= 2`.',
      'Enable `database.multiAz: true` and `automatedFailover: true`.',
      'Ensure `backupRetentionDays >= 7` and `crossZoneLoadBalancing: true`.',
    ],
    configFilePath: '/infra/ha-topology.yaml',
    configLanguage: 'yaml',
    initialConfig: `service: checkout-platform
compute:
  availabilityZones:
    - az-1
  minReplicas: 1
  crossZoneLoadBalancing: false
database:
  engine: postgres
  multiAz: false
  automatedFailover: false
  backupRetentionDays: 0
`,
    virtualFilesystem: {
      '/infra/ha-topology.yaml': `compute:\n  availabilityZones: [az-1]\n  minReplicas: 1\ndatabase:\n  multiAz: false\n`,
    },
    initialState: createBaseState({ hostname: 'arch-review' }),
    labChecks: [
      {
        id: 'multi-az-compute',
        label: 'Distributed compute across at least 2 Availability Zones with minReplicas >= 2',
        failureHint: 'Add `az-2` (or more zones) and set `minReplicas: 2` or higher.',
        verify: ({ configContent }) => {
          const hasAz2 = /az-2|us-.*b|zone-2/i.test(configContent);
          const repMatch = configContent.match(/minReplicas:\s*(\d+)/);
          const reps = repMatch ? Number(repMatch[1]) : 0;
          return hasAz2 && reps >= 2;
        },
      },
      {
        id: 'multi-az-db',
        label: 'Enabled Multi-AZ database with automated failover',
        failureHint: 'Set `multiAz: true` and `automatedFailover: true`.',
        verify: ({ configContent }) =>
          /multiAz:\s*true/i.test(configContent) &&
          /automatedFailover:\s*true/i.test(configContent),
      },
      {
        id: 'backups-and-lb',
        label: 'Enabled cross-zone load balancing and >= 7-day backup retention',
        failureHint: 'Set `crossZoneLoadBalancing: true` and `backupRetentionDays: 7` (or higher).',
        verify: ({ configContent }) => {
          const daysMatch = configContent.match(/backupRetentionDays:\s*(\d+)/);
          const days = daysMatch ? Number(daysMatch[1]) : 0;
          return /crossZoneLoadBalancing:\s*true/i.test(configContent) && days >= 7;
        },
      },
    ],
  },
  {
    id: 'gen-zero-downtime',
    title: 'Zero-Downtime Rollout, Readiness Probes & Rollback Guardrails',
    topicTag: 'Zero-Downtime Deployments',
    domain: 'cloud',
    cloudProvider: 'general',
    difficulty: 'hard',
    summary:
      'Every production deployment drops 5% of in-flight requests because the rollout uses `Recreate` strategy, skips readiness probes, and lacks graceful `terminationGracePeriodSeconds` / rollback triggers.',
    acceptanceCriteria: [
      'Switch deployment strategy from `Recreate` to `RollingUpdate` with `maxUnavailable: 0`',
      'Define a `readinessProbe` on `/healthz`',
      'Configure `terminationGracePeriodSeconds` (>= 30) and `rollbackOnFailure: true`',
    ],
    promptQuestion:
      'Every release causes brief 502 spikes for active users. Walk me through graceful shutdown (`SIGTERM`, connection draining, preStop hooks), readiness probes, and canary/blue-green rollouts, then fix `/infra/rollout-policy.yaml`.',
    followUpQuestions: {
      easy: [
        'What is the difference between a liveness probe and a readiness probe?',
        'Why does a `Recreate` rollout strategy cause downtime?',
      ],
      medium: [
        'Why can in-flight HTTP requests still get dropped during a RollingUpdate even if your app handles `SIGTERM`?',
        'Compare Canary deployments vs Blue-Green deployments for database schema changes.',
      ],
      hard: [
        'Explain how `PodDisruptionBudget`, `maxUnavailable: 0`, `preStop sleep`, and load balancer deregistration delay work together for true zero-drop deployments.',
        'How do you design backward-compatible expand-and-contract DB migrations so automated rollbacks never break?',
      ],
    },
    keyConcepts: [
      'rollingupdate',
      'maxunavailable',
      'readiness probe',
      'sigterm',
      'connection draining',
      'graceful shutdown',
      'canary',
      'blue-green',
      'rollback',
      'pdb',
    ],
    hints: [
      'Check `/infra/rollout-policy.yaml`: notice `strategy: Recreate` and `maxUnavailable: 100%`.',
      'Switch to `strategy: RollingUpdate`, `maxUnavailable: 0`, and enable `readinessProbe.path: /healthz`.',
      'Set `terminationGracePeriodSeconds: 30` (or more) and `rollbackOnFailure: true`.',
    ],
    referenceApproach: [
      'Change `strategy` to `RollingUpdate` with `maxUnavailable: 0` and `maxSurge: 1`.',
      'Configure `readinessProbe` targeting `/healthz`.',
      'Set `terminationGracePeriodSeconds >= 30` and `rollbackOnFailure: true`.',
    ],
    configFilePath: '/infra/rollout-policy.yaml',
    configLanguage: 'yaml',
    initialConfig: `deployment: payments-api
strategy: Recreate
maxUnavailable: 100%
maxSurge: 0
readinessProbe:
  enabled: false
  path: ""
terminationGracePeriodSeconds: 0
rollbackOnFailure: false
`,
    virtualFilesystem: {
      '/infra/rollout-policy.yaml': `strategy: Recreate\nmaxUnavailable: 100%\nterminationGracePeriodSeconds: 0\n`,
    },
    initialState: createBaseState({ hostname: 'release-gate' }),
    labChecks: [
      {
        id: 'rolling-update-zero-unavail',
        label: 'Switched strategy to RollingUpdate with maxUnavailable: 0',
        failureHint: 'Set `strategy: RollingUpdate` and `maxUnavailable: 0`.',
        verify: ({ configContent }) =>
          /strategy:\s*RollingUpdate/i.test(configContent) &&
          /maxUnavailable:\s*0\b/.test(configContent),
      },
      {
        id: 'readiness-enabled',
        label: 'Enabled readinessProbe on /healthz',
        failureHint: 'Set `enabled: true` and `path: /healthz` under `readinessProbe`.',
        verify: ({ configContent }) =>
          /enabled:\s*true/i.test(configContent) &&
          /path:\s*"?\/healthz"?/.test(configContent),
      },
      {
        id: 'graceful-and-rollback',
        label: 'Configured graceful shutdown (>= 30s) and automatic rollback',
        failureHint: 'Set `terminationGracePeriodSeconds: 30` (or higher) and `rollbackOnFailure: true`.',
        verify: ({ configContent }) => {
          const grace = configContent.match(/terminationGracePeriodSeconds:\s*(\d+)/);
          const sec = grace ? Number(grace[1]) : 0;
          return sec >= 30 && /rollbackOnFailure:\s*true/i.test(configContent);
        },
      },
    ],
  },
];
