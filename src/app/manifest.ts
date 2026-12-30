import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "iLearna — Industrial Learning LMS", short_name: "iLearna", description: "Recorded & live industrial courses, tracks, instructors and consultants.", start_url: "/", display: "standalone", background_color: "#f1f5f9", theme_color: "#0b2440", lang: "en", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
