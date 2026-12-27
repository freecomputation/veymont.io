import type { NextConfig } from "next";
import {initOpenNextCloudflareForDev} from "@opennextjs/cloudflare";
if(process.env.NODE_ENV==="development")void initOpenNextCloudflareForDev({environment:"local"});
import { configurationIssues } from "./lib/deployment/configuration.ts";

const issues = configurationIssues(process.env);
if (issues.length) throw new Error(`Invalid Veymont activation configuration: ${issues.join(" ")}`);

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: ["terminal.local"],
  images: { unoptimized: true },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }];
  },
};
export default config;
