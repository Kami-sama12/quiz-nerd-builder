#!/usr/bin/env python3
"""Quiz-WebApp server with API for persistent questions and results."""
import json
import os
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler

DIR = os.path.dirname(os.path.abspath(__file__))
QUESTIONS_FILE = os.path.join(DIR, 'quiz-questions.json')
RESULTS_FILE = os.path.join(DIR, 'quiz-results.json')

def load_env(path):
    """Carica coppie KEY=VALUE da un file .env in os.environ (senza sovrascrivere)."""
    try:
        with open(path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                key, value = line.split('=', 1)
                os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))
    except FileNotFoundError:
        pass

def read_json(path, default=None):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default if default is not None else []

def write_json(path, data):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

class QuizHandler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=DIR, **kw)

    def _send(self, code, data, ct='application/json'):
        body = json.dumps(data, ensure_ascii=False).encode() if isinstance(data, (dict, list)) else str(data).encode()
        self.send_response(code)
        self.send_header('Content-Type', ct)
        self.send_header('Content-Length', len(body))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(length)) if length else {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/questions':
            return self._send(200, read_json(QUESTIONS_FILE, []))
        if self.path == '/api/results':
            return self._send(200, read_json(RESULTS_FILE, []))
        super().do_GET()

    def do_POST(self):
        if self.path == '/api/questions':
            data = self._read_body()
            write_json(QUESTIONS_FILE, data)
            return self._send(200, {'ok': True})

        if self.path == '/api/results':
            result = self._read_body()
            results = read_json(RESULTS_FILE, [])
            results.append(result)
            write_json(RESULTS_FILE, results)
            return self._send(200, {'ok': True})

        if self.path == '/api/results/seed':
            arr = self._read_body()
            write_json(RESULTS_FILE, arr if isinstance(arr, list) else [])
            return self._send(200, {'ok': True})

        if self.path == '/api/results/clear':
            write_json(RESULTS_FILE, [])
            return self._send(200, {'ok': True})

        if self.path == '/api/results/delete':
            body = self._read_body()
            rid = body.get('id')
            results = read_json(RESULTS_FILE, [])
            write_json(RESULTS_FILE, [r for r in results if r.get('id') != rid])
            return self._send(200, {'ok': True})

        if self.path == '/api/results/update':
            body = self._read_body()
            rid = body.get('id')
            if not rid:
                return self._send(400, {'error': 'missing id'})
            results = read_json(RESULTS_FILE, [])
            idx = next((i for i, r in enumerate(results) if r.get('id') == rid), None)
            if idx is None:
                results.append(body)
            else:
                results[idx] = {**results[idx], **body}
            write_json(RESULTS_FILE, results)
            return self._send(200, {'ok': True})

        self.send_error(404)

    def log_message(self, fmt, *a):
        if '/api/' not in str(a):
            super().log_message(fmt, *a)

if __name__ == '__main__':
    load_env(os.path.join(DIR, '.env'))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('PORT', 8000))
    host = os.environ.get('HOST', '')
    print(f'Quiz-WebApp running at http://localhost:{port}')
    HTTPServer((host, port), QuizHandler).serve_forever()
