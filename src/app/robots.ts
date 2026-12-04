import type { MetadataRoute } from "next";

// Keep the application closed to crawlers until the Product Owner explicitly approves launch.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
}
