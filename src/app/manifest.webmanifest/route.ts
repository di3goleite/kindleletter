export function GET() {
  return Response.json({
    name: "Kindle Letter",
    short_name: "Kindle Letter",
    start_url: "/app",
    display: "standalone",
    background_color: "#f4efe4",
    theme_color: "#1c1915",
    share_target: {
      action: "/share",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  });
}
