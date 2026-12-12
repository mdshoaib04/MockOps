<p align="center">
  <img src="./public/mockops-logo.jpg" alt="MockOps — AI Interview & Infra Labs" width="240" />
</p>

# MockOps — Free Cloud, Networking & DevOps Interview Studio

**MockOps** is a 100% free, zero-API, client-side web application for **Networking, Cloud (AWS, Azure, Google Cloud / GCP, General Multi-Cloud), and DevOps** interview & hands-on lab preparation. Designed for both **non-technical freshers** taking their very first infrastructure interview and experienced engineers preparing for Real Round and Bar-raiser technical loops.

Everything runs **100% locally in the browser** using native Web Speech APIs (`window.speechSynthesis` & `SpeechRecognition`), `xterm.js`, CodeMirror, `pdfjs-dist`, and `localStorage`—with **zero paid API keys**, **zero backend servers**, and **zero heavy installs**.

---

## Key Features

- **Beginner (Non-Tech Fresher) Learn-First Track (6 Labs):**
  - Plain-English **Simple Concept Notes** using everyday analogies (IP = house address, DNS = phonebook, VPC/Subnet = private rooms in a building, Security Group = building security guard, Cloud Storage = locked digital locker, Docker = packed lunchbox).
  - Ultra-simple terminal commands (`pwd`, `ls`, `cat`, `ping`, `curl`) and gentle 1-line config edits.
- **31 Interactive Hands-On Scenarios & Spoken Interview Rounds:**
  - **Networking (7):** IP/DNS Basics, CIDR & Subnet Masking, DNS `NXDOMAIN`, Static Routing Gateways, `iptables` Stateful Firewalls, TLS/443 Certificate Chains, and HAProxy L7 503/502 Health Checks.
  - **AWS Cloud (5):** Security Guard Basics, Security Groups vs NACLs (RDS 5432), IAM Least Privilege, Private Subnet NAT Gateway + ALB Health, and S3 Public Exposure / TLS / KMS Encryption.
  - **Microsoft Azure (5):** VNet Rooms Basics, NSG Priority Precedence, VNet Peering & Gateway Transit, Entra ID / RBAC Key Vault Scope, and AKS Service & Ingress Routing.
  - **Google Cloud / GCP (5):** Cloud Storage Locker Basics, VPC Firewall Target Tags & Probe Ranges, Cloud IAM & Workload Identity, GKE Service Selector/Port, and Cloud NAT + Private Google Access.
  - **General / Multi-Cloud (3):** Cloud Backups Basics, Multi-AZ High Availability & SPOF Elimination, and Zero-Downtime RollingUpdate & Rollback Guardrails.
  - **DevOps & Linux (6):** Linux & Docker Basics, Nginx 502 Reverse Proxy, Dockerfile Security & Pinning, Kubernetes `CrashLoopBackOff` / Probes / Resource Limits, Linux `systemd` Unit Recovery, and Terraform (`main.tf`) Security & Remote State Hardening.
- **6 AI Interviewer Personas with Indian Portraits & Live Call Frame:**
  - **Beginner & Warm-up:** *Arjun* (patient, foundations first) & *Tanya* (guided hints when you stall)
  - **Real Round:** *Samarth* (wants concrete specifics) & *Riddhi* (cross-questions every architectural choice)
  - **Bar-raiser:** *Vivan* (security & blast radius first) & *Shreya* (edge-case pressure, minimal hints)
  - Features calm Sakshaat-style video call presence with subtle speaking motion, voice-wave status, and ranked OS/browser TTS voice selection (no distorted fake lip-sync).
- **Interactive Browser Sandbox:**
  - Simulated Linux, Networking, Docker, Kubernetes, Terraform, AWS, Azure, and GCP CLI powered by `@xterm/xterm` + `@xterm/addon-fit` (with Up/Down command history & Tab autocomplete).
  - Live Config/YAML/JSON/HCL editor powered by `@uiw/react-codemirror` synced directly with `cat` and deterministic **Run Lab Checks**.
  - Built-in **CIDR & Subnet Calculator** with subnet splitting.
- **Local PDF Resume Defense & Honest Scorecard:**
  - Upload any resume PDF locally via `pdfjs-dist` (auto-detects AWS, Azure, GCP, Docker, Kubernetes, Terraform, Linux, Networking skills without uploading to any server).
  - Instant `0–100` scorecard with Hiring Verdict (`Strong Hire`, `Hire`, `Lean Hire`, `Needs Practice`), behavioral telemetry (average words/answer, think-aloud narration %, hints used, lab pass ratio), and structured **What went well**, **What held you back**, and **Fix this first** coaching—plus a persistent local **Progress Dashboard** with one-click weak-topic drills.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (strict mode), Vite 6, React Router v7
- **Styling:** Tailwind CSS v4 (`Playfair Display` + `Plus Jakarta Sans` + `JetBrains Mono`)
- **Browser Sandbox:** `@xterm/xterm`, `@xterm/addon-fit`, `@uiw/react-codemirror`, `@codemirror/lang-json`, `@codemirror/lang-yaml`
- **Local Voice & Resume Parsing:** Native `window.speechSynthesis`, `SpeechRecognition` / `webkitSpeechRecognition`, `pdfjs-dist`, `localStorage`

---

## Run Locally

```bash
git clone https://github.com/mdshoaib04/MockOps.git
cd MockOps
npm install
npm run dev
```

Open **http://localhost:5173** in Chrome or Microsoft Edge (recommended for the clearest local `Natural` / `Enhanced` browser voices and `SpeechRecognition` mic support; keyboard-only fallback works on all browsers).

### Production Build & Type Check

```bash
npm run lint
npm run build
```

---

## Free Static Deployment (Render & Vercel Ready)

This project ships pre-configured as a pure client-side SPA (`dist/`) with zero secrets required:

- **Vercel:** Included [`vercel.json`](./vercel.json) rewrites all client routes to `/index.html` while preserving `/assets/*`.
- **Render (Static Site):** Included [`render.yaml`](./render.yaml) (`npm ci && npm run build`, publish `./dist`, rewrite `/*` → `/index.html`).
- **Netlify / Static Hosts:** Included [`public/_redirects`](./public/_redirects) (`/* /index.html 200`).

---

## Author & Maintainer

**Mohd Shoaib Soudagar**  
*Cloud & Network Engineer · DevOps & Infrastructure Trainee (Naveen India Media & Consulting)*  
Belagavi, Karnataka, India

- **Portfolio:** [my-portfolio-ochre-seven-26.vercel.app](https://my-portfolio-ochre-seven-26.vercel.app)
- **GitHub:** [github.com/mdshoaib04](https://github.com/mdshoaib04)
- **LinkedIn:** [linkedin.com/in/shoaib-soudagar](https://linkedin.com/in/shoaib-soudagar)
- **Email:** [mohdshoaibsoudagar@gmail.com](mailto:mohdshoaibsoudagar@gmail.com)
- **Phone:** +91-8139906820

### Technical Highlights & Certifications
- **Cloud & DevOps:** AWS (EC2, S3, IAM, VPC, RDS, Lambda, EBS, CloudWatch, ELB), Docker, Kubernetes, Terraform, Nginx, Linux (Ubuntu), CI/CD (GitHub Actions), Shell/Bash Scripting
- **Networking:** OSI 7-Layer Model, TCP/IP, IP Addressing & Subnetting, DNS, DHCP, ARP, Static Routing, OSPF, NAT/PAT, ACLs
- **Certifications:** AWS Cloud Fundamentals & Certification Pathway (AWS Skill Builder) · Cisco Certified: Networking Basics (Cisco Networking Academy) · Deloitte Cyber Security Job Simulation (Forage)

---

## License

Built for free community learning and technical interview preparation. © 2026 Mohd Shoaib Soudagar.
