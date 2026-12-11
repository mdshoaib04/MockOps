import type { CloudProvider, DomainTrack } from '../types/interview';

export interface CloudProviderOption {
  id: CloudProvider;
  name: string;
  shortName: string;
  tagline: string;
  services: string[];
  sampleLab: string;
  cliSnippet: string;
}

export const CLOUD_PROVIDERS: CloudProviderOption[] = [
  {
    id: 'aws',
    name: 'Amazon Web Services (AWS)',
    shortName: 'AWS',
    tagline: 'VPC, IAM, EKS, ALB/NLB, Route 53, CloudWatch & Auto Scaling',
    services: [
      'VPC Subnets & Route Tables',
      'IAM Roles & STS',
      'EC2 / ALB / Target Groups',
      'EKS & Security Groups',
      'Route 53 & S3 Policies',
    ],
    sampleLab: 'Fix asymmetric private subnet egress and tighten ALB Security Group rules.',
    cliSnippet: '$ aws ec2 describe-route-tables --filters Name=vpc-id,Values=vpc-09a1c4\n> 0.0.0.0/0 -> nat-04b8e2 (blackhole)  # Fix NAT association',
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    shortName: 'Azure',
    tagline: 'VNets, NSGs, AKS, Application Gateway, Entra ID & Private Link',
    services: [
      'VNet Peering & UDRs',
      'NSG & ASG Priority Rules',
      'AKS & Azure CNI',
      'Application Gateway / WAF',
      'Managed Identities & Key Vault',
    ],
    sampleLab: 'Diagnose NSG deny-rule precedence blocking Private Endpoint DNS resolution.',
    cliSnippet: '$ az network nsg rule list -g prod-net-rg --nsg-name app-nsg -o table\n> Priority 110 DenyAllInbound overriding 200 AllowAppGw',
  },
  {
    id: 'gcp',
    name: 'Google Cloud (GCP)',
    shortName: 'GCP',
    tagline: 'Global VPCs, Cloud NAT, GKE, Cloud Load Balancing & IAM Bindings',
    services: [
      'Shared VPC & Firewall Rules',
      'GKE Autopilot / VPC-Native',
      'Cloud NAT & Cloud Router',
      'External HTTP(S) LB & NEG',
      'Workload Identity & Cloud Armor',
    ],
    sampleLab: 'Repair GKE pod egress via Cloud NAT and fix backend health-check firewall tags.',
    cliSnippet: '$ gcloud compute firewall-rules list --filter="network:prod-vpc"\n> missing 35.191.0.0/16 & 130.211.0.0/22 LB health probes',
  },
  {
    id: 'general',
    name: 'General / Multi-Cloud',
    shortName: 'General',
    tagline: 'Provider-agnostic cloud design, HA/DR, FinOps, Zero Trust & IaC',
    services: [
      'Multi-AZ & Multi-Region HA',
      'Zero-Trust Identity & Secrets',
      'Object Storage & CDN Caching',
      'Observability (SLI/SLO/Error Budgets)',
      'Cloud Cost & Egress Trade-offs',
    ],
    sampleLab: 'Design an active-active failover topology with RPO < 5 min and DNS TTL guardrails.',
    cliSnippet: '$ terraform plan -var="multi_region=true"\n> Plan: 4 to add, 1 to change, 0 to destroy (cross-region failover)',
  },
];

export interface TrackOverview {
  id: Exclude<DomainTrack, 'full_mix'>;
  title: string;
  eyebrow: string;
  summary: string;
  topics: string[];
  labExamples: string[];
  sampleCommand: string;
}

export const DOMAIN_TRACKS: TrackOverview[] = [
  {
    id: 'networking',
    title: 'Networking',
    eyebrow: 'L2–L7 · Packet-Level Mastery',
    summary:
      'Prove you can reason from ARP and CIDR math all the way to BGP peering, DNS resolution, TLS handshakes, and reverse-proxy timeouts.',
    topics: [
      'TCP/IP & Handshake States',
      'Subnetting & CIDR Planning',
      'DNS (A, CNAME, NS, TTL)',
      'Routing Tables & BGP',
      'Firewalls, NAT & ACLs',
      'L4 / L7 Load Balancers',
    ],
    labExamples: [
      'Calculate non-overlapping /24 subnets for a 3-tier VPC without wasting address space',
      'Trace why dig succeeds over UDP/53 while curl fails with TLS handshake timeout',
      'Debug iptables / security group rules causing intermittent asymmetric routing',
    ],
    sampleCommand:
      '$ ip route get 10.24.4.18 && ss -tulpn | grep :443\n10.24.4.18 via 10.24.0.1 dev eth0 src 10.24.1.12',
  },
  {
    id: 'cloud',
    title: 'Cloud Platforms',
    eyebrow: 'AWS · Azure · GCP · Multi-Cloud',
    summary:
      'Targeted cloud architecture and troubleshooting rounds tailored to your chosen provider—or provider-agnostic multi-cloud fundamentals.',
    topics: [
      'VPC / VNet Isolation & Peering',
      'IAM Least Privilege & Federation',
      'Managed Load Balancing & WAF',
      'Auto Scaling & High Availability',
      'Private Endpoints & Egress Control',
      'Disaster Recovery & Cost Trade-offs',
    ],
    labExamples: [
      'Audit an overly permissive IAM / RBAC policy and rewrite it with scoped resource ARNs',
      'Fix a broken private-subnet egress path across NAT, route tables, and firewall rules',
      'Evaluate multi-AZ failover behavior and cross-zone data transfer implications',
    ],
    sampleCommand:
      '$ cloud-check --provider=aws --verify=iam,vpc-routes\n[WARN] s3:* on Resource "*" detected — scope to bucket ARN',
  },
  {
    id: 'devops',
    title: 'DevOps & SRE',
    eyebrow: 'Linux · Containers · IaC · CI/CD',
    summary:
      'Hands-on debugging across Linux systems, Docker builds, Kubernetes workloads, Terraform state, GitHub/GitLab pipelines, and Nginx.',
    topics: [
      'Linux Processes, systemd & Disk I/O',
      'Docker Multi-Stage & Networking',
      'Kubernetes Pods, Services & Ingress',
      'CI/CD Pipelines & Rollback Safety',
      'Terraform Modules & State Locks',
      'Nginx Reverse Proxy & TLS Configs',
    ],
    labExamples: [
      'Resolve CrashLoopBackOff caused by misconfigured liveness probe and missing ConfigMap key',
      'Optimize a bloated Dockerfile and fix non-root permission errors at runtime',
      'Repair an Nginx upstream 502 Bad Gateway and add graceful zero-downtime reloads',
    ],
    sampleCommand:
      '$ kubectl describe pod api-7d9c8 | tail -n 6\nWarning  Unhealthy  Readiness probe failed: HTTP 503 on :8080/healthz',
  },
];

export const TRACK_LABELS: Record<DomainTrack, string> = {
  networking: 'Networking',
  cloud: 'Cloud Architecture',
  devops: 'DevOps & SRE',
  full_mix: 'Full Infrastructure Mix',
};

export const CLOUD_PROVIDER_LABELS: Record<CloudProvider, string> = {
  aws: 'AWS',
  azure: 'Azure',
  gcp: 'Google Cloud (GCP)',
  general: 'General (Multi-Cloud)',
};
