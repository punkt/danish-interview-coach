/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["unpdf"],
  // The prompt files are read at runtime; make sure a deployment includes them.
  outputFileTracingIncludes: { "/api/**/*": ["./prompts/**/*"] },
};
export default nextConfig;
