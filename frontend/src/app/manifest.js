export default function manifest() {
  return {
    name: "RepForge",
    short_name: "RepForge",
    description: "Workout log and strength progress tracker.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0d0f13",
    theme_color: "#0d0f13",
    icons: [
      { src: "/icon", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
