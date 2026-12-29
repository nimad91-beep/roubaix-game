"""Serve only the test HTML on loopback. Keep large files out of CDP messages."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

def load_game(page,html):
 data=html.encode() if isinstance(html,str) else html
 class Handler(BaseHTTPRequestHandler):
  def log_message(self,*args): pass
  def do_GET(self):
   if self.path!='/game':
    self.send_response(204)
    self.end_headers()
    return
   self.send_response(200)
   self.send_header('Content-Type','text/html; charset=utf-8')
   self.send_header('Content-Length',str(len(data)))
   self.end_headers()
   self.wfile.write(data)
 with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
  t=Thread(target=server.serve_forever,daemon=True);t.start()
  origin='http://127.0.0.1:'+str(server.server_port)
  page.context.set_offline(False)
  page.route('**/*',lambda route:route.continue_() if route.request.url==origin+'/game' else route.fulfill(status=204))
  try:
   page.goto(origin+'/game')
  finally:
   page.context.set_offline(True)
   server.shutdown()
