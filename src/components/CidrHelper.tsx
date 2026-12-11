import { useMemo, useState } from 'react';
import { Calculator, Split } from 'lucide-react';

interface CidrDetails {
  valid: boolean;
  error?: string;
  network: string;
  broadcast: string;
  mask: string;
  wildcard: string;
  firstHost: string;
  lastHost: string;
  totalIps: number;
  usableHosts: number;
  prefix: number;
  networkInt: number;
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

function parseCidr(input: string): CidrDetails {
  const trimmed = input.trim();
  const match = trimmed.match(
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/
  );
  if (!match) {
    return {
      valid: false,
      error: 'Enter valid IPv4 CIDR notation (e.g., 10.40.1.15/24)',
      network: '-',
      broadcast: '-',
      mask: '-',
      wildcard: '-',
      firstHost: '-',
      lastHost: '-',
      totalIps: 0,
      usableHosts: 0,
      prefix: 24,
      networkInt: 0,
    };
  }

  const octets = match.slice(1, 5).map(Number);
  const prefix = Number(match[5]);
  if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) {
    return {
      valid: false,
      error: 'Octets must be 0–255 and prefix length must be 0–32.',
      network: '-',
      broadcast: '-',
      mask: '-',
      wildcard: '-',
      firstHost: '-',
      lastHost: '-',
      totalIps: 0,
      usableHosts: 0,
      prefix: 24,
      networkInt: 0,
    };
  }

  const ipInt =
    ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const maskInt = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalIps = Math.pow(2, 32 - prefix);
  const usableHosts =
    prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, totalIps - 2);

  const firstHost =
    prefix >= 31 ? intToIp(networkInt) : intToIp((networkInt + 1) >>> 0);
  const lastHost =
    prefix >= 31 ? intToIp(broadcastInt) : intToIp((broadcastInt - 1) >>> 0);

  return {
    valid: true,
    network: intToIp(networkInt),
    broadcast: intToIp(broadcastInt),
    mask: intToIp(maskInt),
    wildcard: intToIp(wildcardInt),
    firstHost,
    lastHost,
    totalIps,
    usableHosts,
    prefix,
    networkInt,
  };
}

const PRESETS = ['10.40.1.15/24', '10.40.0.0/22', '172.16.40.0/26', '192.168.10.0/28'];

export default function CidrHelper() {
  const [cidrInput, setCidrInput] = useState('10.40.1.15/24');
  const [splitBits, setSplitBits] = useState<1 | 2>(2);

  const info = useMemo(() => parseCidr(cidrInput), [cidrInput]);

  const childSubnets = useMemo(() => {
    if (!info.valid || info.prefix + splitBits > 30) return [];
    const newPrefix = info.prefix + splitBits;
    const count = Math.pow(2, splitBits);
    const step = Math.pow(2, 32 - newPrefix);
    const result: { cidr: string; range: string; usable: number }[] = [];
    for (let i = 0; i < count; i += 1) {
      const net = (info.networkInt + i * step) >>> 0;
      const bcast = (net + step - 1) >>> 0;
      result.push({
        cidr: `${intToIp(net)}/${newPrefix}`,
        range: `${intToIp((net + 1) >>> 0)} – ${intToIp((bcast - 1) >>> 0)}`,
        usable: Math.max(0, step - 2),
      });
    }
    return result;
  }, [info, splitBits]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#7C3AED]" />
          <h3 className="text-sm font-bold text-slate-900">
            CIDR &amp; Subnet Calculator
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCidrInput(preset)}
              className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#7E1854] hover:text-[#7E1854]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="cidr-input"
          className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
        >
          IPv4 CIDR Block
        </label>
        <input
          id="cidr-input"
          type="text"
          value={cidrInput}
          onChange={(e) => setCidrInput(e.target.value)}
          placeholder="e.g. 10.40.1.15/24"
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#7E1854] focus:outline-none focus:ring-2 focus:ring-[#7E1854]/20"
        />
        {!info.valid && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{info.error}</p>
        )}
      </div>

      {info.valid && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Network Address', value: `${info.network}/${info.prefix}` },
              { label: 'Broadcast', value: info.broadcast },
              { label: 'Subnet Mask', value: info.mask },
              { label: 'Usable Hosts', value: info.usableHosts.toLocaleString() },
              { label: 'First Usable', value: info.firstHost },
              { label: 'Last Usable', value: info.lastHost },
              { label: 'Wildcard Mask', value: info.wildcard },
              { label: 'Total Addresses', value: info.totalIps.toLocaleString() },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-2.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {item.label}
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-slate-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {childSubnets.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Split className="h-3.5 w-3.5 text-[#7E1854]" />
                  Subnet Split Preview (/{info.prefix + splitBits})
                </span>
                <div className="inline-flex gap-1">
                  {([1, 2] as const).map((bits) => (
                    <button
                      key={bits}
                      type="button"
                      onClick={() => setSplitBits(bits)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        splitBits === bits
                          ? 'bg-[#7E1854] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Split into {Math.pow(2, bits)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 space-y-1.5">
                {childSubnets.map((sub, i) => (
                  <div
                    key={sub.cidr}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px]"
                  >
                    <span className="font-bold text-[#7C3AED]">
                      Subnet {i + 1}: {sub.cidr}
                    </span>
                    <span className="text-slate-600">{sub.range}</span>
                    <span className="text-slate-400">
                      {sub.usable.toLocaleString()} hosts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
