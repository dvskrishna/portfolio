import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Stops `next dev` from writing its own agent instructions into CLAUDE.md or AGENTS.md.
  agentRules: false,
  async headers() {
    return [
      {
        // The resume holds employer names, so search engines are told not to list it.
        // Remove this block to let it be found.
        source: '/resume.pdf',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
