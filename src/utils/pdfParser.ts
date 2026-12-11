import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SKILL_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'AWS', regex: /\b(aws|amazon web services|ec2|s3|eks|route\s?53|cloudformation|alb|nlb|lambda)\b/i },
  { label: 'Azure', regex: /\b(azure|aks|vnet|entra|nsg|arm template|bicep|app gateway)\b/i },
  { label: 'GCP', regex: /\b(gcp|google cloud|gke|cloud run|cloud nat|bigquery|cloud armor)\b/i },
  { label: 'VPC & Subnetting', regex: /\b(vpc|subnet|cidr|vlan|vxlan|nat gateway|peering|transit gateway)\b/i },
  { label: 'TCP/IP & Routing', regex: /\b(tcp\/ip|bgp|ospf|mpls|routing|iptables|nftables|wireshark|tcpdump)\b/i },
  { label: 'DNS & TLS', regex: /\b(dns|tls|ssl|https|mtls|certificates|acm|let's encrypt)\b/i },
  { label: 'Load Balancing', regex: /\b(load balanc|haproxy|envoy|alb|nlb|nginx|traefik|cloudflare)\b/i },
  { label: 'Linux', regex: /\b(linux|ubuntu|rhel|centos|debian|systemd|bash|shell script|ssh)\b/i },
  { label: 'Docker', regex: /\b(docker|containerd|dockerfile|docker-compose|oci)\b/i },
  { label: 'Kubernetes', regex: /\b(kubernetes|k8s|kubectl|helm|argo\s?cd|istio|cilium|ingress)\b/i },
  { label: 'Terraform / IaC', regex: /\b(terraform|opentofu|pulumi|ansible|packer|iac|infrastructure as code)\b/i },
  { label: 'CI/CD', regex: /\b(ci\/cd|github actions|gitlab ci|jenkins|circleci|buildkite|pipelines)\b/i },
  { label: 'IAM & Security', regex: /\b(iam|rbac|zero trust|kms|vault|waf|security group|firewall|soc2)\b/i },
  { label: 'Observability', regex: /\b(prometheus|grafana|datadog|opentelemetry|elk|loki|cloudwatch|splunk)\b/i },
  { label: 'Nginx / Proxies', regex: /\b(nginx|reverse proxy|ingress controller|caddy|squid)\b/i },
];

export function extractInfraSkills(text: string): string[] {
  if (!text.trim()) return [];
  const matched: string[] = [];
  for (const item of SKILL_PATTERNS) {
    if (item.regex.test(text)) {
      matched.push(item.label);
    }
  }
  return matched;
}

export async function parseResumePdf(file: File): Promise<{
  text: string;
  pageCount: number;
  skills: string[];
}> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const maxPages = Math.min(pdf.numPages, 10);
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pageTexts.push(strings.join(' '));
  }

  const combinedText = pageTexts
    .join('\n\n')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    text: combinedText,
    pageCount: pdf.numPages,
    skills: extractInfraSkills(combinedText),
  };
}
