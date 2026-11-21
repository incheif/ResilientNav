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
    web_dir = os.path.join(os.path.dirname(__file__), "..", "web")
    os.chdir(web_dir)

    Handler = http.server.SimpleHTTPRequestHandler
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}/index.html"
        print(f"=======================================================")
        print(f" ResilientNav Interactive Demonstration Server")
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
