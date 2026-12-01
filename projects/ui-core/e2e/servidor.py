import functools
import http.server
import sys

# O http.server padrão aceita fila de 5 conexões; com vários workers do Playwright ele derruba (ERR_CONNECTION_RESET).
class Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 128

# Uma linha por pedido inunda a saída do Playwright; erros (404, exceção) continuam no log_error.
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_request(self, code='-', size='-'):
        pass

porta, pasta = int(sys.argv[1]), sys.argv[2]
handler = functools.partial(Handler, directory=pasta)
Servidor(('127.0.0.1', porta), handler).serve_forever()
