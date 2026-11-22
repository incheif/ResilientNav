#!/usr/bin/env python3
"""
Simple local web server to run and demonstrate the ResilientNav interactive dashboard in any browser.
"""
import http.server
import socketserver
import webbrowser
import os
import sys

PORT = 8080

def main():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    dist_dir = os.path.join(base_dir, "web-app", "dist")
    legacy_web_dir = os.path.join(base_dir, "web")

    if os.path.isdir(dist_dir) and os.path.isfile(os.path.join(dist_dir, "index.html")):
        web_dir = dist_dir
        app_type = "React + Tailwind + Three/Canvas Workbench (Production Bundle)"
    elif os.path.isdir(legacy_web_dir):
        web_dir = legacy_web_dir
        app_type = "Standalone HTML5 Interactive Dashboard"
    else:
        print("[ERROR] Neither 'web-app/dist' nor 'web' directory found.")
        print("Run 'cd web-app && npm run build' first.")
        sys.exit(1)

    os.chdir(web_dir)

    Handler = http.server.SimpleHTTPRequestHandler
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}/index.html"
        print(f"=======================================================")
        print(f" ResilientNav Interactive Demonstration Server")
        print(f" Mode: {app_type}")
        print(f" Serving at: {url}")
        print(f" Press Ctrl+C to stop.")
        print(f"=======================================================")
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")

if __name__ == '__main__':
    main()
